import java.util.Objects;

public class Facilities {
  private final String name;
  private final String address;
  private final String phone;
  private final double latitude;
  private final double longitude;
  private final String type;

  public Facilities(String name, String address, String phone, double latitude, double longitude, String type) {
    this.name = Objects.requireNonNull(name);
    this.address = Objects.requireNonNull(address);
    this.phone = Objects.requireNonNull(phone);
    this.latitude = latitude;
    this.longitude = longitude;
    this.type = Objects.requireNonNull(type);
  }

  public String getName() {
    return name;
  }

  public String getAddress() {
    return address;
  }

  public String getPhone() {
    return phone;
  }

  public double getLatitude() {
    return latitude;
  }

  public double getLongitude() {
    return longitude;
  }

  public String getType() {
    return type;
  }
}
