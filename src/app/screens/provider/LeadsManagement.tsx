import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { Clock, MapPin, Search, Menu, X, Home, Briefcase, AlertCircle, MessageSquare, Tag, User, LogOut, ChevronDown } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import { api } from "../../../lib/apiClient";
import { formatTimeAgo } from "../../../utils/formatTimeAgo";

type LeadStatus = "new" | "hold";

interface LeadRow {
  id: string;
  client: string;
  company: string;
  service: string;
  location: string;
  time: string;
  status: LeadStatus;
}

const mapApiStatus = (status: string): LeadStatus => {
  if (status === "hold") return "hold";
  return "new";
};

export default function LeadsManagement() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();
  const [searchQuery, setSearchQuery] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "hold">("all");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const [allLeads, setAllLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const { leads } = await api.getLeads();
      setAllLeads(
        leads.map((lead) => ({
          id: lead.id,
          client: lead.clientName,
          company: lead.companyName || lead.clientName,
          service: lead.serviceName,
          location: lead.location,
          time: formatTimeAgo(new Date(lead.createdAt)),
          status: mapApiStatus(lead.status),
        })),
      );
    } catch {
      setAllLeads([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  // Filter leads based on search query and status
  const filteredLeads = allLeads.filter((lead) => {
    const matchesSearch =
      lead.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter = selectedFilter === "all" || lead.status === "hold";

    return matchesSearch && matchesFilter;
  });

  const filterOptions = [
    { id: "hold", label: "Hold", count: allLeads.filter((l) => l.status === "hold").length },
  ];

  const totalCount = allLeads.length;

  const getFilterLabel = () => {
    if (selectedFilter === "all") return "Filter";
    return "Hold";
  };

  const handleHold = async (leadId: string, clientName: string) => {
    try {
      await api.updateLeadStatus(leadId, "hold");
      setAllLeads((prevLeads) =>
        prevLeads.map((lead) => (lead.id === leadId ? { ...lead, status: "hold" as LeadStatus } : lead)),
      );
      toast.success(`Lead from ${clientName} has been put on hold.`);
    } catch {
      toast.error("Could not update lead.");
    }
  };

  const handleConvert = async (leadId: string, companyName: string) => {
    try {
      const { projectId } = await api.convertLead(leadId);
      setAllLeads((prevLeads) => prevLeads.filter((lead) => lead.id !== leadId));
      toast.success(`${companyName} converted to project!`);
      navigate(`/provider/project/${projectId}`);
    } catch {
      toast.error("Could not convert lead.");
    }
  };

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

  return (
    <div className="min-h-screen bg-background pb-20" onClick={() => {
      setShowFilterDropdown(false);
    }}>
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

      {/* Mobile Header - Hidden on desktop */}
      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white shadow-md pb-4">
        <div className="px-4 pt-6 pb-4 safe-top">
          <h1 className="text-2xl font-bold mb-4">New Leads</h1>

          {/* Search Bar */}
          <div className="relative flex items-center gap-3 mb-4">
            <button
              onClick={() => setShowMenu(true)}
              className="p-2 hover:bg-white/10 rounded-xl transition shrink-0"
            >
              <Menu className="w-6 h-6 text-white" />
            </button>
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search leads by client, service, or location..."
                className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-3">
            <button
              onClick={() => setSelectedFilter("all")}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl transition ${
                selectedFilter === "all"
                  ? "bg-white text-primary"
                  : "bg-white/20 text-white"
              }`}
            >
              <span className="text-sm font-medium">All</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                selectedFilter === "all" ? "bg-primary/20 text-primary" : "bg-white/20"
              }`}>
                {totalCount}
              </span>
            </button>

            <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl transition ${
                  selectedFilter !== "all"
                    ? "bg-white text-primary"
                    : "bg-white/20 text-white"
                }`}
              >
                <span className="text-sm font-medium">{getFilterLabel()}</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showFilterDropdown ? "rotate-180" : ""}`} />
              </button>

              {showFilterDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-lg border border-border z-50 overflow-hidden">
                  {filterOptions.map((option, index) => (
                    <button
                      key={option.id}
                      onClick={() => {
                        setSelectedFilter(option.id as "hold");
                        setShowFilterDropdown(false);
                      }}
                      className={`w-full flex items-center justify-between px-5 py-4 hover:bg-accent transition text-foreground ${
                        index !== filterOptions.length - 1 ? 'border-b border-border' : ''
                      }`}
                    >
                      <span className="text-sm font-medium">{option.label}</span>
                      <span className="px-2.5 py-1 rounded-full text-xs bg-accent font-medium">
                        {option.count}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Header and Filters */}
      <div className="hidden lg:block px-6 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">Leads Management</h1>
          <p className="text-muted-foreground">{filteredLeads.length} opportunities waiting for you</p>
        </div>

        {/* Desktop Filter Tabs */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setSelectedFilter("all")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition ${
              selectedFilter === "all"
                ? "bg-primary text-white shadow-md"
                : "bg-accent text-foreground hover:bg-accent/80"
            }`}
          >
            <span className="text-sm font-medium">All</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              selectedFilter === "all" ? "bg-white/20 text-white" : "bg-primary/20 text-primary"
            }`}>
              {totalCount}
            </span>
          </button>

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={`flex items-center justify-between gap-2 px-6 py-2.5 rounded-xl transition min-w-[150px] ${
                selectedFilter !== "all"
                  ? "bg-primary text-white shadow-md"
                  : "bg-accent text-foreground hover:bg-accent/80"
              }`}
            >
              <span className="text-sm font-medium">{getFilterLabel()}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showFilterDropdown ? "rotate-180" : ""}`} />
            </button>

            {showFilterDropdown && (
              <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-lg border border-border z-50 overflow-hidden min-w-[200px]">
                {filterOptions.map((option, index) => (
                  <button
                    key={option.id}
                    onClick={() => {
                      setSelectedFilter(option.id as "hold");
                      setShowFilterDropdown(false);
                    }}
                    className={`w-full flex items-center justify-between px-5 py-4 hover:bg-accent transition text-foreground ${
                      index !== filterOptions.length - 1 ? 'border-b border-border' : ''
                    }`}
                  >
                    <span className="text-sm font-medium">{option.label}</span>
                    <span className="px-2.5 py-1 rounded-full text-xs bg-accent font-medium">
                      {option.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-6 lg:max-w-7xl">
        {filteredLeads.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">No leads found</p>
            <p className="text-sm text-muted-foreground mt-1">Try a different search term</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredLeads.map((lead) => (
          <Card key={lead.id} className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-lg">{lead.company}</h3>
                  {lead.status === "hold" && (
                    <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full font-medium">
                      On Hold
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-2">{lead.service}</p>
              </div>
              <span className="text-xs text-muted-foreground">{lead.time}</span>
            </div>

            <div className="flex items-center gap-2 text-sm mb-4">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">{lead.location}</span>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() => handleHold(lead.id, lead.client)}
                disabled={lead.status === "hold"}
              >
                Hold
              </Button>
              <Button
                size="sm"
                className="flex-1"
                onClick={() => void handleConvert(lead.id, lead.company)}
              >
                Convert
              </Button>
            </div>
          </Card>
          ))}
          </div>
        )}
      </div>
    </div>
  );
}
