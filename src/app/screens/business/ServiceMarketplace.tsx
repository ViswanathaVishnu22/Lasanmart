import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router";
import { Search } from "lucide-react";
import Card from "../../components/ui/Card";
import { PopularBundlePlansCategoryCard } from "../../components/PopularBundlePlansSection";
import { recordBundleCatalogView } from "../../../services/bundleCartService";
import { api, type ApiCatalogCategory } from "../../../lib/apiClient";
import type { ApiBundlePlan } from "../../../lib/apiClient";
import { categoryTileClass, isImageIcon } from "../../../lib/catalogUtils";

export default function ServiceMarketplace() {
  const navigate = useNavigate();
  const location = useLocation();
  const bundleSectionRef = useRef<HTMLDivElement>(null);
  const [categories, setCategories] = useState<ApiCatalogCategory[]>([]);
  const [bundleCount, setBundleCount] = useState(0);

  useEffect(() => {
    if (location.hash === "#popular-bundle-plans") {
      window.setTimeout(() => {
        bundleSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [location.hash, bundleCount]);

  useEffect(() => {
    api
      .getCatalogCategories()
      .then(({ categories: data }) => setCategories(data))
      .catch(() => setCategories([]));
    api
      .getCatalogBundlePlans()
      .then(({ bundles }: { bundles: ApiBundlePlan[] }) => setBundleCount(bundles.length))
      .catch(() => setBundleCount(0));
  }, []);

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6">
      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <h1 className="text-2xl font-bold mb-6">Marketing Services</h1>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search marketing services..."
              className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
        </div>
      </div>

      <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
        <div className="max-w-7xl">
          <h1 className="text-3xl font-bold text-foreground mb-2">Marketing Services</h1>
          <p className="text-muted-foreground">Discover expert marketing services to grow your business</p>
        </div>
      </div>

      <div className="px-4 lg:px-8 py-6 lg:max-w-7xl lg:mx-auto">
        <div className="mb-6">
          <h2 className="text-lg lg:text-xl font-semibold mb-1">All Marketing Services</h2>
          <p className="text-sm lg:text-base text-muted-foreground">Browse all categories</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          <div ref={bundleSectionRef} id="popular-bundle-plans" className="col-span-2 lg:col-span-2">
            <PopularBundlePlansCategoryCard
              bundleCount={bundleCount}
              onClick={() => {
                recordBundleCatalogView();
                navigate("/business/bundle-plans");
              }}
            />
          </div>

          {categories.map((category) => {
            const isLocalBusiness = category.name.toLowerCase().includes("local business");
            return (
              <Card
                key={category.id}
                hover
                onClick={() => navigate(`/business/category/${category.id}`)}
                className={`p-4 lg:p-5 relative ${isLocalBusiness ? "border-2 border-orange-500" : ""}`}
              >
                {isLocalBusiness && (
                  <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                    🔥 Hot
                  </span>
                )}
                <div
                  className={`${categoryTileClass(category.color)} w-12 h-12 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center mb-3 text-2xl lg:text-3xl overflow-hidden`}
                >
                  {isImageIcon(category.icon) ? (
                    <img src={category.icon} alt="" className="w-full h-full object-cover" />
                  ) : (
                    category.icon
                  )}
                </div>
                <h3 className="font-semibold text-sm lg:text-base mb-2 line-clamp-2">{category.name}</h3>
                <p className="text-xs lg:text-sm text-muted-foreground">
                  {category.serviceCount ?? 0} services
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
