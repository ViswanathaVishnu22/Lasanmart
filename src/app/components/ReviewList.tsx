import { Star } from "lucide-react";
import Card from "./ui/Card";
import { formatTimeAgo } from "../../utils/formatTimeAgo";
import type { ApiServiceReview } from "../../lib/apiClient";

interface ReviewListProps {
  reviews: ApiServiceReview[];
  title?: string;
  loading?: boolean;
}

export default function ReviewList({ reviews, title = "Reviews", loading = false }: ReviewListProps) {
  if (loading) {
    return (
      <div>
        <h2 className="text-lg font-semibold mb-3">{title}</h2>
        <p className="text-sm text-muted-foreground">Loading reviews...</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">
        {title} ({reviews.length})
      </h2>
      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reviews yet. Be the first to share your experience.</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <Card key={review.id} className="p-4">
              <div className="flex items-start gap-3">
                {review.reviewerImage ? (
                  <img
                    src={review.reviewerImage}
                    alt={review.reviewerName}
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="font-semibold text-primary">
                      {review.reviewerName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-semibold text-sm">{review.reviewerName}</h4>
                    <span className="text-xs text-muted-foreground">
                      {formatTimeAgo(new Date(review.createdAt))}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <Star
                        key={value}
                        className={`w-3 h-3 ${
                          value <= review.rating
                            ? "fill-secondary text-secondary"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">{review.comment}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
