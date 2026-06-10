import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Plus, Edit2, Trash2, Menu, X, Home, Briefcase, AlertCircle, MessageSquare, Tag, User, LogOut, ChevronRight, Eye, EyeOff, CheckCircle, Upload, Loader2 } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import { api, ApiError, type ApiBundlePlan, type ApiCatalogService } from "../../../lib/apiClient";
import { isImageIcon } from "../../../lib/catalogUtils";

interface ServicePackage {
  name: string;
  price: string;
  features: string[];
  popular?: boolean;
}

interface Service {
  id: number;
  name: string;
  categoryId: number;
  description: string;
  image: string;
  packages: ServicePackage[];
  isActive: boolean;
  isPopular: boolean;
}

interface BundlePlan {
  id: number;
  name: string;
  description: string;
  image: string;
  services: string[];
  isPopular: boolean;
  isActive: boolean;
}

const MAX_POPULAR_SERVICES = 5;

interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  isActive: boolean;
}

export default function ServicesManagement() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();
  const [showMenu, setShowMenu] = useState(false);
  const [activeTab, setActiveTab] = useState<"categories" | "bundles">("categories");
  const [categoryServicesView, setCategoryServicesView] = useState<number | null>(null);
  const [serviceFormCategoryId, setServiceFormCategoryId] = useState<number | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);

  // Category form states
  const [categoryName, setCategoryName] = useState("");
  const [categoryIcon, setCategoryIcon] = useState("📱");
  const [categoryColor, setCategoryColor] = useState("bg-purple-600");

  // Service form states
  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [serviceImage, setServiceImage] = useState("");
  const [serviceImageFile, setServiceImageFile] = useState<File | null>(null);
  const [servicePackages, setServicePackages] = useState<ServicePackage[]>([
    { name: "", price: "", features: [""], popular: false },
  ]);
  const [serviceIsPopular, setServiceIsPopular] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [bundles, setBundles] = useState<BundlePlan[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingService, setSavingService] = useState(false);
  const [showBundleModal, setShowBundleModal] = useState(false);
  const [editingBundle, setEditingBundle] = useState<BundlePlan | null>(null);
  const [bundleName, setBundleName] = useState("");
  const [bundleDescription, setBundleDescription] = useState("");
  const [bundleImage, setBundleImage] = useState("");
  const [bundleImageFile, setBundleImageFile] = useState<File | null>(null);
  const [bundleServices, setBundleServices] = useState<string[]>([""]);
  const [bundleIsPopular, setBundleIsPopular] = useState(false);
  const [savingBundle, setSavingBundle] = useState(false);

  const popularServiceCount = services.filter((s) => s.isPopular).length;

  const mapService = (s: ApiCatalogService): Service => ({
    id: s.id,
    name: s.name,
    categoryId: s.categoryId,
    description: s.description,
    image: s.imageUrl,
    packages: s.packages,
    isActive: s.isActive,
    isPopular: Boolean(s.isPopular),
  });

  const mapBundle = (b: ApiBundlePlan): BundlePlan => ({
    id: b.id,
    name: b.name,
    description: b.description,
    image: b.imageUrl,
    services: b.services,
    isPopular: b.isPopular,
    isActive: b.isActive,
  });

  const loadCatalog = async () => {
    try {
      setLoadingCatalog(true);
      const [{ categories: catData }, { services: svcData }, { bundles: bundleData }] =
        await Promise.all([
          api.getCatalogCategories(),
          api.getAllCatalogServices(),
          api.getCatalogBundlePlans(),
        ]);
      setCategories(
        catData.map((cat) => ({
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isActive: cat.isActive,
        })),
      );
      setServices(svcData.map(mapService));
      setBundles(bundleData.map(mapBundle));
    } catch {
      toast.error("Could not load catalog.");
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  const iconOptions = ["📱", "🎨", "📸", "💬", "💻", "📢", "📊", "🛒", "🏪", "🎉", "🤖", "📈"];
  const colorOptions = [
    { name: "Purple", value: "bg-purple-600" },
    { name: "Pink", value: "bg-pink-600" },
    { name: "Blue", value: "bg-blue-600" },
    { name: "Green", value: "bg-green-600" },
    { name: "Indigo", value: "bg-indigo-600" },
    { name: "Red", value: "bg-red-600" },
    { name: "Yellow", value: "bg-yellow-600" },
    { name: "Orange", value: "bg-orange-600" },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
      toast.error("Could not sign you out. Please try again.");
    }
  };

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCategoryName("");
    setCategoryIcon("📱");
    setCategoryColor("bg-purple-600");
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    resetCategoryForm();
  };

  const handleAddCategory = () => {
    resetCategoryForm();
    setShowCategoryModal(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryIcon(category.icon);
    setCategoryColor(category.color);
    setShowCategoryModal(true);
  };

  const handleCategoryIconUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Icon image must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setCategoryIcon(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const renderCategoryIcon = (icon: string, color: string, size = "text-2xl") => {
    if (isImageIcon(icon)) {
      return <img src={icon} alt="" className="w-full h-full object-cover rounded-xl" />;
    }
    return <span className={size}>{icon}</span>;
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;

    const payload = {
      name: categoryName.trim(),
      icon: categoryIcon,
      color: categoryColor,
    };

    try {
      setSavingCategory(true);
      if (editingCategory) {
        const { category } = await api.updateCatalogCategory(editingCategory.id, payload);
        setCategories((prev) =>
          prev.map((c) =>
            c.id === category.id
              ? { id: category.id, name: category.name, icon: category.icon, color: category.color, isActive: category.isActive }
              : c,
          ),
        );
        toast.success("Category updated.");
      } else {
        const { category } = await api.createCatalogCategory(payload);
        setCategories((prev) => [
          ...prev,
          { id: category.id, name: category.name, icon: category.icon, color: category.color, isActive: category.isActive },
        ]);
        toast.success("Category published.");
      }
      closeCategoryModal();
    } catch {
      toast.error(editingCategory ? "Could not update category." : "Could not publish category.");
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category? All services in it will also be deleted.")) return;

    try {
      await api.deleteCatalogCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setServices((prev) => prev.filter((s) => s.categoryId !== id));
      toast.success("Category deleted.");
    } catch {
      toast.error("Could not delete category.");
    }
  };

  const handleToggleCategoryStatus = async (id: number) => {
    try {
      const { category } = await api.toggleCatalogCategoryStatus(id);
      setCategories((prev) =>
        prev.map((c) =>
          c.id === category.id
            ? { ...c, isActive: category.isActive }
            : c,
        ),
      );
      toast.success(category.isActive ? "Category is now active." : "Category is now inactive.");
    } catch {
      toast.error("Could not update category status.");
    }
  };

  const handleServiceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setServiceImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setServiceImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveServiceImage = () => {
    setServiceImage("");
    setServiceImageFile(null);
  };

  const emptyPackage = (): ServicePackage => ({
    name: "",
    price: "",
    features: [""],
    popular: false,
  });

  const resetServiceForm = () => {
    setEditingService(null);
    setServiceName("");
    setServiceDescription("");
    setServiceImage("");
    setServiceImageFile(null);
    setServicePackages([emptyPackage()]);
    setServiceFormCategoryId(null);
    setServiceIsPopular(false);
  };

  const closeServiceModal = () => {
    setShowServiceModal(false);
    resetServiceForm();
  };

  const handleAddService = (categoryId?: number) => {
    resetServiceForm();
    setServiceFormCategoryId(categoryId ?? categoryServicesView ?? null);
    setShowServiceModal(true);
  };

  const handleEditService = (service: Service) => {
    setEditingService(service);
    setServiceName(service.name);
    setServiceDescription(service.description);
    setServiceImage(service.image);
    setServiceImageFile(null);
    setServicePackages(
      service.packages.map((pkg) => ({
        ...pkg,
        features: [...pkg.features],
      })),
    );
    setServiceFormCategoryId(service.categoryId);
    setServiceIsPopular(service.isPopular);
    setShowServiceModal(true);
  };

  const handleSaveService = async () => {
    if (!serviceName.trim() || !serviceDescription.trim() || !serviceFormCategoryId) return;

    const payload = {
      categoryId: serviceFormCategoryId,
      name: serviceName.trim(),
      description: serviceDescription.trim(),
      imageUrl: serviceImage,
      packages: servicePackages,
      isPopular: serviceIsPopular,
    };

    try {
      setSavingService(true);
      if (editingService) {
        const { service } = await api.updateCatalogService(editingService.id, payload);
        setServices((prev) => prev.map((s) => (s.id === service.id ? mapService(service) : s)));
        toast.success("Service updated.");
      } else {
        const { service } = await api.createCatalogService(payload);
        setServices((prev) => [...prev, mapService(service)]);
        toast.success("Service published.");
      }
      closeServiceModal();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : editingService
            ? "Could not update service."
            : "Could not publish service.",
      );
    } finally {
      setSavingService(false);
    }
  };

  const resetBundleForm = () => {
    setEditingBundle(null);
    setBundleName("");
    setBundleDescription("");
    setBundleImage("");
    setBundleImageFile(null);
    setBundleServices([""]);
    setBundleIsPopular(false);
  };

  const closeBundleModal = () => {
    setShowBundleModal(false);
    resetBundleForm();
  };

  const handleAddBundle = () => {
    resetBundleForm();
    setShowBundleModal(true);
  };

  const handleEditBundle = (bundle: BundlePlan) => {
    setEditingBundle(bundle);
    setBundleName(bundle.name);
    setBundleDescription(bundle.description);
    setBundleImage(bundle.image);
    setBundleImageFile(null);
    setBundleServices(bundle.services.length > 0 ? [...bundle.services] : [""]);
    setBundleIsPopular(bundle.isPopular);
    setShowBundleModal(true);
  };

  const handleBundleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setBundleImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setBundleImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSaveBundle = async () => {
    if (!bundleName.trim() || !bundleDescription.trim()) return;

    const payload = {
      name: bundleName.trim(),
      description: bundleDescription.trim(),
      imageUrl: bundleImage,
      services: bundleServices.filter((s) => s.trim()),
      isPopular: bundleIsPopular,
    };

    try {
      setSavingBundle(true);
      if (editingBundle) {
        const { bundle } = await api.updateCatalogBundlePlan(editingBundle.id, payload);
        setBundles((prev) => prev.map((b) => (b.id === bundle.id ? mapBundle(bundle) : b)));
        toast.success("Bundle plan updated.");
      } else {
        const { bundle } = await api.createCatalogBundlePlan(payload);
        setBundles((prev) => [...prev, mapBundle(bundle)]);
        toast.success("Bundle plan published.");
      }
      closeBundleModal();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save bundle plan.");
    } finally {
      setSavingBundle(false);
    }
  };

  const handleDeleteBundle = async (id: number) => {
    if (!confirm("Are you sure you want to delete this bundle plan?")) return;
    try {
      await api.deleteCatalogBundlePlan(id);
      setBundles((prev) => prev.filter((b) => b.id !== id));
      toast.success("Bundle plan deleted.");
    } catch {
      toast.error("Could not delete bundle plan.");
    }
  };

  const handleToggleBundleStatus = async (id: number) => {
    try {
      const { bundle } = await api.toggleCatalogBundlePlanStatus(id);
      setBundles((prev) => prev.map((b) => (b.id === bundle.id ? mapBundle(bundle) : b)));
      toast.success(bundle.isActive ? "Bundle plan is now active." : "Bundle plan is now inactive.");
    } catch {
      toast.error("Could not update bundle status.");
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!confirm("Are you sure you want to delete this service?")) return;

    try {
      await api.deleteCatalogService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      toast.success("Service deleted.");
    } catch {
      toast.error("Could not delete service.");
    }
  };

  const handleToggleServiceStatus = async (id: number) => {
    try {
      const { service } = await api.toggleCatalogServiceStatus(id);
      setServices((prev) => prev.map((s) => (s.id === service.id ? mapService(service) : s)));
      toast.success(service.isActive ? "Service is now active." : "Service is now inactive.");
    } catch {
      toast.error("Could not update service status.");
    }
  };

  const addPackage = () => {
    setServicePackages([...servicePackages, emptyPackage()]);
  };

  const removePackage = (index: number) => {
    setServicePackages(servicePackages.filter((_, i) => i !== index));
  };

  const updatePackage = (index: number, field: keyof ServicePackage, value: any) => {
    setServicePackages(servicePackages.map((pkg, i) =>
      i === index ? { ...pkg, [field]: value } : pkg
    ));
  };

  const addFeature = (packageIndex: number) => {
    const updatedPackages = [...servicePackages];
    updatedPackages[packageIndex].features.push("");
    setServicePackages(updatedPackages);
  };

  const removeFeature = (packageIndex: number, featureIndex: number) => {
    const updatedPackages = [...servicePackages];
    updatedPackages[packageIndex].features = updatedPackages[packageIndex].features.filter((_, i) => i !== featureIndex);
    setServicePackages(updatedPackages);
  };

  const updateFeature = (packageIndex: number, featureIndex: number, value: string) => {
    const updatedPackages = [...servicePackages];
    updatedPackages[packageIndex].features[featureIndex] = value;
    setServicePackages(updatedPackages);
  };

  const getServicesForCategory = (categoryId: number) => {
    return services.filter(s => s.categoryId === categoryId);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Side Menu Overlay */}
      {showMenu && (
        <div
          className="fixed inset-0 bg-black/50 z-50"
          onClick={() => setShowMenu(false)}
        />
      )}

      {/* Side Menu */}
      <div
        className={`fixed top-0 left-0 h-full w-72 bg-white shadow-xl z-50 transform transition-transform duration-300 flex flex-col ${
          showMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-foreground">Menu</h2>
            <button
              onClick={() => setShowMenu(false)}
              className="p-2 hover:bg-accent rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-accent transition text-left"
                >
                  <Icon className="w-5 h-5 text-muted-foreground" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Logout Button at Bottom */}
        <div className="p-6 pb-24 border-t border-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Header */}
      <div className="sticky top-0 z-40 bg-white px-4 py-4 safe-top shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowMenu(true)}
            className="p-2 hover:bg-accent rounded-xl transition"
          >
            <Menu className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold">Services Management</h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white px-4 py-3 border-b border-border">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setActiveTab("categories");
              setCategoryServicesView(null);
            }}
            className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
              activeTab === "categories"
                ? "bg-primary text-white"
                : "bg-gray-100 text-muted-foreground"
            }`}
          >
            Categories
          </button>
          <button
            onClick={() => {
              setActiveTab("bundles");
              setCategoryServicesView(null);
            }}
            className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
              activeTab === "bundles"
                ? "bg-primary text-white"
                : "bg-gray-100 text-muted-foreground"
            }`}
          >
            Bundle
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6">
        {activeTab === "categories" ? (
          <div className="space-y-4">
            {categoryServicesView !== null ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setCategoryServicesView(null)}
                    className="text-sm font-semibold text-primary"
                  >
                    ← Back to Categories
                  </button>
                  <Button onClick={() => handleAddService(categoryServicesView)} className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Add Service
                  </Button>
                </div>
                <h2 className="text-lg font-bold">
                  {categories.find((c) => c.id === categoryServicesView)?.name ?? "Category"} Services
                </h2>
                {loadingCatalog ? (
                  <div className="flex justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : getServicesForCategory(categoryServicesView).length === 0 ? (
                  <Card className="p-6 text-center">
                    <p className="text-muted-foreground text-sm mb-4">No services in this category yet</p>
                    <Button onClick={() => handleAddService(categoryServicesView)}>Add First Service</Button>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {getServicesForCategory(categoryServicesView).map((service) => (
                      <Card key={service.id} className="overflow-hidden">
                        {service.image && (
                          <div className="relative">
                            <img src={service.image} alt={service.name} className="w-full h-48 object-cover" />
                            <div className="absolute top-3 right-3 flex gap-2">
                              {service.isPopular && (
                                <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500 text-white">
                                  Popular
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleToggleServiceStatus(service.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                                  service.isActive ? "bg-green-500 text-white" : "bg-gray-500 text-white"
                                }`}
                              >
                                {service.isActive ? "Active" : "Inactive"}
                              </button>
                            </div>
                          </div>
                        )}
                        <div className="p-4">
                          <h4 className="text-xl font-bold mb-2">{service.name}</h4>
                          <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{service.description}</p>
                          <div className="flex gap-2 pt-3 border-t border-border">
                            <button
                              type="button"
                              onClick={() => handleEditService(service)}
                              className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
                            >
                              <Edit2 className="w-4 h-4" />
                              Edit Service
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteService(service.id)}
                              className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Categories ({categories.length})</h2>
              <Button onClick={handleAddCategory} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Category
              </Button>
            </div>

            {loadingCatalog ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
            <div className="space-y-3">
              {categories.map((category) => {
                const serviceCount = getServicesForCategory(category.id).length;
                return (
                <Card key={category.id} className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-12 h-12 ${category.color} rounded-xl flex items-center justify-center text-white overflow-hidden shrink-0`}>
                      {renderCategoryIcon(category.icon, category.color)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{category.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {serviceCount} services
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleCategoryStatus(category.id)}
                      className={`p-2 rounded-xl transition ${
                        category.isActive ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {category.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (serviceCount === 0) {
                          handleAddService(category.id);
                          return;
                        }
                        setCategoryServicesView(category.id);
                      }}
                      className="flex-1 py-2 px-4 bg-blue-50 text-blue-600 rounded-xl font-semibold hover:bg-blue-100 transition"
                    >
                      {serviceCount === 0 ? "Add Services" : "View Services"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditCategory(category)}
                      className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(category.id)}
                      className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              );
              })}
            </div>
            )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Bundle Plans ({bundles.length})</h2>
              <Button onClick={handleAddBundle} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Bundle
              </Button>
            </div>

            {loadingCatalog ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : bundles.length === 0 ? (
              <Card className="p-6 text-center">
                <p className="text-muted-foreground text-sm mb-4">No bundle plans yet</p>
                <Button onClick={handleAddBundle}>Create First Bundle</Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {bundles.map((bundle) => (
                  <Card key={bundle.id} className="overflow-hidden">
                    {bundle.image && (
                      <div className="relative">
                        <img src={bundle.image} alt={bundle.name} className="w-full h-48 object-cover" />
                        <div className="absolute top-3 right-3 flex gap-2">
                          {bundle.isPopular && (
                            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500 text-white">
                              Most Popular
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleToggleBundleStatus(bundle.id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                              bundle.isActive ? "bg-green-500 text-white" : "bg-gray-500 text-white"
                            }`}
                          >
                            {bundle.isActive ? "Active" : "Inactive"}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="p-4">
                      <h4 className="text-xl font-bold mb-2">{bundle.name}</h4>
                      <p className="text-sm text-muted-foreground mb-4">{bundle.description}</p>
                      <div className="mb-4 space-y-2">
                        {bundle.services.slice(0, 4).map((item, index) => (
                          <div key={index} className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                            <span className="text-sm text-foreground">{item}</span>
                          </div>
                        ))}
                        {bundle.services.length > 4 && (
                          <p className="text-xs text-muted-foreground pl-6">
                            +{bundle.services.length - 4} more included services
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2 pt-3 border-t border-border">
                        <button
                          type="button"
                          onClick={() => handleEditBundle(bundle)}
                          className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
                        >
                          <Edit2 className="w-4 h-4" />
                          Edit Bundle
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteBundle(bundle.id)}
                          className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-bold">{editingCategory ? "Edit Category" : "Create New Category"}</h2>
              <button
                type="button"
                onClick={closeCategoryModal}
                className="p-2 hover:bg-accent rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 pb-24">
              <div>
                <label className="block text-sm font-semibold mb-2">Category Name</label>
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="e.g., Digital Marketing"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold">Icon</label>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCategoryIconUpload}
                      className="hidden"
                      id="category-icon-upload"
                    />
                    <label
                      htmlFor="category-icon-upload"
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-semibold cursor-pointer hover:bg-blue-100 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload
                    </label>
                  </div>
                </div>
                {isImageIcon(categoryIcon) && (
                  <div className={`w-14 h-14 mb-3 ${categoryColor} rounded-xl overflow-hidden`}>
                    <img src={categoryIcon} alt="Category icon preview" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="grid grid-cols-6 gap-2">
                  {iconOptions.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setCategoryIcon(icon)}
                      className={`p-3 text-2xl rounded-xl border-2 transition ${
                        categoryIcon === icon ? "border-primary bg-blue-50" : "border-gray-200"
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Color</label>
                <div className="grid grid-cols-2 gap-2">
                  {colorOptions.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setCategoryColor(color.value)}
                      className={`p-3 rounded-xl border-2 transition ${
                        categoryColor === color.value ? "border-primary" : "border-gray-200"
                      }`}
                    >
                      <div className={`h-8 ${color.value} rounded-lg mb-2`}></div>
                      <p className="text-xs font-medium text-center">{color.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={closeCategoryModal}
                  className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleSaveCategory()}
                  className="flex-1"
                  disabled={!categoryName.trim() || savingCategory}
                >
                  {savingCategory ? "Saving..." : editingCategory ? "Update" : "Publish"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Service Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl my-8">
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-3xl">
              <h2 className="text-lg font-bold">{editingService ? "Edit Service" : "Create New Service"}</h2>
              <button
                type="button"
                onClick={closeServiceModal}
                className="p-2 hover:bg-accent rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto pb-24">
              <div>
                <label className="block text-sm font-semibold mb-2">Category</label>
                {editingService ? (
                  <div className="w-full px-4 py-3 bg-gray-100 rounded-xl text-sm font-medium">
                    {categories.find((c) => c.id === serviceFormCategoryId)?.name ?? "—"}
                  </div>
                ) : (
                  <select
                    value={serviceFormCategoryId || ""}
                    onChange={(e) => setServiceFormCategoryId(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {isImageIcon(cat.icon) ? "🖼️" : cat.icon} {cat.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Service Name</label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="e.g., Social Media Management"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Description</label>
                <textarea
                  value={serviceDescription}
                  onChange={(e) => setServiceDescription(e.target.value)}
                  placeholder="Describe your service..."
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="service-is-popular"
                    checked={serviceIsPopular}
                    disabled={!serviceIsPopular && popularServiceCount >= MAX_POPULAR_SERVICES}
                    onChange={(e) => setServiceIsPopular(e.target.checked)}
                    className="w-4 h-4 mt-1 text-primary"
                  />
                  <div>
                    <label htmlFor="service-is-popular" className="text-sm font-semibold block">
                      Show in Popular Marketing Services
                    </label>
                    <p className="text-xs text-muted-foreground mt-1">
                      {popularServiceCount}/{MAX_POPULAR_SERVICES} slots used on the business owner home page.
                      {!serviceIsPopular && popularServiceCount >= MAX_POPULAR_SERVICES
                        ? " Uncheck another service first."
                        : ""}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Service Cover Image</label>

                {serviceImage ? (
                  <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden border-2 border-gray-200">
                      <img
                        src={serviceImage}
                        alt="Service cover"
                        className="w-full h-48 object-cover"
                      />
                      <button
                        onClick={handleRemoveServiceImage}
                        className="absolute top-3 right-3 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleServiceImageUpload}
                        className="hidden"
                        id="service-image-change"
                      />
                      <label
                        htmlFor="service-image-change"
                        className="flex-1 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold text-center cursor-pointer hover:bg-blue-100 transition"
                      >
                        Change Image
                      </label>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleServiceImageUpload}
                      className="hidden"
                      id="service-image-upload"
                    />
                    <label
                      htmlFor="service-image-upload"
                      className="w-full px-4 py-8 bg-gray-100 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-200 transition border-2 border-dashed border-gray-300"
                    >
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        Click to upload cover image
                      </span>
                      <span className="text-xs text-muted-foreground">
                        JPG, PNG, or WebP (Max 5MB)
                      </span>
                    </label>
                  </div>
                )}

                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-2">Or enter image URL:</p>
                  <input
                    type="url"
                    value={serviceImageFile ? "" : serviceImage}
                    onChange={(e) => setServiceImage(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    disabled={!!serviceImageFile}
                    className="w-full px-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold">Packages</label>
                  <Button onClick={addPackage} size="sm" className="flex items-center gap-1">
                    <Plus className="w-3 h-3" />
                    Add Package
                  </Button>
                </div>

                <div className="space-y-4">
                  {servicePackages.map((pkg, pkgIndex) => (
                    <Card key={pkgIndex} className="p-4 bg-gray-50">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-sm">Package {pkgIndex + 1}</h4>
                        {servicePackages.length > 1 && (
                          <button
                            onClick={() => removePackage(pkgIndex)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium mb-1">Package Name</label>
                            <input
                              type="text"
                              value={pkg.name}
                              onChange={(e) => updatePackage(pkgIndex, "name", e.target.value)}
                              placeholder="e.g., Basic"
                              className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Price</label>
                            <input
                              type="text"
                              value={pkg.price}
                              onChange={(e) => updatePackage(pkgIndex, "price", e.target.value)}
                              placeholder="e.g., ₹8,999"
                              className="w-full px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-medium">Features</label>
                            <button
                              onClick={() => addFeature(pkgIndex)}
                              className="text-xs text-primary font-medium"
                            >
                              + Add Feature
                            </button>
                          </div>
                          <div className="space-y-2">
                            {pkg.features.map((feature, featureIndex) => (
                              <div key={featureIndex} className="flex gap-2">
                                <input
                                  type="text"
                                  value={feature}
                                  onChange={(e) => updateFeature(pkgIndex, featureIndex, e.target.value)}
                                  placeholder="Feature description"
                                  className="flex-1 px-3 py-2 bg-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                                />
                                {pkg.features.length > 1 && (
                                  <button
                                    onClick={() => removeFeature(pkgIndex, featureIndex)}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id={`popular-${pkgIndex}`}
                            checked={pkg.popular || false}
                            onChange={(e) => updatePackage(pkgIndex, "popular", e.target.checked)}
                            className="w-4 h-4 text-primary"
                          />
                          <label htmlFor={`popular-${pkgIndex}`} className="text-sm">
                            Mark as Popular
                          </label>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={closeServiceModal}
                  className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleSaveService()}
                  className="flex-1"
                  disabled={
                    !serviceName.trim() ||
                    !serviceDescription.trim() ||
                    !serviceFormCategoryId ||
                    savingService ||
                    (!editingService &&
                      servicePackages.every((p) => !p.name.trim() || !p.price.trim()))
                  }
                >
                  {savingService ? "Saving..." : editingService ? "Update" : "Publish"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showBundleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-bold">{editingBundle ? "Edit Bundle Plan" : "Create Bundle Plan"}</h2>
              <button type="button" onClick={closeBundleModal} className="p-2 hover:bg-accent rounded-xl transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 pb-24">
              <div>
                <label className="block text-sm font-semibold mb-2">Bundle Name</label>
                <input
                  type="text"
                  value={bundleName}
                  onChange={(e) => setBundleName(e.target.value)}
                  placeholder="e.g., Premium Plan"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Description</label>
                <textarea
                  value={bundleDescription}
                  onChange={(e) => setBundleDescription(e.target.value)}
                  placeholder="Describe this bundle plan..."
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Bundle Cover Image</label>
                {bundleImage ? (
                  <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden border-2 border-gray-200">
                      <img src={bundleImage} alt="Bundle cover" className="w-full h-48 object-cover" />
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBundleImageUpload}
                      className="hidden"
                      id="bundle-image-change"
                    />
                    <label
                      htmlFor="bundle-image-change"
                      className="block px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold text-center cursor-pointer hover:bg-blue-100 transition"
                    >
                      Change Image
                    </label>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBundleImageUpload}
                      className="hidden"
                      id="bundle-image-upload"
                    />
                    <label
                      htmlFor="bundle-image-upload"
                      className="w-full px-4 py-8 bg-gray-100 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-gray-200 transition border-2 border-dashed border-gray-300"
                    >
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">
                        Click to upload cover image
                      </span>
                      <span className="text-xs text-muted-foreground">
                        JPG, PNG, or WebP (Max 5MB)
                      </span>
                    </label>
                  </div>
                )}

                <div className="mt-3">
                  <p className="text-xs text-muted-foreground mb-2">Or enter image URL:</p>
                  <input
                    type="url"
                    value={bundleImageFile ? "" : bundleImage}
                    onChange={(e) => setBundleImage(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    disabled={!!bundleImageFile}
                    className="w-full px-4 py-2 bg-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold">Included Services</label>
                  <button
                    type="button"
                    onClick={() => setBundleServices([...bundleServices, ""])}
                    className="text-xs text-primary font-medium"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {bundleServices.map((item, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const next = [...bundleServices];
                          next[index] = e.target.value;
                          setBundleServices(next);
                        }}
                        placeholder="What's included in this bundle"
                        className="flex-1 px-3 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      {bundleServices.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setBundleServices(bundleServices.filter((_, i) => i !== index))}
                          className="p-2 text-red-600 hover:bg-red-50 rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="bundle-is-popular"
                  checked={bundleIsPopular}
                  onChange={(e) => setBundleIsPopular(e.target.checked)}
                  className="w-4 h-4 text-primary"
                />
                <label htmlFor="bundle-is-popular" className="text-sm">
                  Mark as Most Popular bundle
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <Button onClick={closeBundleModal} className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300">
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleSaveBundle()}
                  className="flex-1"
                  disabled={!bundleName.trim() || !bundleDescription.trim() || savingBundle}
                >
                  {savingBundle ? "Saving..." : editingBundle ? "Update" : "Publish"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
