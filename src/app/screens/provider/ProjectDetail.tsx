import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Calendar, User, Phone, Clock, CheckCircle, PlayCircle } from "lucide-react";
import { isValidPhone } from "../../../utils/phone";
import { toast } from "sonner";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { api, type ApiProject } from "../../../lib/apiClient";

type ProjectStatus = "Completed" | "In Progress" | "Pending";

const mapApiStatus = (status: string): ProjectStatus => {
  if (status === "in_progress") return "In Progress";
  if (status === "completed") return "Completed";
  return "Pending";
};

const statusToApi = (status: ProjectStatus): string => {
  if (status === "In Progress") return "in_progress";
  if (status === "Completed") return "completed";
  return "pending";
};

const formatDisplayDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default function ProjectDetail() {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [loading, setLoading] = useState(true);
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>("In Progress");
  const [allottedName, setAllottedName] = useState("");
  const [allottedContact, setAllottedContact] = useState("");
  const [description, setDescription] = useState("");
  const [savedDescription, setSavedDescription] = useState("");
  const [businessOwnerId, setBusinessOwnerId] = useState("");
  const [project, setProject] = useState<{
    client: string;
    service: string;
    startDate: string;
    bookedDate: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!projectId) return;

    const load = async () => {
      setLoading(true);
      try {
        const { project: data } = await api.getProject(projectId);
        applyProject(data);
      } catch {
        toast.error("Could not load project");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [projectId]);

  const applyProject = (data: ApiProject) => {
    setBusinessOwnerId(data.businessOwnerId);
    setProjectStatus(mapApiStatus(data.status));
    setAllottedName(data.allottedName);
    setAllottedContact(data.allottedPhone);
    setDescription(data.description);
    setSavedDescription(data.description);
    setProject({
      client: data.companyName,
      service: data.serviceName,
      startDate: formatDisplayDate(data.startedAt),
      bookedDate: formatDisplayDate(data.bookedAt),
    });
  };

  const descriptionDirty = description.trim() !== savedDescription.trim();

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "Completed":
        return { icon: CheckCircle, color: "text-green-600", bgColor: "bg-green-50" };
      case "In Progress":
        return { icon: PlayCircle, color: "text-blue-600", bgColor: "bg-blue-50" };
      case "Pending":
        return { icon: Clock, color: "text-yellow-600", bgColor: "bg-yellow-50" };
      default:
        return { icon: Clock, color: "text-gray-600", bgColor: "bg-gray-50" };
    }
  };

  const { icon: StatusIcon, color, bgColor } = getStatusConfig(projectStatus);

  const handleSaveDescription = async () => {
    if (!projectId) return;
    const next = description.trim();
    setSubmitting(true);
    try {
      const { project: updated } = await api.saveProjectDescription(projectId, next);
      setDescription(updated.description);
      setSavedDescription(updated.description);
      toast.success("Project description saved");
    } catch {
      toast.error("Could not save description");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!projectId) return;
    if (!allottedName.trim()) {
      toast.error("Please enter a name for Allotted To");
      return;
    }
    if (allottedContact.trim() && !isValidPhone(allottedContact)) {
      toast.error("Please enter a valid 10-digit contact number");
      return;
    }

    setSubmitting(true);
    try {
      const { project: updated } = await api.updateProject(projectId, {
        status: statusToApi(projectStatus),
        allottedName: allottedName.trim(),
        allottedPhone: allottedContact.trim(),
      });
      applyProject(updated);
      toast.success("Project updated successfully");
    } catch {
      toast.error("Could not update project");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading project...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-8">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Project Details</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        <Card className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h2 className="text-xl font-bold mb-2">{project.client}</h2>
              <p className="text-muted-foreground">{project.service}</p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${bgColor}`}>
              <StatusIcon className={`w-5 h-5 ${color}`} />
              <span className={`text-sm font-semibold ${color}`}>{projectStatus}</span>
            </div>
          </div>

          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-5 h-5 text-muted-foreground" />
              <div>
                <span className="text-muted-foreground">Booked Date:</span>
                <span className="ml-2 font-semibold">{project.bookedDate}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <div>
                <span className="text-muted-foreground">Started Date:</span>
                <span className="ml-2 font-semibold">{project.startDate}</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Project Description</h3>
              {descriptionDirty && (
                <span className="text-xs text-amber-600 font-medium">Unsaved changes</span>
              )}
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Enter project description..."
              className="w-full px-4 py-3 text-sm text-foreground bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed resize-y min-h-[120px]"
            />
            <Button
              fullWidth
              className="mt-3"
              onClick={() => void handleSaveDescription()}
              disabled={!descriptionDirty || submitting}
            >
              Save Description
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold mb-4">Update Project Details</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Project Status</label>
              <select
                value={projectStatus}
                onChange={(e) => setProjectStatus(e.target.value as ProjectStatus)}
                className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Allotted To</label>
              <div className="space-y-3">
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    value={allottedName}
                    onChange={(e) => setAllottedName(e.target.value)}
                    placeholder="Enter name"
                    className="w-full pl-12 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="tel"
                    value={allottedContact}
                    onChange={(e) => setAllottedContact(e.target.value)}
                    placeholder="Enter contact number"
                    className="w-full pl-12 pr-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
            </div>

            <Button fullWidth onClick={() => void handleUpdate()} disabled={submitting}>
              Update Project
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <button
              onClick={() => navigate(`/provider/chat/${businessOwnerId}`)}
              className="w-full px-4 py-3 bg-accent hover:bg-accent/80 rounded-xl text-left transition"
            >
              <span className="font-medium">Message Client</span>
            </button>
            <button
              onClick={() => navigate("/provider")}
              className="w-full px-4 py-3 bg-accent hover:bg-accent/80 rounded-xl text-left transition"
            >
              <span className="font-medium">Back to Dashboard</span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
