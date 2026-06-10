import { useEffect, useState } from "react";
import { CheckCircle, ChevronRight, Crown, Sparkles } from "lucide-react";
import { useNavigate } from "react-router";
import Card from "./ui/Card";
import { POPULAR_BUNDLE_PLANS } from "../../data/bundlePlansData";
import { recordBundleCatalogView, recordBundleViewInterest } from "../../services/bundleCartService";
import { api, type ApiBundlePlan } from "../../lib/apiClient";

export default function PopularBundlePlansSection() {
  const navigate = useNavigate();
  const [bundles, setBundles] = useState<ApiBundlePlan[]>([]);

  useEffect(() => {
    api
      .getCatalogBundlePlans()
      .then(({ bundles: items }) => setBundles(items))
      .catch(() => setBundles([]));
  }, []);

  const handleViewAll = () => {
    recordBundleCatalogView();
    navigate("/business/bundle-plans");
  };

  const handleViewDetails = (planId: number, planName: string) => {
    recordBundleViewInterest(planId, planName);
    navigate(`/business/bundle/${planId}`);
  };

  if (bundles.length === 0) return null;

  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-amber-300" />
          </div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold truncate">{POPULAR_BUNDLE_PLANS}</h2>
        </div>
        <button
          onClick={handleViewAll}
          className="shrink-0 text-sm lg:text-base text-primary font-semibold hover:underline"
        >
          View All
        </button>
      </div>

      <div className="flex lg:grid lg:grid-cols-4 gap-3 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory lg:snap-none pb-2">
        {bundles.map((plan) => (
          <div
            key={plan.id}
            className={`min-w-[280px] max-w-[280px] lg:min-w-0 lg:max-w-none shrink-0 snap-start rounded-2xl p-[2px] ${
              plan.isPopular
                ? "bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-400 shadow-md shadow-amber-300/40"
                : ""
            }`}
          >
            <Card
              hover
              className={`h-full flex flex-col p-3 sm:p-4 lg:p-5 ${
                plan.isPopular
                  ? "bg-gradient-to-br from-amber-50/80 via-white to-purple-50/50"
                  : "bg-gradient-to-br from-purple-50 to-white"
              }`}
            >
              {plan.isPopular && (
                <span className="inline-flex items-center gap-1 self-start px-2 py-0.5 mb-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold uppercase">
                  <Crown className="w-3 h-3" />
                  Most Popular
                </span>
              )}
              <div className="mb-3">
                <h3 className="text-base sm:text-lg font-bold text-primary mb-1">{plan.name}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">{plan.description}</p>
              </div>
              <div className="space-y-1.5 sm:space-y-2 mb-4 flex-1">
                {plan.services.slice(0, 4).map((service, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600 shrink-0 mt-0.5" />
                    <span className="text-[11px] sm:text-xs text-foreground leading-snug line-clamp-2">
                      {service}
                    </span>
                  </div>
                ))}
                {plan.services.length > 4 && (
                  <p className="text-[11px] sm:text-xs text-primary font-medium pl-5 sm:pl-6">
                    +{plan.services.length - 4} more services
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleViewDetails(plan.id, plan.name)}
                className={`w-full py-2.5 sm:py-2 rounded-xl text-sm font-semibold transition min-h-[44px] ${
                  plan.isPopular
                    ? "bg-gradient-to-r from-primary to-purple-600 text-white hover:opacity-90"
                    : "bg-primary text-white hover:bg-primary/90"
                }`}
              >
                View Details
              </button>
            </Card>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Special category tile for marketing services grid */
export function PopularBundlePlansCategoryCard({
  bundleCount,
  onClick,
}: {
  bundleCount: number;
  onClick: () => void;
}) {
  return (
    <Card
      hover
      onClick={onClick}
      className="col-span-2 lg:col-span-2 p-4 lg:p-5 relative overflow-hidden border-0 bg-gradient-to-br from-primary via-purple-600 to-indigo-700 text-white shadow-lg shadow-primary/20"
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-bold uppercase">
        <Sparkles className="w-3 h-3" />
        Featured
      </span>
      <div className="relative">
        <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3 text-2xl lg:text-3xl border border-white/25">
          📦
        </div>
        <h3 className="font-bold text-base lg:text-lg mb-1">{POPULAR_BUNDLE_PLANS}</h3>
        <p className="text-xs lg:text-sm text-white/85 mb-2">
          {bundleCount} bundled plans · Save more together
        </p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200">
          Explore bundles
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Card>
  );
}
