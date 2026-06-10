import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { addBundleToCart, submitBundleEnquiry } from "../../../services/bundleCartService";
import { useAuth } from "../../../hooks/useAuth";
import { api, type ApiBundlePlan } from "../../../lib/apiClient";

export default function BundleDetail() {
  const navigate = useNavigate();
  const { bundleId } = useParams();
  const { currentUser, firebaseUser } = useAuth();
  const uid = currentUser?.uid ?? firebaseUser?.uid ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [bundle, setBundle] = useState<ApiBundlePlan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);

    if (!bundleId) {
      setLoading(false);
      return;
    }

    api
      .getCatalogBundlePlan(Number(bundleId))
      .then(({ bundle: data }) => setBundle(data))
      .catch(() => setBundle(null))
      .finally(() => setLoading(false));
  }, [bundleId]);

  const handleEnquire = async () => {
    if (!bundle) return;
    setSubmitting(true);
    try {
      const ok = await submitBundleEnquiry(bundle.id, bundle.name);
      if (ok) {
        toast.success("Enquiry sent successfully");
      } else {
        toast.error("Could not send enquiry. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!uid || !bundle) return;
    setSubmitting(true);
    try {
      const { synced } = await addBundleToCart(uid, bundle.id, bundle.name);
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

  if (!bundle) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 text-center">
        <p className="text-muted-foreground mb-4">Bundle plan not found.</p>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="relative safe-top">
        <img
          src={bundle.imageUrl || "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop"}
          alt={bundle.name}
          className="w-full h-64 object-cover"
        />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 p-2 bg-white rounded-xl shadow-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        {bundle.isPopular && (
          <div className="absolute top-4 right-4 px-4 py-2 bg-primary text-white rounded-xl font-semibold text-sm shadow-lg">
            Most Popular
          </div>
        )}
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">{bundle.name}</h1>
          <p className="text-muted-foreground">{bundle.description}</p>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">What's Included</h2>
          <Card className="p-4">
            <div className="space-y-3">
              {bundle.services.map((service, index) => (
                <div key={index} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <span className="text-sm text-foreground leading-relaxed">{service}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => void handleEnquire()} className="flex-1" disabled={submitting}>
            Enquire Now
          </Button>
          <Button onClick={() => void handleAddToCart()} className="flex-1" disabled={submitting}>
            Add to Cart
          </Button>
        </div>
      </div>
    </div>
  );
}
