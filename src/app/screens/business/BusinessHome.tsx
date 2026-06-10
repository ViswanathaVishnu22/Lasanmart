import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Search,
  MapPin,
  Bell,
  X,
  ChevronRight,
  Navigation,
  Loader2,
} from "lucide-react";
import Card from "../../components/ui/Card";
import HeroBanner from "../../components/HeroBanner";
import PromoAdsSection from "../../components/PromoAdsSection";
import { quickActions } from "../../data/categoriesData";
import { api, type ApiCatalogCategory, type ApiCatalogService } from "../../../lib/apiClient";
import { categoryTileClass, isImageIcon } from "../../../lib/catalogUtils";
import { INDIAN_CITIES, parseCityState } from "../../../data/indianCities";
import PopularBundlePlansSection from "../../components/PopularBundlePlansSection";
import { useBusinessLocation } from "../../../hooks/useBusinessLocation";
import { useNotificationCount } from "../../../hooks/useNotificationCount";
import { getSupportConversation } from "../../../services/chatService";

export default function BusinessHome() {
  const navigate = useNavigate();
  const { unreadCount: notificationCount } = useNotificationCount();
  const [locationSearch, setLocationSearch] = useState("");
  const [catalogCategories, setCatalogCategories] = useState<ApiCatalogCategory[]>([]);
  const [popularServices, setPopularServices] = useState<ApiCatalogService[]>([]);

  useEffect(() => {
    api
      .getCatalogCategories()
      .then(({ categories }) => setCatalogCategories(categories))
      .catch(() => setCatalogCategories([]));
    api
      .getPopularCatalogServices()
      .then(({ services }) => setPopularServices(services))
      .catch(() => setPopularServices([]));
  }, []);

  const {
    location: selectedLocation,
    displayLabel,
    loading: locationLoading,
    detecting,
    showPermissionPrompt,
    showLocationModal,
    setShowLocationModal,
    detectAndSaveLocation,
    saveManualLocation,
    openLocationPicker,
    dismissPermissionPrompt,
  } = useBusinessLocation();

  const filteredLocations = INDIAN_CITIES.filter((city) =>
    city.toLowerCase().includes(locationSearch.toLowerCase()),
  );

  const trimmedSearch = locationSearch.trim();
  const showCustomLocation =
    trimmedSearch.length > 0 &&
    !INDIAN_CITIES.some((city) => city.toLowerCase() === trimmedSearch.toLowerCase());

  const handleLocationSelect = (label: string) => {
    void saveManualLocation(label);
    setLocationSearch("");
  };

  const closeLocationModal = () => {
    setShowLocationModal(false);
    setLocationSearch("");
  };

  const handleQuickAction = async (actionId: number) => {
    switch (actionId) {
      case 1:
        navigate("/business/marketplace");
        break;
      case 2:
        navigate("/business/marketplace#popular-bundle-plans");
        break;
      case 3:
        navigate("/business/projects");
        break;
      case 4:
        navigate("/business/orders");
        break;
      case 5: {
        try {
          const support = await getSupportConversation();
          navigate(support ? `/business/chat/${support.id}` : "/business/chat");
        } catch {
          navigate("/business/chat");
        }
        break;
      }
      case 6:
        navigate("/business/notifications");
        break;
      default:
        break;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6">
      {/* Mobile Header - Hidden on Desktop */}
      <div className="lg:hidden sticky top-0 z-40 bg-white px-4 pt-6 pb-4 safe-top shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={openLocationPicker}
            disabled={locationLoading || detecting}
            className="flex items-center gap-2 flex-1 hover:bg-accent rounded-xl p-2 -ml-2 transition disabled:opacity-70"
          >
            <MapPin className="w-5 h-5 text-primary shrink-0" />
            <div className="flex-1 text-left min-w-0">
              <p className="text-xs text-muted-foreground">Current Location</p>
              <p className="text-sm font-semibold truncate">{displayLabel}</p>
            </div>
            {detecting ? (
              <Loader2 className="w-4 h-4 text-muted-foreground animate-spin shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            )}
          </button>
          <button
            onClick={() => navigate("/business/notifications")}
            className="relative p-2 hover:bg-accent rounded-xl transition"
          >
            <Bell className="w-6 h-6" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {notificationCount}
              </span>
            )}
          </button>
        </div>

        {/* Search Bar */}
        <button
          onClick={() => navigate("/business/marketplace")}
          className="w-full px-4 py-3.5 bg-gray-100 rounded-2xl flex items-center gap-3 text-left hover:bg-gray-200 transition"
        >
          <Search className="w-5 h-5 text-muted-foreground" />
          <span className="text-muted-foreground">Search marketing services</span>
        </button>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
        <div className="flex items-center justify-between max-w-7xl">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Home</h1>
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <button
                onClick={openLocationPicker}
                disabled={locationLoading || detecting}
                className="text-sm hover:text-primary transition disabled:opacity-70 flex items-center gap-2"
              >
                {displayLabel}
                {detecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              </button>
            </div>
          </div>
          <button
            onClick={() => navigate("/business/marketplace")}
            className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition font-medium"
          >
            Browse All Services
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 lg:px-8 py-6 space-y-8 lg:max-w-7xl lg:mx-auto">
        {/* Offers carousel — mobile */}
        <div className="lg:hidden">
          <HeroBanner />
        </div>

        {/* Categories */}
        <div>
          <h2 className="text-lg lg:text-xl font-bold mb-4">All Marketing Services</h2>
          <div className="grid grid-cols-4 lg:grid-cols-6 gap-3 lg:gap-4">
            {catalogCategories.slice(0, 11).map((category) => (
              <button
                key={category.id}
                onClick={() => navigate(`/business/category/${category.id}`)}
                className="flex flex-col items-center gap-2"
              >
                <div
                  className={`w-16 h-16 lg:w-20 lg:h-20 ${categoryTileClass(category.color)} rounded-2xl flex items-center justify-center text-2xl lg:text-3xl shadow-sm hover:shadow-md transition overflow-hidden`}
                >
                  {isImageIcon(category.icon) ? (
                    <img src={category.icon} alt="" className="w-full h-full object-cover" />
                  ) : (
                    category.icon
                  )}
                </div>
                <span className="text-xs lg:text-sm text-center text-foreground leading-tight">
                  {category.name}
                </span>
              </button>
            ))}
            <button
              onClick={() => navigate("/business/marketplace")}
              className="flex flex-col items-center gap-2"
            >
              <div className="w-16 h-16 lg:w-20 lg:h-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center text-2xl lg:text-3xl shadow-sm border-2 border-dashed border-gray-300 hover:shadow-md transition">
                <span className="text-gray-600">⋯</span>
              </div>
              <span className="text-xs lg:text-sm text-center text-foreground leading-tight">More</span>
            </button>
          </div>
        </div>

        <PromoAdsSection />

        <PopularBundlePlansSection />

        {popularServices.length > 0 && (
          <div>
            <div className="mb-4">
              <h2 className="text-lg lg:text-xl font-bold">Popular Marketing Services</h2>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
              {popularServices.map((service) => (
                <Card
                  key={service.id}
                  hover
                  onClick={() => navigate(`/business/service/${service.id}`)}
                  className="p-3 lg:p-4 cursor-pointer"
                >
                  <div className="flex gap-3 lg:gap-4 items-center">
                    {service.imageUrl ? (
                      <img
                        src={service.imageUrl}
                        alt={service.name}
                        className="w-16 h-16 lg:w-20 lg:h-20 object-cover rounded-lg shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 lg:w-20 lg:h-20 bg-primary/10 rounded-lg shrink-0 flex items-center justify-center text-primary font-bold">
                        {service.name.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm lg:text-base mb-1">{service.name}</h3>
                      <p className="text-xs lg:text-sm text-muted-foreground line-clamp-2">
                        {service.description}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg lg:text-xl font-bold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
            {quickActions.map((action) => (
              <button
                key={action.id}
                onClick={() => void handleQuickAction(action.id)}
                className="flex flex-col items-center gap-2 p-4 lg:p-5 bg-white rounded-2xl shadow-sm hover:shadow-md transition"
              >
                <div
                  className={`w-12 h-12 lg:w-14 lg:h-14 ${action.color} rounded-xl flex items-center justify-center text-2xl`}
                >
                  {action.icon}
                </div>
                <span className="text-xs lg:text-sm text-center font-medium">{action.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Promotional Banner */}
        <Card className="p-6 lg:p-8 bg-gradient-to-r from-purple-600 to-blue-600 text-white">
          <h3 className="text-lg lg:text-xl font-bold mb-2">Are You a Marketing Expert?</h3>
          <p className="text-sm lg:text-base text-white/90 mb-4">
            Join LasanMart and offer your marketing services to businesses
          </p>
          <button className="px-6 py-2 lg:px-8 lg:py-3 bg-white text-purple-600 rounded-xl font-semibold text-sm lg:text-base hover:bg-white/95 transition">
            Register as Provider
          </button>
        </Card>
      </div>

      {/* Location permission prompt — centered card */}
      {showPermissionPrompt && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-prompt-title"
            className="w-full max-w-[340px] bg-white rounded-2xl shadow-2xl p-5 animate-in fade-in zoom-in-95 duration-200"
          >
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 id="location-prompt-title" className="text-base font-bold leading-snug">
                  Set your location
                </h2>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Allow access to see nearby services, or enter your city manually.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => void detectAndSaveLocation()}
                disabled={detecting}
                className="w-full py-2.5 bg-primary text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 transition disabled:opacity-70"
              >
                {detecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
                Allow location access
              </button>
              <button
                onClick={dismissPermissionPrompt}
                disabled={detecting}
                className="w-full py-2.5 bg-gray-100 text-foreground rounded-xl text-sm font-semibold hover:bg-gray-200 transition disabled:opacity-70"
              >
                Enter manually
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location selection modal — centered card */}
      {showLocationModal && (
        <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-[340px] max-h-[min(520px,85vh)] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold">Select Location</h2>
              <button onClick={closeLocationModal} className="p-1.5 hover:bg-accent rounded-lg transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-border space-y-2 shrink-0">
              <button
                onClick={() => void detectAndSaveLocation()}
                disabled={detecting}
                className="w-full py-2.5 bg-primary/10 text-primary rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary/15 transition disabled:opacity-70"
              >
                {detecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
                Use my current location
              </button>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="Search or type your city..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 px-3 py-2">
              {showCustomLocation && (
                <button
                  onClick={() => handleLocationSelect(trimmedSearch)}
                  className="w-full px-3 py-3 flex items-center gap-2.5 hover:bg-accent rounded-xl transition mb-1"
                >
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-sm font-medium text-left">
                    Use &quot;{trimmedSearch}&quot;
                    {parseCityState(trimmedSearch).state ? "" : " (custom)"}
                  </span>
                </button>
              )}

              {filteredLocations.length > 0 ? (
                filteredLocations.map((cityLabel) => (
                  <button
                    key={cityLabel}
                    onClick={() => handleLocationSelect(cityLabel)}
                    className={`w-full px-3 py-3 flex items-center justify-between hover:bg-accent rounded-xl transition ${
                      selectedLocation?.label === cityLabel ? "bg-primary/10" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin
                        className={`w-4 h-4 shrink-0 ${
                          selectedLocation?.label === cityLabel ? "text-primary" : "text-muted-foreground"
                        }`}
                      />
                      <span
                        className={`text-sm font-medium truncate ${
                          selectedLocation?.label === cityLabel ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {cityLabel}
                      </span>
                    </div>
                    {selectedLocation?.label === cityLabel && (
                      <div className="w-4 h-4 bg-primary rounded-full flex items-center justify-center shrink-0 ml-2">
                        <div className="w-1.5 h-1.5 bg-white rounded-full" />
                      </div>
                    )}
                  </button>
                ))
              ) : !showCustomLocation ? (
                <div className="text-center py-6 text-muted-foreground">
                  <MapPin className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No locations found</p>
                  <p className="text-xs mt-1">Type your city above to use a custom location</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
