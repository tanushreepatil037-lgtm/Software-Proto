import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/facilities")
public class FacilitiesController {
  private static final List<Facilities> HOSPITALS = List.of(
      new Facilities("City General Hospital", "MG Road, Kochi", "+91 484 2211001", 9.9703, 76.2839, "Hospital"),
      new Facilities("Tourist Trauma Center", "Marine Drive, Kochi", "+91 484 2211002", 9.9789, 76.2811, "Emergency"),
      new Facilities("Red Cross Emergency Unit", "Fort Kochi", "+91 484 2211003", 9.9651, 76.2428, "Emergency"),
      new Facilities("District Medical College", "Ernakulam", "+91 484 2211004", 10.0159, 76.3126, "Hospital"));

  @GetMapping("/hospitals/nearby")
  public List<Map<String, Object>> nearbyHospitals(
      @RequestParam("lat") double lat,
      @RequestParam("lng") double lng) {
    return HOSPITALS.stream()
        .map(item -> Map.<String, Object>of(
            "name", item.getName(),
            "type", item.getType(),
            "address", item.getAddress(),
            "phone", item.getPhone(),
            "distanceKm", distanceKm(lat, lng, item.getLatitude(), item.getLongitude())))
        .sorted(Comparator.comparingDouble(item -> (double) item.get("distanceKm")))
        .toList();
  }

  private double distanceKm(double lat1, double lng1, double lat2, double lng2) {
    double earthRadiusKm = 6371.0;
    double dLat = Math.toRadians(lat2 - lat1);
    double dLng = Math.toRadians(lng2 - lng1);
    double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
        + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
        * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }
}
