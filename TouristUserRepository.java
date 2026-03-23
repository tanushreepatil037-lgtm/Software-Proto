import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TouristUserRepository extends JpaRepository<TouristUser, Long> {
  Optional<TouristUser> findByEmailOrPhone(String emailOrPhone);
  boolean existsByEmailOrPhone(String emailOrPhone);
}
