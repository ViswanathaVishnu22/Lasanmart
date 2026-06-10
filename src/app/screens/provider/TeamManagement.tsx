import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft, Plus, Edit2, Trash2, Users, Eye, EyeOff, Search, Loader2 } from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { toast } from "sonner";
import {
  createTeamMember,
  deleteTeamMember,
  listTeamMembers,
  updateTeamMember,
} from "../../../services/teamService";
import type { TeamMember } from "../../../types/team";
import { DEFAULT_STAFF_PERMISSIONS, type StaffPermissions } from "../../../types/staffPermissions";
import { isValidPhone } from "../../../utils/phone";

const PERMISSION_LABELS: { key: keyof StaffPermissions; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "leads", label: "Leads" },
  { key: "projects", label: "Projects" },
  { key: "chat", label: "Chat" },
  { key: "adsOffers", label: "Ads & Offers" },
  { key: "services", label: "Services" },
  { key: "myTeam", label: "My Team" },
  { key: "ourClients", label: "Our Clients" },
  { key: "settings", label: "Settings" },
];

/** Home is always allowed (landing tab). My Account is always available to every login. */
const normalizePermissionsForSave = (permissions: StaffPermissions): StaffPermissions => ({
  ...permissions,
  home: true,
  account: true,
});

const emptyForm = () => ({
  name: "",
  phone: "",
  email: "",
  password: "",
  role: "",
  permissions: { ...DEFAULT_STAFF_PERMISSIONS },
});

export default function TeamManagement() {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(emptyForm());

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      const members = await listTeamMembers();
      setTeamMembers(members);
    } catch (error) {
      console.error(error);
      toast.error("Could not load team members");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const handleAddMember = () => {
    setEditingMember(null);
    setFormData(emptyForm());
    setShowModal(true);
  };

  const handleEditMember = (member: TeamMember) => {
    setEditingMember(member);
    setFormData({
      name: member.fullName,
      phone: member.phone,
      email: member.email,
      password: "",
      role: member.roleTitle,
      permissions: { ...member.permissions },
    });
    setShowModal(true);
  };

  const handleDeleteMember = async (id: string) => {
    if (!confirm("Delete this team login? They will no longer be able to sign in.")) return;
    try {
      await deleteTeamMember(id);
      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
      toast.success("Team member removed");
    } catch {
      toast.error("Could not delete team member");
    }
  };

  const handleToggleActive = async (member: TeamMember) => {
    try {
      const updated = await updateTeamMember(member.id, { isActive: !member.isActive });
      setTeamMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m)));
      toast.success(updated.isActive ? "Login activated" : "Login deactivated");
    } catch {
      toast.error("Could not update status");
    }
  };

  const handleSaveMember = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.role.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    if (!editingMember && (!formData.password.trim() || !isValidPhone(formData.phone))) {
      toast.error("Valid mobile number and password are required");
      return;
    }

    setSaving(true);
    try {
      if (editingMember) {
        const updated = await updateTeamMember(editingMember.id, {
          fullName: formData.name.trim(),
          email: formData.email.trim(),
          roleTitle: formData.role.trim(),
          permissions: normalizePermissionsForSave(formData.permissions),
          ...(formData.password.trim() ? { password: formData.password.trim() } : {}),
        });
        setTeamMembers((prev) => prev.map((m) => (m.id === editingMember.id ? updated : m)));
        toast.success("Team member updated");
      } else {
        const created = await createTeamMember({
          fullName: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          password: formData.password.trim(),
          roleTitle: formData.role.trim(),
          permissions: normalizePermissionsForSave(formData.permissions),
        });
        setTeamMembers((prev) => [created, ...prev]);
        toast.success("Login created. Share the one-time password with your team member.");
      }
      setShowModal(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Could not save team member";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = (key: keyof StaffPermissions) => {
    if (key === "home") return;
    setFormData({
      ...formData,
      permissions: { ...formData.permissions, [key]: !formData.permissions[key] },
    });
  };

  const filteredMembers = teamMembers.filter((member) => {
    const q = searchQuery.toLowerCase();
    return (
      member.fullName.toLowerCase().includes(q) ||
      member.email.toLowerCase().includes(q) ||
      member.phone.includes(q) ||
      member.roleTitle.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white shadow-md">
        <div className="px-4 pt-6 pb-6 safe-top">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold">My Team</h1>
          </div>
          <p className="text-white/80 text-sm mb-4">Create admin logins and control access permissions</p>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, phone, email, or role..."
              className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
            />
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4">
        <Button fullWidth onClick={handleAddMember}>
          <Plus className="w-5 h-5 mr-2" />
          Create New Login
        </Button>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <Card className="p-8 text-center">
            <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">{searchQuery ? "No matches found" : "No team members yet"}</p>
          </Card>
        ) : (
          filteredMembers.map((member) => (
            <Card key={member.id} className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-semibold">{member.fullName}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        member.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {member.isActive ? "Active" : "Inactive"}
                    </span>
                    {member.mustChangePassword && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                        Pending password change
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{member.phone}</p>
                  <p className="text-sm text-muted-foreground">{member.email}</p>
                  <p className="text-xs text-muted-foreground">{member.roleTitle}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEditMember(member)} className="p-2 hover:bg-accent rounded-lg">
                    <Edit2 className="w-4 h-4 text-primary" />
                  </button>
                  <button onClick={() => handleDeleteMember(member.id)} className="p-2 hover:bg-accent rounded-lg">
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              </div>
              <div className="pt-3 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Access Permissions</p>
                <div className="flex flex-wrap gap-2">
                  {PERMISSION_LABELS.map(({ key, label }) => (
                    <span
                      key={key}
                      className={`px-2 py-1 rounded-lg text-xs ${
                        member.permissions[key] ? "bg-primary/10 text-primary" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-border mt-3">
                <button
                  onClick={() => handleToggleActive(member)}
                  className={`w-full py-2 px-4 rounded-xl text-sm font-medium transition ${
                    member.isActive ? "bg-gray-100 hover:bg-gray-200" : "bg-green-100 hover:bg-green-200 text-green-700"
                  }`}
                >
                  {member.isActive ? "Deactivate" : "Activate"} Login
                </button>
              </div>
            </Card>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-border p-6 rounded-t-3xl">
              <h2 className="text-xl font-bold">{editingMember ? "Edit Team Member" : "Create New Login"}</h2>
            </div>
            <div className="p-6 pb-24 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Mobile Number *</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="Enter mobile number"
                  disabled={Boolean(editingMember)}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Enter email"
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  {editingMember ? "New Password (optional)" : "One-time Password *"}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={editingMember ? "Leave blank to keep current" : "Enter password"}
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Role/Position *</label>
                <input
                  type="text"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  placeholder="e.g., Manager, Executive, Assistant"
                  className="w-full px-4 py-3 bg-input-background border border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Access Permissions</label>
                <p className="text-xs text-muted-foreground mb-3">
                  Pick any combination — e.g. Home + Leads, or Home + Projects. Allowed tabs show after login;
                  denied tabs stay hidden. Home and My Account are always available. Edit permissions anytime.
                </p>
                <div className="space-y-2">
                  {PERMISSION_LABELS.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePermission(key)}
                      disabled={key === "home"}
                      className="w-full flex items-center justify-between px-4 py-3 bg-input-background border border-border rounded-2xl hover:bg-accent transition disabled:opacity-80"
                    >
                      <span className="font-medium">
                        {label}
                        {key === "home" ? " (always on)" : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        {key === "home" || formData.permissions[key] ? (
                          <>
                            <Eye className="w-4 h-4 text-green-600" />
                            <span className="text-xs font-semibold text-green-600">Allowed</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-4 h-4 text-gray-400" />
                            <span className="text-xs font-semibold text-gray-400">Denied</span>
                          </>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="outline" fullWidth onClick={() => setShowModal(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button fullWidth onClick={handleSaveMember} disabled={saving}>
                  {saving ? "Saving..." : editingMember ? "Update" : "Create"} Login
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
