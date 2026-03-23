import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/auth")
public class AuthController {
  private final TouristUserRepository userRepository;

  public AuthController(TouristUserRepository userRepository) {
    this.userRepository = userRepository;
  }

  @PostMapping("/register")
  public ResponseEntity<Map<String, Object>> register(@RequestBody RegisterRequest request) {
    if (request.name() == null || request.name().isBlank()
        || request.emailOrPhone() == null || request.emailOrPhone().isBlank()
        || request.password() == null || request.password().isBlank()) {
      return ResponseEntity.badRequest().body(Map.<String, Object>of(
          "success", false,
          "message", "Name, email/phone, and password are required"));
    }

    if (userRepository.existsByEmailOrPhone(request.emailOrPhone().trim())) {
      return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.<String, Object>of(
          "success", false,
          "message", "User already exists with this email/phone"));
    }

    TouristUser user = new TouristUser();
    user.setName(request.name().trim());
    user.setEmailOrPhone(request.emailOrPhone().trim());
    user.setPassword(request.password().trim());
    userRepository.save(user);

    return ResponseEntity.ok(Map.<String, Object>of(
        "success", true,
        "message", "Registration successful"));
  }

  @PostMapping("/login")
  public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest request) {
    if (request.emailOrPhone() == null || request.emailOrPhone().isBlank()
        || request.password() == null || request.password().isBlank()) {
      return ResponseEntity.badRequest().body(Map.<String, Object>of(
          "success", false,
          "message", "Email/phone and password are required"));
    }

    return userRepository.findByEmailOrPhone(request.emailOrPhone().trim())
        .filter(user -> user.getPassword().equals(request.password().trim()))
        .map(user -> ResponseEntity.ok(Map.<String, Object>of(
            "success", true,
            "message", "Login successful",
            "name", user.getName())))
        .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.<String, Object>of(
            "success", false,
            "message", "Invalid login credentials")));
  }

  public record RegisterRequest(String name, String emailOrPhone, String password) {}
  public record LoginRequest(String emailOrPhone, String password) {}
}
