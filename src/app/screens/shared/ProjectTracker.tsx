import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { ShoppingCart, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { useAuth } from "../../../hooks/useAuth";
import {
  enquireSelectedCartItems,
  fetchCartItems,
  removeCartItemById,
} from "../../../services/bundleCartService";
import type { CartItem } from "../../../services/cartStorage";

const PLATFORM_PROVIDER = "LaSan Mart";

const getCartDisplayFields = (item: CartItem) => {
  if (item.bundleId != null) {
    return {
      title: item.categoryName,
      subtitle: PLATFORM_PROVIDER,
      planName: item.packageName,
    };
  }

  const separatorIndex = item.packageName.lastIndexOf(" - ");
  if (separatorIndex > 0) {
    return {
      title: item.packageName.slice(0, separatorIndex),
      subtitle: PLATFORM_PROVIDER,
      planName: item.packageName.slice(separatorIndex + 3),
    };
  }

  return {
    title: item.categoryName,
    subtitle: PLATFORM_PROVIDER,
    planName: item.packageName,
  };
};

export default function ProjectTracker() {
  const navigate = useNavigate();
  const { currentUser, firebaseUser } = useAuth();
  const uid = currentUser?.uid ?? firebaseUser?.uid ?? "";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadCart = useCallback(async () => {
    if (!uid) {
      setCartItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const items = await fetchCartItems(uid);
    setCartItems(items);
    setSelectedItems(items.map((item) => item.id));
    setLoading(false);
  }, [uid]);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const filterCartItems = (items: CartItem[]) =>
    items.filter(
      (item) =>
        item.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.providerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.packageName.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  const filteredCartItems = filterCartItems(cartItems);

  const handleRemoveItem = async (id: string) => {
    if (!uid) return;
    const items = await removeCartItemById(uid, id);
    setCartItems(items);
    setSelectedItems((prev) => prev.filter((itemId) => itemId !== id));
    toast.success("Item removed from cart");
  };

  const toggleItemSelection = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === filteredCartItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredCartItems.map((item) => item.id));
    }
  };

  const handleProceedToEnquire = async () => {
    const selected = cartItems.filter((item) => selectedItems.includes(item.id));
    if (selected.length === 0) return;

    setSubmitting(true);
    try {
      const { sent, failed } = await enquireSelectedCartItems(uid, selected);
      await loadCart();

      if (sent > 0 && failed === 0) {
        toast.success(`Enquiry sent for ${sent} item${sent === 1 ? "" : "s"}`);
      } else if (sent > 0) {
        toast.success(`Enquiry sent for ${sent} item${sent === 1 ? "" : "s"}. ${failed} could not be sent.`);
      } else {
        toast.error("Could not send enquiry. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <h1 className="text-2xl font-bold mb-6">My Cart</h1>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search cart items..."
              className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold mb-1">
              {filteredCartItems.length} {filteredCartItems.length === 1 ? "Item" : "Items"} in Cart
            </h2>
            <p className="text-sm text-muted-foreground">Review your items before enquiring</p>
          </div>
          {filteredCartItems.length > 0 && (
            <button onClick={toggleSelectAll} className="text-sm text-primary font-medium hover:underline">
              {selectedItems.length === filteredCartItems.length ? "Deselect All" : "Select All"}
            </button>
          )}
        </div>

        <div className="space-y-4">
          {loading ? (
            <p className="text-center text-muted-foreground py-12">Loading cart...</p>
          ) : filteredCartItems.length === 0 ? (
            <div className="text-center py-12">
              {searchQuery ? (
                <>
                  <Search className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No items found</p>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Your cart is empty</h3>
                  <p className="text-muted-foreground mb-4">Add services to get started</p>
                  <Button onClick={() => navigate("/business/marketplace")}>Browse Services</Button>
                </>
              )}
            </div>
          ) : (
            filteredCartItems.map((item) => {
              const { title, subtitle, planName } = getCartDisplayFields(item);
              return (
                <Card key={item.id} className="p-4 border border-border/80 shadow-sm">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item.id)}
                      onChange={() => toggleItemSelection(item.id)}
                      className="w-5 h-5 mt-0.5 shrink-0 rounded border-2 border-gray-300 text-primary focus:ring-2 focus:ring-primary cursor-pointer accent-primary"
                    />
                    <div className="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 gap-y-2.5">
                      <h3 className="col-start-1 row-start-1 font-semibold text-base text-foreground leading-snug">
                        {title}
                      </h3>
                      <button
                        onClick={() => void handleRemoveItem(item.id)}
                        className="col-start-2 row-start-1 p-1 hover:bg-red-50 rounded-lg transition shrink-0 self-start justify-self-end"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-5 h-5 text-red-600" />
                      </button>

                      <p className="col-start-1 row-start-2 col-span-1 text-sm text-muted-foreground leading-snug">
                        {subtitle}
                      </p>

                      <span className="col-start-1 row-start-3 text-sm text-muted-foreground leading-snug">
                        Package
                      </span>
                      <span className="col-start-2 row-start-3 text-sm font-medium text-foreground leading-snug text-right whitespace-nowrap">
                        {planName}
                      </span>

                      <span className="col-start-1 row-start-4 text-sm text-muted-foreground leading-snug">
                        Added on
                      </span>
                      <span className="col-start-2 row-start-4 text-sm font-medium text-foreground leading-snug text-right whitespace-nowrap">
                        {item.dateAdded}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {filteredCartItems.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 bg-card border-t border-border p-4 z-30">
          <Button
            onClick={() => void handleProceedToEnquire()}
            className="w-full"
            disabled={selectedItems.length === 0 || submitting}
          >
            Proceed to Enquire {selectedItems.length > 0 && `(${selectedItems.length})`}
          </Button>
        </div>
      )}
    </div>
  );
}
