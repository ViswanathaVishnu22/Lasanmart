import { useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { Briefcase, Users } from "lucide-react";
import { toast } from "sonner";
import Card from "../components/ui/Card";
import { useAuth } from "../../hooks/useAuth";
import { dashboardPathForRole, type UserRole } from "../../types/user";

interface RoleOption {
  title: string;
  description: string;
  icon: typeof Briefcase;
  role: UserRole;
  color: string;
}

const ROLE_OPTIONS: ReadonlyArray<RoleOption> = [
  {
    title: "Business Owner",
    description: "Find and book marketing services for your business",
    icon: Briefcase,
    role: "business_owner",
    color: "bg-primary",
  },
  {
    title: "Service Provider",
    description: "Offer your marketing services and grow your client base",
    icon: Users,
    role: "provider",
    color: "bg-secondary",
  },
];

export default function RoleSelection() {
  const navigate = useNavigate();
  const { completeRoleSelection } = useAuth();
  const [submittingRole, setSubmittingRole] = useState<UserRole | null>(null);

  const handleSelectRole = async (role: UserRole) => {
    if (submittingRole) return;
    setSubmittingRole(role);
    try {
      const user = await completeRoleSelection(role);
      toast.success("Welcome to LaSan Mart!");
      navigate(dashboardPathForRole(user.role), { replace: true });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save role. Please try again.";
      toast.error(message);
      setSubmittingRole(null);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-purple-100/50 p-4 safe-y">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 mx-auto bg-primary rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <span className="text-3xl font-bold text-white">LM</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">Choose Your Role</h1>
          <p className="text-muted-foreground">How would you like to use LaSan Mart?</p>
        </motion.div>

        <div className="space-y-4">
          {ROLE_OPTIONS.map((option, index) => {
            const Icon = option.icon;
            const isSubmitting = submittingRole === option.role;
            const isDisabled = submittingRole !== null;
            return (
              <motion.div
                key={option.role}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card
                  hover={!isDisabled}
                  onClick={() => !isDisabled && handleSelectRole(option.role)}
                  className={`p-6 ${isDisabled && !isSubmitting ? "opacity-60" : ""}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`${option.color} w-14 h-14 rounded-2xl flex items-center justify-center shrink-0`}>
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{option.title}</h3>
                      <p className="text-sm text-muted-foreground">{option.description}</p>
                      {isSubmitting && (
                        <p className="text-xs text-primary mt-2">Setting up your account...</p>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 text-center"
        >
          <p className="text-sm text-muted-foreground">
            All Marketing Services in One Place
          </p>
        </motion.div>
      </div>
    </div>
  );
}
