import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import org.springframework.http.ResponseEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/reviews")
public class ReviewController {
  private final ReviewRepository reviewRepository;

  public ReviewController(ReviewRepository reviewRepository) {
    this.reviewRepository = reviewRepository;
  }

  @PostMapping
  public ResponseEntity<Map<String, Object>> addReview(@RequestBody ReviewRequest request) {
    String placeName = request.placeName() == null ? "" : request.placeName().trim();
    String comment = request.comment() == null ? "" : request.comment().trim();
    int rating = request.rating();

    if (placeName.isEmpty() || comment.isEmpty()) {
      return ResponseEntity.badRequest().body(Map.of(
          "success", false,
          "message", "Place name and comment are required"));
    }
    if (rating < 1 || rating > 5) {
      return ResponseEntity.badRequest().body(Map.of(
          "success", false,
          "message", "Rating must be between 1 and 5"));
    }

    Review review = new Review();
    review.setPlaceName(placeName);
    review.setComment(comment);
    review.setRating(rating);
    reviewRepository.save(review);

    return ResponseEntity.ok(Map.of(
        "success", true,
        "message", "Review submitted successfully"));
  }

  @GetMapping("/summary")
  public ResponseEntity<Map<String, Object>> reviewSummary(@RequestParam("placeName") String placeName) {
    List<Review> reviews = reviewRepository.findTop30ByPlaceNameIgnoreCaseOrderByIdDesc(placeName.trim());
    double average = reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);

    List<Map<String, Object>> items = reviews.stream()
        .limit(10)
        .map(item -> Map.<String, Object>of(
            "rating", item.getRating(),
            "comment", item.getComment(),
            "createdAt", item.getCreatedAt().toString()))
        .toList();

    return ResponseEntity.ok(Map.of(
        "averageRating", average,
        "totalReviews", reviews.size(),
        "reviews", items));
  }

  public record ReviewRequest(String placeName, int rating, String comment) {}
}

@Entity
@Table(name = "reviews")
class Review {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 160)
  private String placeName;

  @Column(nullable = false)
  private int rating;

  @Column(nullable = false, length = 600)
  private String comment;

  @Column(nullable = false)
  private LocalDateTime createdAt;

  @PrePersist
  public void prePersist() {
    if (createdAt == null) {
      createdAt = LocalDateTime.now();
    }
  }

  public Long getId() {
    return id;
  }

  public String getPlaceName() {
    return placeName;
  }

  public void setPlaceName(String placeName) {
    this.placeName = placeName;
  }

  public int getRating() {
    return rating;
  }

  public void setRating(int rating) {
    this.rating = rating;
  }

  public String getComment() {
    return comment;
  }

  public void setComment(String comment) {
    this.comment = comment;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }
}

interface ReviewRepository extends JpaRepository<Review, Long> {
  List<Review> findTop30ByPlaceNameIgnoreCaseOrderByIdDesc(String placeName);
}
