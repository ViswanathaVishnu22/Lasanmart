import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { categoriesData } from "../../data/servicesData";
import {
  addServiceToCart,
  recordServiceViewInterest,
  submitServiceEnquiry,
} from "../../../services/marketingService";
import { useAuth } from "../../../hooks/useAuth";
import { api, type ApiCatalogService, type ApiServiceReview } from "../../../lib/apiClient";
import { Loader2 } from "lucide-react";
import ReviewList from "../../components/ReviewList";

// Service-specific data
const getServiceData = (serviceName: string) => {
  const serviceDataMap: Record<string, any> = {
    "Social Media Management": {
      image: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&h=400&fit=crop",
      description: "Transform your social media presence with our comprehensive management service. We create engaging content, manage your communities, and deliver measurable results. Our team of experts will help you grow your brand and reach your target audience effectively across Instagram, Facebook, LinkedIn, and Twitter.",
      packages: [
        {
          name: "Basic",
          features: ["5 posts per week", "2 platforms", "Basic analytics", "Email support", "Content scheduling"],
        },
        {
          name: "Standard",
          features: ["10 posts per week", "3 platforms", "Advanced analytics", "Priority support", "Monthly strategy call", "Competitor analysis"],
          popular: true,
        },
        {
          name: "Premium",
          features: ["15 posts per week", "All platforms", "Complete analytics", "24/7 support", "Weekly strategy calls", "Dedicated manager", "Paid ads management"],
        },
      ],
      reviews: [
        {
          id: 1,
          name: "Priya Sharma",
          rating: 5,
          comment: "Excellent service! Our social media engagement increased by 200% in just 3 months.",
          date: "2 weeks ago",
        },
        {
          id: 2,
          name: "Rahul Kumar",
          rating: 4,
          comment: "Very professional team. Great content quality and timely delivery.",
          date: "1 month ago",
        },
      ],
    },
    "Instagram Growth": {
      image: "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=800&h=400&fit=crop",
      description: "Grow your Instagram organically with proven strategies. Get real followers, increased engagement, story views, and profile visits through targeted content. We focus on authentic growth that converts followers into customers.",
      packages: [
        {
          name: "Basic",
          features: ["Daily content strategy", "Hashtag research", "Engagement optimization", "Weekly analytics", "Growth targeting"],
        },
        {
          name: "Standard",
          features: ["Daily posting", "Story creation", "Reels strategy", "DM management", "Influencer outreach", "Monthly reporting"],
          popular: true,
        },
        {
          name: "Premium",
          features: ["Complete IG management", "Professional content creation", "Advanced targeting", "24/7 engagement", "Brand partnerships", "Dedicated account manager"],
        },
      ],
      reviews: [
        {
          id: 1,
          name: "Sneha Patel",
          rating: 5,
          comment: "Gained 5000 real followers in 2 months! Amazing organic growth strategies.",
          date: "1 week ago",
        },
        {
          id: 2,
          name: "Arjun Mehta",
          rating: 5,
          comment: "My engagement rate doubled. Content is top-notch and very professional.",
          date: "3 weeks ago",
        },
      ],
    },
    "Facebook Ads": {
      image: "https://images.unsplash.com/photo-1611162618071-b39a2ec055fb?w=800&h=400&fit=crop",
      description: "Run high-converting Facebook and Instagram ad campaigns. Our experts handle ad creation, audience targeting, budget optimization, and detailed performance reports to maximize your ROI and reach your ideal customers.",
      packages: [
        {
          name: "Basic",
          features: ["Up to ₹20,000 ad spend", "Ad creative design", "Audience targeting", "Weekly reports", "Campaign optimization"],
        },
        {
          name: "Standard",
          features: ["Up to ₹50,000 ad spend", "Multiple ad sets", "A/B testing", "Retargeting campaigns", "Bi-weekly strategy calls", "Conversion tracking"],
          popular: true,
        },
        {
          name: "Premium",
          features: ["Unlimited ad spend", "Full funnel campaigns", "Advanced analytics", "Dedicated account manager", "24/7 support", "Custom reporting dashboard"],
        },
      ],
      reviews: [
        {
          id: 1,
          name: "Vikram Singh",
          rating: 5,
          comment: "Generated 300+ leads in the first month. ROI is incredible!",
          date: "2 weeks ago",
        },
        {
          id: 2,
          name: "Meera Reddy",
          rating: 4,
          comment: "Great targeting and creative work. Sales increased by 150%.",
          date: "1 month ago",
        },
      ],
    },
    "Google Ads": {
      image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=400&fit=crop",
      description: "Drive targeted traffic with Google Search and Display ads. Our certified experts handle keyword research, ad copywriting, bid management, and conversion tracking to ensure maximum ROI for your business.",
      packages: [
        {
          name: "Basic",
          features: ["Up to ₹25,000 ad spend", "Search campaigns", "Keyword research", "Ad copywriting", "Monthly reports"],
        },
        {
          name: "Standard",
          features: ["Up to ₹75,000 ad spend", "Search + Display ads", "Remarketing campaigns", "Conversion tracking", "Weekly optimization", "Strategy sessions"],
          popular: true,
        },
        {
          name: "Premium",
          features: ["Unlimited ad spend", "Full Google suite", "Shopping campaigns", "YouTube ads", "Advanced analytics", "Dedicated specialist"],
        },
      ],
      reviews: [
        {
          id: 1,
          name: "Amit Gupta",
          rating: 5,
          comment: "CPA reduced by 40% and conversions tripled. Highly recommended!",
          date: "1 week ago",
        },
        {
          id: 2,
          name: "Kavita Sharma",
          rating: 5,
          comment: "Professional service with excellent ROI. Very happy with the results.",
          date: "2 weeks ago",
        },
      ],
    },
    "SEO Services": {
      image: "https://images.unsplash.com/photo-1432888622747-4eb9a8f2c293?w=800&h=400&fit=crop",
      description: "Rank higher on Google with comprehensive on-page and off-page SEO. We provide technical optimization, quality backlinks, content strategy, and monthly ranking reports to boost your organic visibility.",
      packages: [
        {
          name: "Basic",
          features: ["10 keywords", "On-page optimization", "Technical SEO audit", "Monthly reports", "Content recommendations"],
        },
        {
          name: "Standard",
          features: ["25 keywords", "Link building", "Content creation", "Local SEO", "Bi-weekly updates", "Competitor analysis"],
          popular: true,
        },
        {
          name: "Premium",
          features: ["50+ keywords", "Full SEO management", "Advanced link building", "Content marketing", "Weekly calls", "Guaranteed rankings"],
        },
      ],
      reviews: [
        {
          id: 1,
          name: "Rajesh Verma",
          rating: 5,
          comment: "Ranked on first page for 15 keywords in 4 months. Traffic increased 10x!",
          date: "3 weeks ago",
        },
        {
          id: 2,
          name: "Divya Iyer",
          rating: 4,
          comment: "Solid SEO work. Seeing consistent improvement in rankings month over month.",
          date: "1 month ago",
        },
      ],
    },
  };

  return serviceDataMap[serviceName] || {
    image: "https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800&h=400&fit=crop",
    description: `Professional ${serviceName.toLowerCase()} service with proven results. Our team of experts will help you achieve your business goals with customized solutions tailored to your needs.`,
    packages: [
      {
        name: "Basic",
        features: ["Essential features", "Email support", "Basic analytics", "Monthly reports"],
      },
      {
        name: "Standard",
        features: ["All basic features", "Priority support", "Advanced analytics", "Bi-weekly reports", "Strategy consultation"],
        popular: true,
      },
      {
        name: "Premium",
        features: ["All standard features", "24/7 support", "Complete analytics", "Weekly reports", "Dedicated manager", "Custom solutions"],
      },
    ],
    reviews: [
      {
        id: 1,
        name: "Business Owner",
        rating: 5,
        comment: "Excellent service! Very professional and delivered great results.",
        date: "2 weeks ago",
      },
      {
        id: 2,
        name: "Satisfied Customer",
        rating: 4,
        comment: "Good experience. Would recommend to others.",
        date: "1 month ago",
      },
    ],
  };
};

export default function ServiceDetail() {
  const navigate = useNavigate();
  const { serviceId } = useParams();
  const { currentUser, firebaseUser } = useAuth();
  const uid = currentUser?.uid ?? firebaseUser?.uid ?? "";
  const [selectedPlan, setSelectedPlan] = useState<string>("Standard");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [catalogService, setCatalogService] = useState<ApiCatalogService | null>(null);
  const [reviews, setReviews] = useState<ApiServiceReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const recordedServiceRef = useRef<string | null>(null);

  const isNumericId = Boolean(serviceId && /^\d+$/.test(serviceId));
  const [legacyCategoryId, legacyServiceIndex] = serviceId?.split("-").map(Number) || [0, 0];
  const legacyCategory = categoriesData.find((cat) => cat.id === legacyCategoryId);
  const legacyServiceName = legacyCategory?.services[legacyServiceIndex] || "Service";
  const legacyCategoryName = legacyCategory?.name || "Marketing Services";
  const legacyServiceData = getServiceData(legacyServiceName);

  const [categoryId, setCategoryId] = useState(legacyCategoryId);
  const [serviceIndex, setServiceIndex] = useState(legacyServiceIndex);
  const serviceName = catalogService?.name ?? legacyServiceName;
  const [resolvedCategoryName, setResolvedCategoryName] = useState(legacyCategoryName);

  useEffect(() => {
    if (!serviceId) {
      setLoading(false);
      return;
    }

    if (isNumericId) {
      setLoading(true);
      api
        .getCatalogService(Number(serviceId))
        .then(async ({ service }) => {
          setCatalogService(service);
          setCategoryId(service.categoryId);
          const [{ category }, { services }] = await Promise.all([
            api.getCatalogCategory(service.categoryId),
            api.getCatalogServices(service.categoryId),
          ]);
          setResolvedCategoryName(category.name);
          const idx = services.findIndex((s) => s.id === service.id);
          setServiceIndex(idx >= 0 ? idx : 0);
        })
        .catch(() => setCatalogService(null))
        .finally(() => setLoading(false));
      return;
    }

    setCatalogService(null);
    setCategoryId(legacyCategoryId);
    setServiceIndex(legacyServiceIndex);
    setResolvedCategoryName(legacyCategoryName);
    setLoading(false);
  }, [serviceId, isNumericId, legacyCategoryId, legacyServiceIndex, legacyCategoryName]);

  const image = catalogService?.imageUrl || legacyServiceData.image;
  const description = catalogService?.description || legacyServiceData.description;
  const packages = catalogService?.packages?.length ? catalogService.packages : legacyServiceData.packages;
  const displayCategoryName = catalogService ? resolvedCategoryName : legacyCategoryName;
  const serviceKey = `service-${categoryId}-${serviceIndex}`;

  useEffect(() => {
    if (loading) return;
    const key = `${displayCategoryName}:${serviceName}`;
    if (recordedServiceRef.current === key) return;
    recordedServiceRef.current = key;
    recordServiceViewInterest(displayCategoryName, serviceName);
  }, [displayCategoryName, serviceName, loading]);

  useEffect(() => {
    if (packages.length > 0) {
      const popular = packages.find((pkg) => pkg.popular);
      setSelectedPlan(popular?.name ?? packages[0].name);
    }
  }, [packages]);

  useEffect(() => {
    if (loading) return;
    setReviewsLoading(true);
    api
      .getReviews({ serviceId: serviceKey, packageName: selectedPlan })
      .then(({ reviews: items }) => setReviews(items))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoading(false));
  }, [loading, serviceKey, selectedPlan]);

  const handleEnquire = async (planName: string) => {
    setSubmitting(true);
    try {
      const ok = await submitServiceEnquiry({
        categoryId,
        serviceIndex,
        categoryName: displayCategoryName,
        serviceName,
        planName,
      });
      if (ok) {
        toast.success("Enquiry sent successfully");
      } else {
        toast.error("Could not send enquiry. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToCart = async (planName: string) => {
    if (!uid) return;
    setSubmitting(true);
    try {
      const { synced } = await addServiceToCart(uid, {
        categoryId,
        serviceIndex,
        categoryName: displayCategoryName,
        serviceName,
        planName,
      });
      toast.success(synced ? "Added to cart" : "Added to cart on this device");
    } finally {
      setSubmitting(false);
    }
  };

  // Scroll to top when component mounts or serviceId changes
  useEffect(() => {
    // Multiple methods to ensure scroll works on all devices
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);

    // Also try after a small delay to ensure DOM is ready
    setTimeout(() => {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      window.scrollTo(0, 0);
    }, 0);
  }, [serviceId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isNumericId && !catalogService) {
    return <div className="p-6">Service not found</div>;
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="relative safe-top">
        <img
          src={image}
          alt={serviceName}
          className="w-full h-64 object-cover"
        />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 p-2 bg-white rounded-xl shadow-lg"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-3">{serviceName}</h1>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Description</h2>
          <Card className="p-4">
            <p className="text-muted-foreground leading-relaxed">
              {description}
            </p>
          </Card>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Select Plan</h2>
          <div className="space-y-3">
            {packages.map((pkg: any) => (
              <div key={pkg.name}>
                <Card
                  hover
                  onClick={() => setSelectedPlan(pkg.name)}
                  className={`p-4 cursor-pointer transition-all ${
                    selectedPlan === pkg.name
                      ? "border-2 border-primary ring-2 ring-primary/20"
                      : pkg.popular
                      ? "border-2 border-primary/30"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded-full border-2 transition-all ${
                          selectedPlan === pkg.name
                            ? "border-primary bg-primary"
                            : "border-gray-300"
                        }`}
                      >
                        {selectedPlan === pkg.name && (
                          <CheckCircle className="w-5 h-5 text-white" />
                        )}
                      </div>
                      <h3 className="font-semibold text-lg">{pkg.name}</h3>
                    </div>
                    {pkg.popular && (
                      <span className="inline-block px-3 py-1 bg-primary text-white text-xs rounded-full">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="space-y-2 ml-8">
                    {pkg.features.map((feature: string, index: number) => (
                      <div key={index} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                        <span className="text-sm text-muted-foreground">{feature}</span>
                      </div>
                    ))}
                  </div>
                </Card>

                {selectedPlan === pkg.name && (
                  <div className="flex gap-3 mt-3 px-1">
                    <Button
                      variant="outline"
                      disabled={submitting}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleEnquire(pkg.name);
                      }}
                      className="flex-1"
                    >
                      Enquire Now
                    </Button>
                    <Button
                      disabled={submitting}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleAddToCart(pkg.name);
                      }}
                      className="flex-1"
                    >
                      Add to Cart
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <Card className="mt-4 p-4 bg-primary/5 border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Selected Plan:</span>
              </div>
              <span className="font-bold text-primary">{selectedPlan}</span>
            </div>
          </Card>
        </div>

        <ReviewList reviews={reviews} loading={reviewsLoading} />
      </div>

    </div>
  );
}
