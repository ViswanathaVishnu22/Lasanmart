import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { api, ApiError, type ApiReviewContext } from "../../../lib/apiClient";

export default function ReviewScreen() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [context, setContext] = useState<ApiReviewContext | null>(null);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    api
      .getReviewContext(projectId)
      .then(({ context: data }) => setContext(data))
      .catch(() => {
        toast.error("Could not load review details");
        setContext(null);
      })
      .finally(() => setLoading(false));
  }, [projectId]);

  const handleSubmit = async () => {
    if (!projectId || rating === 0 || !feedback.trim()) return;
    if (!context?.canSubmit) {
      toast.error("This project is not eligible for a review");
      return;
    }

    setSubmitting(true);
    try {
      await api.submitReview({
        projectId,
        rating,
        comment: feedback.trim(),
      });
      toast.success("Thank you! Your review has been submitted.");
      navigate("/business/orders");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!context) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 text-center">
        <p className="text-muted-foreground mb-4">Review not available for this project.</p>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Write a Review</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <Card className="p-6 text-center">
          <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-3">
            <span className="text-2xl">🎉</span>
          </div>
          <h2 className="text-lg font-semibold mb-2">Project Completed!</h2>
          <p className="text-sm text-muted-foreground">
            Share your experience with {context.serviceName}
            {context.packageName ? ` (${context.packageName})` : ""}.
          </p>
        </Card>

        {context.alreadyReviewed ? (
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">You have already submitted a review for this project.</p>
            <Button className="mt-4" onClick={() => navigate("/business/orders")}>
              Back to My Orders
            </Button>
          </Card>
        ) : (
          <>
            <div>
              <h3 className="text-lg font-semibold mb-4 text-center">Rate Your Experience</h3>
              <div className="flex items-center justify-center gap-3">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    onClick={() => setRating(value)}
                    className="transition-transform hover:scale-110"
                    type="button"
                  >
                    <Star
                      className={`w-12 h-12 ${
                        value <= rating ? "fill-secondary text-secondary" : "text-gray-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-center text-sm text-muted-foreground mt-3">
                  {rating === 5 && "Excellent!"}
                  {rating === 4 && "Very Good!"}
                  {rating === 3 && "Good"}
                  {rating === 2 && "Could be better"}
                  {rating === 1 && "Needs improvement"}
                </p>
              )}
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Share Your Feedback</h3>
              <Card className="p-4">
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Tell us about your experience with this service..."
                  rows={6}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </Card>
            </div>

            <Button
              fullWidth
              onClick={() => void handleSubmit()}
              disabled={rating === 0 || !feedback.trim() || submitting || !context.canSubmit}
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
