import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { Search, ChevronDown, AlertCircle, Menu, X, Home, Briefcase, MessageSquare, Tag, User, LogOut } from "lucide-react";
import ProjectListCard, { type ProjectStatus } from "../../components/ProjectListCard";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import { api, type ApiProject } from "../../../lib/apiClient";

const mapProjectStatus = (status: string): ProjectStatus => {
  if (status === "in_progress") return "In Progress";
  if (status === "completed") return "Completed";
  return "Pending";
};

const formatDisplayDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default function ProviderProjects() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<"all" | ProjectStatus>("all");
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [allProjects, setAllProjects] = useState<
    Array<{ id: string; client: string; service: string; status: ProjectStatus; startDate: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const { projects } = await api.getProjects();
      setAllProjects(
        projects.map((p: ApiProject) => ({
          id: p.id,
          client: p.companyName,
          service: p.serviceName,
          status: mapProjectStatus(p.status),
          startDate: formatDisplayDate(p.startedAt),
        })),
      );
    } catch {
      setAllProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  const statusTabs = [
    { id: "Pending", label: "Pending", count: allProjects.filter((p) => p.status === "Pending").length },
    { id: "In Progress", label: "In Progress", count: allProjects.filter((p) => p.status === "In Progress").length },
    { id: "Completed", label: "Completed", count: allProjects.filter((p) => p.status === "Completed").length },
  ];

  const totalCount = allProjects.length;

  const getFilteredProjects = () => {
    let filtered = allProjects;

    if (searchQuery) {
      filtered = filtered.filter(
        (project) =>
          project.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
          project.service.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    if (selectedTab !== "all") {
      filtered = filtered.filter((project) => project.status === selectedTab);
    }

    return filtered;
  };

  const filteredProjects = getFilteredProjects();

  const getFilterLabel = () => {
    if (selectedTab === "all") return "Filter";
    return selectedTab;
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
      setShowStatusDropdown(false);
    }}>
      {showMenu && (
        <div
          className="fixed inset-0 bg-black/50 z-50"
          onClick={() => setShowMenu(false)}
        />
      )}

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

      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white shadow-md pb-4">
        <div className="px-4 pt-6 pb-4 safe-top">
          <h1 className="text-2xl font-bold mb-4">My Projects</h1>

          <div className="relative flex items-center gap-3 mb-4">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(true);
              }}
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
                placeholder="Search projects or clients..."
                className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>
          </div>

          <div className="flex gap-3">
          <button
            onClick={() => setSelectedTab("all")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-2xl transition ${
              selectedTab === "all"
                ? "bg-white text-primary"
                : "bg-white/20 text-white"
            }`}
          >
            <span className="text-sm font-medium">All</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              selectedTab === "all" ? "bg-primary/20 text-primary" : "bg-white/20"
            }`}>
              {totalCount}
            </span>
          </button>

          <div className="relative flex-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowStatusDropdown(!showStatusDropdown)}
              className={`w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl transition ${
                selectedTab !== "all"
                  ? "bg-white text-primary"
                  : "bg-white/20 text-white"
              }`}
            >
              <span className="text-sm font-medium">{getFilterLabel()}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showStatusDropdown ? "rotate-180" : ""}`} />
            </button>

            {showStatusDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-lg border border-border z-50 overflow-hidden">
                {statusTabs.map((tab, index) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedTab(tab.id as ProjectStatus);
                      setShowStatusDropdown(false);
                    }}
                    className={`w-full flex items-center justify-between px-5 py-4 hover:bg-accent transition text-foreground ${
                      index !== statusTabs.length - 1 ? 'border-b border-border' : ''
                    }`}
                  >
                    <span className="text-sm font-medium">{tab.label}</span>
                    <span className="px-2.5 py-1 rounded-full text-xs bg-accent font-medium">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>

      <div className="hidden lg:block px-6 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Projects</h1>
          <p className="text-muted-foreground">{filteredProjects.length} projects found</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setSelectedTab("all")}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition ${
              selectedTab === "all"
                ? "bg-primary text-white shadow-md"
                : "bg-accent text-foreground hover:bg-accent/80"
            }`}
          >
            <span className="text-sm font-medium">All</span>
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              selectedTab === "all" ? "bg-white/20 text-white" : "bg-primary/20 text-primary"
            }`}>
              {totalCount}
            </span>
          </button>

          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setShowStatusDropdown(!showStatusDropdown)}
              className={`flex items-center justify-between gap-2 px-6 py-2.5 rounded-xl transition min-w-[150px] ${
                selectedTab !== "all"
                  ? "bg-primary text-white shadow-md"
                  : "bg-accent text-foreground hover:bg-accent/80"
              }`}
            >
              <span className="text-sm font-medium">{getFilterLabel()}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showStatusDropdown ? "rotate-180" : ""}`} />
            </button>

            {showStatusDropdown && (
              <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-lg border border-border z-50 overflow-hidden min-w-[200px]">
                {statusTabs.map((tab, index) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setSelectedTab(tab.id as ProjectStatus);
                      setShowStatusDropdown(false);
                    }}
                    className={`w-full flex items-center justify-between px-5 py-4 hover:bg-accent transition text-foreground ${
                      index !== statusTabs.length - 1 ? 'border-b border-border' : ''
                    }`}
                  >
                    <span className="text-sm font-medium">{tab.label}</span>
                    <span className="px-2.5 py-1 rounded-full text-xs bg-accent font-medium">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-6 py-4 lg:max-w-7xl lg:mx-auto">
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4">
          {loading ? (
            <p className="text-center text-muted-foreground py-12 lg:col-span-2">Loading projects...</p>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-12 lg:col-span-2">
              {searchQuery ? (
                <>
                  <Search className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">No projects found</p>
                  <p className="text-sm text-muted-foreground mt-1">Try a different search term</p>
                </>
              ) : (
                <>
                  <AlertCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Projects Found</h3>
                  <p className="text-muted-foreground">
                    {selectedTab === "all"
                      ? "Convert a lead to create your first project"
                      : `No ${selectedTab.toLowerCase()} projects`}
                  </p>
                </>
              )}
            </div>
          ) : (
            filteredProjects.map((project) => (
              <ProjectListCard
                key={project.id}
                project={project}
                onClick={() => navigate(`/provider/project/${project.id}`)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
