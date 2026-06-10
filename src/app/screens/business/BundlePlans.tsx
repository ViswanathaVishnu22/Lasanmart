import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { addBundleToCart, submitBundleEnquiry } from "../../../services/bundleCartService";
import { useAuth } from "../../../hooks/useAuth";
import { api, type ApiBundlePlan, type ApiServiceReview } from "../../../lib/apiClient";
import ReviewList from "../../components/ReviewList";

export default function BundlePlans() {
  const navigate = useNavigate();
  const { currentUser, firebaseUser } = useAuth();
  const uid = currentUser?.uid ?? firebaseUser?.uid ?? "";
  const [bundles, setBundles] = useState<ApiBundlePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviews, setReviews] = useState<ApiServiceReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);

    api
      .getCatalogBundlePlans()
      .then(({ bundles: items }) => {
        setBundles(items);
        const defaultPlan = items.find((p) => p.isPopular) ?? items[0];
        if (defaultPlan) setSelectedPlan(defaultPlan.name);
      })
      .catch(() => setBundles([]))
      .finally(() => setLoading(false));
  }, []);

  const selected = bundles.find((p) => p.name === selectedPlan) ?? bundles[0];

  useEffect(() => {
    if (!selected) return;
    setReviewsLoading(true);
    api
      .getReviews({ bundleId: selected.id, packageName: selected.name })
      .then(({ reviews: items }) => setReviews(items))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoading(false));
  }, [selected?.id, selected?.name]);

  const handleEnquire = async (planId: number, planName: string) => {
    setSubmitting(true);
    try {
      const ok = await submitBundleEnquiry(planId, planName);
      toast[ok ? "success" : "error"](ok ? "Enquiry sent successfully" : "Could not send enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async (planId: number, planName: string) => {
    if (!uid) return;
    setSubmitting(true);
    try {
      const { synced } = await addBundleToCart(uid, planId, planName);
      toast.success(synced ? "Added to cart" : "Added to cart on this device");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-6 safe-top">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-2xl font-bold">Bundle Plans</h1>
          </div>
          <p className="text-white/90 text-sm">Choose the perfect bundle for your business growth</p>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold mb-3">Select Bundle Plan</h2>
          {bundles.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bundle plans available yet.</p>
          ) : (
            <div className="space-y-3">
              {bundles.map((plan) => (
                <div key={plan.id}>
                  <Card
                    hover
                    onClick={() => setSelectedPlan(plan.name)}
                    className={`p-4 cursor-pointer transition-all ${
                      selectedPlan === plan.name
                        ? "border-2 border-primary ring-2 ring-primary/20"
                        : plan.isPopular
                          ? "border-2 border-primary/30"
                          : ""
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-full border-2 transition-all ${
                            selectedPlan === plan.name ? "border-primary bg-primary" : "border-gray-300"
                          }`}
                        >
                          {selectedPlan === plan.name && <CheckCircle className="w-5 h-5 text-white" />}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{plan.name}</h3>
                          <p className="text-xs text-muted-foreground">{plan.description}</p>
                        </div>
                      </div>
                      {plan.isPopular && (
                        <span className="inline-block px-3 py-1 bg-primary text-white text-xs rounded-full">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 ml-8">
                      {plan.services.map((service, index) => (
                        <div key={index} className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                          <span className="text-sm text-muted-foreground">{service}</span>
                        </div>
                      ))}
                    </div>
                  </Card>

                  {selectedPlan === plan.name && (
                    <div className="flex gap-3 mt-3 px-1">
                      <Button
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleEnquire(plan.id, plan.name);
                        }}
                        className="flex-1"
                        disabled={submitting}
                      >
                        Enquire Now
                      </Button>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleAddToCart(plan.id, plan.name);
                        }}
                        className="flex-1"
                        disabled={submitting}
                      >
                        Add to Cart
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {selected && (
            <>
              <Card className="mt-4 p-4 bg-primary/5 border-primary/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium">Selected Bundle:</span>
                  </div>
                  <span className="font-bold text-primary">{selected.name}</span>
                </div>
              </Card>

              <ReviewList reviews={reviews} loading={reviewsLoading} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
