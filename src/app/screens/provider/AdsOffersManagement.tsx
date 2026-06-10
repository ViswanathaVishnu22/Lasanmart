import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Plus, Edit2, Trash2, Upload, Menu, X, Home, Briefcase, AlertCircle, MessageSquare, Tag, User, LogOut, Eye, Loader2 } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import { api, type ApiAd, type ApiOffer } from "../../../lib/apiClient";
import { openExternalUrl, parseHttpUrl } from "../../../lib/urlUtils";

type Offer = ApiOffer;
type Ad = ApiAd;

const formatUploadedDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function AdsOffersManagement() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();
  const [activeTab, setActiveTab] = useState<"offers" | "ads">("offers");
  const [showMenu, setShowMenu] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showAdModal, setShowAdModal] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);

  // Form states for offers
  const [offerTitle, setOfferTitle] = useState("");
  const [offerSubtitle, setOfferSubtitle] = useState("");
  const [offerButtonText, setOfferButtonText] = useState("");
  const [offerColor, setOfferColor] = useState("from-blue-600 to-blue-800");

  // Form states for ads
  const [adFileName, setAdFileName] = useState("");
  const [adRedirectUrl, setAdRedirectUrl] = useState("");
  const [adImageUrl, setAdImageUrl] = useState("");

  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [savingOffer, setSavingOffer] = useState(false);

  const [ads, setAds] = useState<Ad[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [savingAd, setSavingAd] = useState(false);

  const colorOptions = [
    { name: "Blue", value: "from-blue-600 to-blue-800" },
    { name: "Purple", value: "from-purple-600 to-purple-800" },
    { name: "Pink", value: "from-pink-600 to-pink-800" },
    { name: "Green", value: "from-green-600 to-green-800" },
    { name: "Orange", value: "from-orange-600 to-orange-800" },
    { name: "Red", value: "from-red-600 to-red-800" },
    { name: "Indigo", value: "from-indigo-600 to-indigo-800" },
    { name: "Teal", value: "from-teal-600 to-teal-800" },
  ];

  const loadOffers = async () => {
    try {
      setLoadingOffers(true);
      const { offers: data } = await api.getOffers();
      setOffers(data);
    } catch {
      toast.error("Could not load offers.");
    } finally {
      setLoadingOffers(false);
    }
  };

  const loadAds = async () => {
    try {
      setLoadingAds(true);
      const { ads: data } = await api.getAds();
      setAds(data);
    } catch {
      toast.error("Could not load ads.");
    } finally {
      setLoadingAds(false);
    }
  };

  useEffect(() => {
    void loadOffers();
    void loadAds();
  }, []);

  const handlePreviewRedirectUrl = () => {
    if (!openExternalUrl(adRedirectUrl)) {
      toast.error("Enter a valid http:// or https:// URL to preview.");
    }
  };

  const canPreviewRedirectUrl = Boolean(parseHttpUrl(adRedirectUrl));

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

  const handleAddOffer = () => {
    setEditingOffer(null);
    setOfferTitle("");
    setOfferSubtitle("");
    setOfferButtonText("");
    setOfferColor("from-blue-600 to-blue-800");
    setShowOfferModal(true);
  };

  const handleEditOffer = (offer: Offer) => {
    setEditingOffer(offer);
    setOfferTitle(offer.heading);
    setOfferSubtitle(offer.description);
    setOfferButtonText(offer.buttonText);
    setOfferColor(offer.backgroundColor);
    setShowOfferModal(true);
  };

  const handleSaveOffer = async () => {
    if (!offerTitle || !offerSubtitle || !offerButtonText) return;

    const payload = {
      heading: offerTitle.trim(),
      description: offerSubtitle.trim(),
      buttonText: offerButtonText.trim(),
      backgroundColor: offerColor,
    };

    try {
      setSavingOffer(true);
      if (editingOffer) {
        const { offer } = await api.updateOffer(editingOffer.id, payload);
        setOffers((prev) => prev.map((o) => (o.id === offer.id ? offer : o)));
        toast.success("Offer updated.");
      } else {
        const { offer } = await api.createOffer(payload);
        setOffers((prev) => [...prev, offer]);
        toast.success("Offer published.");
      }
      setShowOfferModal(false);
    } catch {
      toast.error(editingOffer ? "Could not update offer." : "Could not publish offer.");
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (id: number) => {
    if (!confirm("Are you sure you want to delete this offer?")) return;

    try {
      await api.deleteOffer(id);
      setOffers((prev) => prev.filter((o) => o.id !== id));
      toast.success("Offer deleted.");
    } catch {
      toast.error("Could not delete offer.");
    }
  };

  const handleToggleOfferStatus = async (id: number) => {
    try {
      const { offer } = await api.toggleOfferStatus(id);
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? offer : o)));
      toast.success(offer.isActive ? "Offer is now active." : "Offer is now inactive.");
    } catch {
      toast.error("Could not update offer status.");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setAdFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAdImageUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAddAd = () => {
    setEditingAd(null);
    setAdFileName("");
    setAdRedirectUrl("");
    setAdImageUrl("");
    setShowAdModal(true);
  };

  const handleEditAd = (ad: Ad) => {
    setEditingAd(ad);
    setAdFileName(ad.fileName);
    setAdRedirectUrl(ad.redirectUrl);
    setAdImageUrl(ad.imageUrl);
    setShowAdModal(true);
  };

  const handleSaveAd = async () => {
    if (!adFileName || !adRedirectUrl || !adImageUrl) return;
    if (!parseHttpUrl(adRedirectUrl)) {
      toast.error("Enter a valid http:// or https:// redirect URL.");
      return;
    }

    const payload = {
      fileName: adFileName.trim(),
      imageUrl: adImageUrl,
      redirectUrl: adRedirectUrl.trim(),
    };

    try {
      setSavingAd(true);
      if (editingAd) {
        const { ad } = await api.updateAd(editingAd.id, payload);
        setAds((prev) => prev.map((a) => (a.id === ad.id ? ad : a)));
        toast.success("Ad updated.");
      } else {
        const { ad } = await api.createAd(payload);
        setAds((prev) => [...prev, ad]);
        toast.success("Ad uploaded.");
      }
      setShowAdModal(false);
    } catch {
      toast.error(editingAd ? "Could not update ad." : "Could not upload ad.");
    } finally {
      setSavingAd(false);
    }
  };

  const handleDeleteAd = async (id: number) => {
    if (!confirm("Are you sure you want to delete this ad?")) return;

    try {
      await api.deleteAd(id);
      setAds((prev) => prev.filter((a) => a.id !== id));
      toast.success("Ad deleted.");
    } catch {
      toast.error("Could not delete ad.");
    }
  };

  const handleToggleAdStatus = async (id: number) => {
    try {
      const { ad } = await api.toggleAdStatus(id);
      setAds((prev) => prev.map((a) => (a.id === ad.id ? ad : a)));
      toast.success(ad.isActive ? "Ad is now active." : "Ad is now inactive.");
    } catch {
      toast.error("Could not update ad status.");
    }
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
          <h1 className="text-xl font-bold">Ads & Offers Management</h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white px-4 py-3 border-b border-border">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("offers")}
            className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
              activeTab === "offers"
                ? "bg-primary text-white"
                : "bg-gray-100 text-muted-foreground"
            }`}
          >
            Offers
          </button>
          <button
            onClick={() => setActiveTab("ads")}
            className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
              activeTab === "ads"
                ? "bg-primary text-white"
                : "bg-gray-100 text-muted-foreground"
            }`}
          >
            Ads
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6">
        {activeTab === "offers" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your Offers ({offers.length})</h2>
              <Button onClick={handleAddOffer} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Offer
              </Button>
            </div>

            {loadingOffers ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
            <div className="space-y-4">
              {offers.map((offer) => (
                <Card key={offer.id} className="p-4">
                  {/* Preview */}
                  <div className={`mb-4 h-32 bg-gradient-to-r ${offer.backgroundColor} text-white p-4 flex flex-col justify-center rounded-2xl`}>
                    <h3 className="text-lg font-bold mb-1">{offer.heading}</h3>
                    <p className="text-sm text-white/90 mb-2">{offer.description}</p>
                    <button className="self-start px-4 py-1.5 bg-white text-blue-600 rounded-full font-semibold text-xs">
                      {offer.buttonText}
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleOfferStatus(offer.id)}
                      className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
                        offer.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-muted-foreground"
                      }`}
                    >
                      {offer.isActive ? "Active" : "Inactive"}
                    </button>
                    <button
                      onClick={() => handleEditOffer(offer)}
                      className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteOffer(offer.id)}
                      className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}

              {offers.length === 0 && (
                <div className="text-center py-12">
                  <Tag className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No offers yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Create your first offer to attract customers</p>
                  <Button onClick={handleAddOffer}>Create Offer</Button>
                </div>
              )}
            </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your Ads ({ads.length})</h2>
              <Button onClick={handleAddAd} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Ad
              </Button>
            </div>

            {loadingAds ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
            <div className="space-y-4">
              {ads.map((ad) => (
                <Card key={ad.id} className="p-4">
                  <div className="mb-3">
                    <img
                      src={ad.imageUrl}
                      alt={ad.fileName}
                      className="w-full h-48 object-cover rounded-xl"
                    />
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold">{ad.fileName}</h3>
                      <p className="text-xs text-muted-foreground">
                        Uploaded: {formatUploadedDate(ad.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="mb-3 p-3 bg-gray-50 rounded-xl">
                    <p className="text-xs text-muted-foreground mb-1">Redirect URL:</p>
                    <p className="text-sm font-medium break-all">{ad.redirectUrl}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!openExternalUrl(ad.redirectUrl)) {
                        toast.error("This ad has an invalid redirect URL.");
                      }
                    }}
                    className="w-full mb-2 py-2 px-4 bg-blue-50 text-blue-600 rounded-xl font-semibold hover:bg-blue-100 transition flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Preview Link
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleAdStatus(ad.id)}
                      className={`flex-1 py-2 px-4 rounded-xl font-semibold transition ${
                        ad.isActive
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-muted-foreground"
                      }`}
                    >
                      {ad.isActive ? "Active" : "Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditAd(ad)}
                      className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAd(ad.id)}
                      className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}

              {ads.length === 0 && (
                <div className="text-center py-12">
                  <Upload className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No ads yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Upload your first ad presentation</p>
                  <Button onClick={handleAddAd}>Upload Ad</Button>
                </div>
              )}
            </div>
            )}
          </div>
        )}
      </div>

      {/* Offer Modal */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-bold">{editingOffer ? "Edit Offer" : "Create New Offer"}</h2>
              <button
                onClick={() => setShowOfferModal(false)}
                className="p-2 hover:bg-accent rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 pb-24">
              <div>
                <label className="block text-sm font-semibold mb-2">Heading</label>
                <input
                  type="text"
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="e.g., Social Media Marketing"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Description</label>
                <textarea
                  value={offerSubtitle}
                  onChange={(e) => setOfferSubtitle(e.target.value)}
                  placeholder="e.g., Professional social media management starting ₹8,999/month"
                  rows={3}
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Button Text</label>
                <input
                  type="text"
                  value={offerButtonText}
                  onChange={(e) => setOfferButtonText(e.target.value)}
                  placeholder="e.g., Explore"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Background Color</label>
                <div className="grid grid-cols-2 gap-2">
                  {colorOptions.map((color) => (
                    <button
                      key={color.value}
                      onClick={() => setOfferColor(color.value)}
                      className={`p-3 rounded-xl border-2 transition ${
                        offerColor === color.value
                          ? "border-primary"
                          : "border-gray-200"
                      }`}
                    >
                      <div className={`h-8 bg-gradient-to-r ${color.value} rounded-lg mb-2`}></div>
                      <p className="text-xs font-medium text-center">{color.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Preview</label>
                <div className={`h-32 bg-gradient-to-r ${offerColor} text-white p-4 flex flex-col justify-center rounded-2xl`}>
                  <h3 className="text-lg font-bold mb-1">{offerTitle || "Heading"}</h3>
                  <p className="text-sm text-white/90 mb-2">{offerSubtitle || "Description"}</p>
                  <button className="self-start px-4 py-1.5 bg-white text-blue-600 rounded-full font-semibold text-xs">
                    {offerButtonText || "Button"}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleSaveOffer()}
                  className="flex-1"
                  disabled={!offerTitle || !offerSubtitle || !offerButtonText || savingOffer}
                >
                  {savingOffer ? "Saving..." : editingOffer ? "Update" : "Publish"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ad Modal */}
      {showAdModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-white">
              <h2 className="text-lg font-bold">{editingAd ? "Edit Ad" : "Upload New Ad"}</h2>
              <button
                onClick={() => setShowAdModal(false)}
                className="p-2 hover:bg-accent rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 pb-24">
              <div>
                <label className="block text-sm font-semibold mb-2">Upload Ad Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="ad-file-upload"
                />
                <label
                  htmlFor="ad-file-upload"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl flex items-center justify-center gap-2 cursor-pointer hover:bg-gray-200 transition border-2 border-dashed border-gray-300"
                >
                  <Upload className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {adFileName || "Click to upload image"}
                  </span>
                </label>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload a poster or ad image (JPG, PNG, etc., max 5 MB)
                </p>
              </div>

              {adImageUrl && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Preview</label>
                  <div className="relative rounded-xl overflow-hidden border-2 border-gray-200">
                    <img
                      src={adImageUrl}
                      alt="Ad preview"
                      className="w-full h-48 object-cover"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-2">Redirect URL</label>
                <input
                  type="url"
                  value={adRedirectUrl}
                  onChange={(e) => setAdRedirectUrl(e.target.value)}
                  placeholder="https://example.com/campaign"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Users will be redirected here when they click the ad
                </p>
                <button
                  type="button"
                  onClick={handlePreviewRedirectUrl}
                  disabled={!canPreviewRedirectUrl}
                  className="mt-3 w-full py-2 px-4 bg-blue-50 text-blue-600 rounded-xl font-semibold hover:bg-blue-100 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Eye className="w-4 h-4" />
                  Preview URL
                </button>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => setShowAdModal(false)}
                  className="flex-1 bg-gray-200 text-gray-800 hover:bg-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleSaveAd()}
                  className="flex-1"
                  disabled={!adFileName || !adRedirectUrl || !adImageUrl || savingAd || !canPreviewRedirectUrl}
                >
                  {savingAd ? "Saving..." : editingAd ? "Update" : "Upload"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
