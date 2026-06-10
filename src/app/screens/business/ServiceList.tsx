import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { recordCategoryView } from "../../../services/marketingService";
import { ArrowLeft, Loader2 } from "lucide-react";
import Card from "../../components/ui/Card";
import { api, type ApiCatalogCategory, type ApiCatalogService } from "../../../lib/apiClient";
import { categoryHeaderClass } from "../../../lib/catalogUtils";

export default function ServiceList() {
  const navigate = useNavigate();
  const { categoryId } = useParams();
  const recordedCategoryRef = useRef<string | null>(null);
  const [category, setCategory] = useState<ApiCatalogCategory | null>(null);
  const [services, setServices] = useState<ApiCatalogService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = Number(categoryId);
    if (!Number.isFinite(id)) {
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([api.getCatalogCategory(id), api.getCatalogServices(id)])
      .then(([categoryRes, servicesRes]) => {
        setCategory(categoryRes.category);
        setServices(servicesRes.services);
      })
      .catch(() => {
        setCategory(null);
        setServices([]);
      })
      .finally(() => setLoading(false));
  }, [categoryId]);

  useEffect(() => {
    if (!category) return;
    if (recordedCategoryRef.current === category.name) return;
    recordedCategoryRef.current = category.name;
    recordCategoryView(category.name);
  }, [category]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!category) {
    return <div className="p-6">Category not found</div>;
  }

  const headerGradient = categoryHeaderClass(category.color);

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6">
      <div className={`lg:hidden sticky top-0 z-40 bg-gradient-to-br ${headerGradient} text-white shadow-md`}>
        <div className="px-4 pt-6 pb-6 safe-top">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold">{category.name}</h1>
              <p className="text-sm text-white/80">{services.length} services available</p>
            </div>
          </div>
        </div>
      </div>

      <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
        <div className="max-w-7xl flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-accent rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{category.name}</h1>
            <p className="text-muted-foreground mt-1">{services.length} services available</p>
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-8 py-4 lg:py-6 lg:max-w-7xl lg:mx-auto">
        <div className="mb-4 lg:mb-6">
          <h2 className="text-sm lg:text-base font-semibold text-muted-foreground mb-3">Available Services</h2>
        </div>

        {services.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">No services available in this category yet.</Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
            {services.map((service) => (
              <Card
                key={service.id}
                hover
                onClick={() => navigate(`/business/service/${service.id}`)}
                className="p-4 lg:p-5 cursor-pointer"
              >
                <div className="flex gap-4 items-start">
                  {service.imageUrl ? (
                    <img
                      src={service.imageUrl}
                      alt={service.name}
                      className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl object-cover shrink-0"
                    />
                  ) : (
                    <div className={`w-14 h-14 lg:w-16 lg:h-16 ${category.color} rounded-2xl shrink-0`} />
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm lg:text-base mb-2">{service.name}</h3>
                    <p className="text-xs lg:text-sm text-muted-foreground line-clamp-3">{service.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
