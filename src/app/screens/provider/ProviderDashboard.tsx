import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { TrendingUp, Clock, CheckCircle, AlertCircle, Bell, Search, Menu, X, Home, Briefcase, MessageSquare, Tag, User, LogOut, Users, MapPin } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import ProjectListCard, { type ProjectStatus } from "../../components/ProjectListCard";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import { api } from "../../../lib/apiClient";
import { useNotificationCount } from "../../../hooks/useNotificationCount";

export default function ProviderDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();
  const { unreadCount: notificationCount } = useNotificationCount();
  const [searchQuery, setSearchQuery] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);

  const [newLeads, setNewLeads] = useState<
    Array<{ id: string; client: string; service: string; date: string; time: string; location: string }>
  >([]);

  const [activeProjects, setActiveProjects] = useState<
    Array<{ id: string; client: string; service: string; status: ProjectStatus; startDate: string }>
  >([]);
  const [statsCounts, setStatsCounts] = useState({
    newLeads: 0,
    activeProjects: 0,
    completedProjects: 0,
    leadsGeneratedThisMonth: 0,
    leadsConvertedThisMonth: 0,
  });

  const loadDashboardData = useCallback(async () => {
    try {
      const [{ leads }, { projects }, { stats: monthlyStats }] = await Promise.all([
        api.getLeads(),
        api.getProjects(),
        api.getProviderDashboardStats(),
      ]);

      const newLeadCount = leads.filter((lead) => lead.status === "new").length;
      const inProgressCount = projects.filter((p) => p.status === "in_progress").length;
      const completedCount = projects.filter((p) => p.status === "completed").length;

      setStatsCounts({
        newLeads: newLeadCount,
        activeProjects: inProgressCount,
        completedProjects: completedCount,
        leadsGeneratedThisMonth: monthlyStats.leadsGeneratedThisMonth,
        leadsConvertedThisMonth: monthlyStats.leadsConvertedThisMonth,
      });

      const fresh = leads
        .filter((lead) => lead.status === "new")
        .slice(0, 5)
        .map((lead) => {
          const created = new Date(lead.createdAt);
          return {
            id: lead.id,
            client: lead.companyName || lead.clientName,
            service: lead.serviceName,
            location: lead.location,
            date: created.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
            time: created.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }),
          };
        });
      setNewLeads(fresh);

      const active = projects
        .filter((p) => p.status === "in_progress")
        .slice(0, 3)
        .map((p) => ({
          id: p.id,
          client: p.companyName,
          service: p.serviceName,
          status: "In Progress" as ProjectStatus,
          startDate: new Date(p.startedAt).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
        }));
      setActiveProjects(active);
    } catch {
      setNewLeads([]);
      setActiveProjects([]);
      setStatsCounts({
        newLeads: 0,
        activeProjects: 0,
        completedProjects: 0,
        leadsGeneratedThisMonth: 0,
        leadsConvertedThisMonth: 0,
      });
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const stats = [
    { label: "New Leads", value: String(statsCounts.newLeads), icon: AlertCircle, color: "text-orange-600" },
    { label: "Active", value: String(statsCounts.activeProjects), icon: TrendingUp, color: "text-primary" },
    { label: "Completed", value: String(statsCounts.completedProjects), icon: CheckCircle, color: "text-green-600" },
  ];

  const handleAcceptLead = (leadId: string) => {
    setNewLeads((prevLeads) => prevLeads.filter((lead) => lead.id !== leadId));
    toast.success("Lead accepted! Check the Leads tab for more details.");
  };

  const handleDeclineLead = (leadId: string, clientName: string) => {
    if (window.confirm(`Are you sure you want to decline the lead from ${clientName}?`)) {
      setNewLeads((prevLeads) => prevLeads.filter((lead) => lead.id !== leadId));
      toast.success("Lead declined and removed.");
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

  // Auto-scroll carousel
  const carouselSlides = [
    {
      id: 1,
      title: "Leads Overview",
      gradient: "from-blue-600 to-purple-600",
      icon: Users,
      mainText: String(statsCounts.leadsGeneratedThisMonth),
      subText: "Leads generated this month",
      action: () => navigate("/provider/leads"),
    },
    {
      id: 2,
      title: "Projects Conversion",
      gradient: "from-secondary to-yellow-600",
      icon: Briefcase,
      mainText: String(statsCounts.leadsConvertedThisMonth),
      subText: "Leads converted to projects this month",
      action: () => navigate("/provider/projects"),
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setIsTransitioning(true);
      setCurrentSlide((prev) => prev + 1);
    }, 3000); // Change slide every 3 seconds

    return () => clearInterval(interval);
  }, []);

  // Reset to start when reaching the duplicate without animation
  useEffect(() => {
    if (currentSlide >= carouselSlides.length) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        setCurrentSlide(0);
      }, 700); // Wait for transition to complete
      return () => clearTimeout(timer);
    }
  }, [currentSlide, carouselSlides.length]);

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

      {/* Mobile Header - Hidden on desktop */}
      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-1">Welcome Back! 👋</h1>
              <p className="text-white/80 text-sm">Here's your business overview</p>
            </div>
            <button
              onClick={() => navigate("/provider/notifications")}
              className="relative p-2 hover:bg-white/10 rounded-xl transition"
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
          <div className="relative flex items-center gap-3">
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
                placeholder="Search leads, projects, clients..."
                className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block px-6 py-6">
        <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's your business overview</p>
      </div>

      <div className="px-4 lg:px-6 py-6 space-y-6 lg:max-w-7xl">
        {/* Stats Grid - Responsive */}
        <div className="grid grid-cols-3 lg:grid-cols-3 gap-3 lg:gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="text-center p-4 lg:p-6">
                <Icon className={`w-6 h-6 lg:w-8 lg:h-8 mx-auto mb-2 ${stat.color}`} />
                <p className="text-2xl lg:text-4xl font-bold mb-1">{stat.value}</p>
                <p className="text-xs lg:text-sm text-muted-foreground">{stat.label}</p>
              </Card>
            );
          })}
        </div>

        {/* Auto-scrolling carousel */}
        <div className="relative overflow-hidden">
          <div
            className={`flex ${isTransitioning ? 'transition-transform duration-700 ease-in-out' : ''}`}
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {/* Render slides twice for infinite loop effect */}
            {[...carouselSlides, ...carouselSlides].map((slide, index) => {
              const Icon = slide.icon;
              return (
                <div key={`${slide.id}-${index}`} className="w-full flex-shrink-0 px-1">
                  <Card className={`p-6 bg-gradient-to-r ${slide.gradient} text-white`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Icon className="w-6 h-6" />
                        <h3 className="font-semibold text-lg">{slide.title}</h3>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={slide.action}
                      >
                        View All
                      </Button>
                    </div>
                    <div className="text-center">
                      <p className="text-4xl font-bold mb-2">{slide.mainText}</p>
                      <p className="text-sm text-white/90">{slide.subText}</p>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>

          {/* Carousel indicators */}
          <div className="flex justify-center gap-2 mt-3">
            {carouselSlides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  currentSlide % carouselSlides.length === index
                    ? "bg-primary w-6"
                    : "bg-gray-300"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Desktop Grid Layout - 2 columns */}
        <div className="lg:grid lg:grid-cols-2 lg:gap-6 space-y-6 lg:space-y-0">
          {/* New Leads Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg lg:text-xl font-semibold">New Leads</h2>
              <button
                onClick={() => navigate("/provider/leads")}
                className="text-sm text-primary hover:underline"
              >
                View All
              </button>
            </div>
          <div className="space-y-3">
            {newLeads.length > 0 ? (
              newLeads.map((lead) => (
                <Card key={lead.id} hover className="p-4 lg:p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{lead.client}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{lead.service}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{lead.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lead.date} • {lead.time}</span>
                      </div>
                    </div>
                    <Clock className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAcceptLead(lead.id);
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeclineLead(lead.id, lead.client);
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card className="p-6 text-center">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No new leads at the moment</p>
                <p className="text-sm text-muted-foreground mt-1">Check back later for new opportunities</p>
              </Card>
            )}
            </div>
          </div>

          {/* Active Projects Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg lg:text-xl font-semibold">Active Projects</h2>
              <button
                onClick={() => navigate("/provider/projects")}
                className="text-sm text-primary hover:underline"
              >
                View All
              </button>
            </div>
          <div className="space-y-3">
            {activeProjects.length > 0 ? (
              activeProjects.map((project) => (
                <ProjectListCard
                  key={project.id}
                  project={{ ...project, status: project.status as ProjectStatus }}
                  compact
                  onClick={() => navigate(`/provider/project/${project.id}`)}
                />
              ))
            ) : (
              <Card className="p-6 text-center">
                <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No active projects yet</p>
                <p className="text-sm text-muted-foreground mt-1">Convert a lead to start a project</p>
              </Card>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
