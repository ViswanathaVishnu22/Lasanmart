import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  ChevronDown,
  Search,
  MessageCircle,
  PauseCircle,
  Star,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { api, type ApiBusinessOrder, type ApiOrderStatus } from "../../../lib/apiClient";

type FilterStatus = "all" | ApiOrderStatus;

const statusConfig: Record<
  ApiOrderStatus,
  { label: string; icon: typeof Clock; color: string; bgColor: string }
> = {
  in_enquiry: {
    label: "In Enquiry",
    icon: MessageCircle,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
  on_hold: {
    label: "On Hold",
    icon: PauseCircle,
    color: "text-orange-600",
    bgColor: "bg-orange-50",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    color: "text-yellow-600",
    bgColor: "bg-yellow-50",
  },
  in_progress: {
    label: "In Progress",
    icon: Package,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
};

const filterTabs: Array<{ id: ApiOrderStatus; label: string }> = [
  { id: "in_enquiry", label: "In Enquiry" },
  { id: "on_hold", label: "On Hold" },
  { id: "pending", label: "Pending" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export default function MyOrders() {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState<FilterStatus>("all");
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [orders, setOrders] = useState<ApiBusinessOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { orders: items } = await api.getOrders();
      setOrders(items);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filterOrders = (items: ApiBusinessOrder[]) =>
    items.filter(
      (order) =>
        order.serviceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.orderRef.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  const allFilteredOrders = filterOrders(orders);
  const filteredOrders =
    selectedTab === "all"
      ? allFilteredOrders
      : allFilteredOrders.filter((order) => order.status === selectedTab);

  const totalCount = orders.length;

  const getFilterLabel = () => {
    if (selectedTab === "all") return "Filter";
    return statusConfig[selectedTab].label;
  };

  const emptyStatusLabel = () => {
    if (selectedTab === "all") return "";
    if (selectedTab === "in_enquiry") return "in enquiry";
    if (selectedTab === "on_hold") return "on hold";
    if (selectedTab === "in_progress") return "in progress";
    return selectedTab;
  };

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6" onClick={() => setShowDropdown(false)}>
      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <div className="flex items-center gap-3 mb-6">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-2xl font-bold">My Orders</h1>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders..."
              className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
        </div>
      </div>

      <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
        <div className="max-w-7xl flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">My Orders</h1>
            <p className="text-muted-foreground">Track enquiries and project orders</p>
          </div>
          <div className="relative w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders..."
              className="w-full pl-12 pr-4 py-2.5 bg-gray-100 text-foreground rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-8 py-4 lg:py-6 lg:max-w-7xl lg:mx-auto">
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setSelectedTab("all")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl transition ${
              selectedTab === "all"
                ? "bg-primary text-white"
                : "bg-card border border-border text-muted-foreground"
            }`}
          >
            <span className="text-sm font-medium">All</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                selectedTab === "all" ? "bg-white/20" : "bg-accent"
              }`}
            >
              {totalCount}
            </span>
          </button>

          <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-card border border-border text-foreground"
            >
              <span className="text-sm font-medium">{getFilterLabel()}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showDropdown ? "rotate-180" : ""}`} />
            </button>

            {showDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-lg border border-border z-50 overflow-hidden max-h-72 overflow-y-auto">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedTab(tab.id);
                      setShowDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-accent transition"
                  >
                    <span className="text-sm">{tab.label}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-accent">
                      {orders.filter((o) => o.status === tab.id).length}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {loading ? (
            <p className="lg:col-span-2 text-center text-muted-foreground py-12">Loading orders...</p>
          ) : filteredOrders.length === 0 ? (
            <div className="lg:col-span-2 text-center py-12">
              {searchQuery ? (
                <>
                  <Search className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No orders found</p>
                  <p className="text-sm text-muted-foreground mt-1">Try a different search term</p>
                </>
              ) : (
                <>
                  <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Orders Found</h3>
                  <p className="text-muted-foreground">
                    {selectedTab === "all"
                      ? "Add services to cart and send an enquiry to see them here"
                      : `No ${emptyStatusLabel()} orders`}
                  </p>
                </>
              )}
            </div>
          ) : (
            filteredOrders.map((order) => {
              const config = statusConfig[order.status];
              const StatusIcon = config.icon;
              return (
                <Card key={order.id} hover className="p-4 lg:p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm lg:text-base mb-1">{order.serviceName}</h3>
                      <p className="text-sm text-muted-foreground">{order.provider}</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${config.bgColor}`}>
                      <StatusIcon className={`w-4 h-4 ${config.color}`} />
                      <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Order ID</span>
                      <span className="font-medium">{order.orderRef}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Package</span>
                      <span className="font-medium">{order.packageName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Order Date</span>
                      <span className="font-medium">
                        {new Date(order.date).toLocaleDateString("en-US", {
                          month: "numeric",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  {order.canReview && order.projectId && (
                    <Button
                      className="w-full mt-4"
                      onClick={() => navigate(`/business/review/${order.projectId}`)}
                    >
                      <Star className="w-4 h-4 mr-2" />
                      Write a Review
                    </Button>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
