import { Briefcase, Users } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { DEV_SKIP_AUTH } from "../../config/devAuth";
import { dashboardPathForRole } from "../../types/user";

export default function DevRoleSwitcher() {
  const { role, switchDevRole } = useAuth();

  if (!DEV_SKIP_AUTH || !switchDevRole) return null;

  const switchTo = (next: "business_owner" | "provider") => {
    switchDevRole(next);
    const target = dashboardPathForRole(next);
    if (!window.location.pathname.startsWith(target)) {
      window.location.assign(target);
    }
  };

  return (
    <div className="fixed bottom-24 lg:bottom-6 left-4 z-[100] flex flex-col gap-2 max-w-[200px]">
      <div className="px-3 py-1.5 rounded-lg bg-amber-500 text-amber-950 text-[10px] font-bold uppercase tracking-wide text-center shadow-lg">
        Dev mode — login off
      </div>
      <div className="flex rounded-xl overflow-hidden shadow-xl border border-border bg-card">
        <button
          type="button"
          onClick={() => switchTo("business_owner")}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition ${
            role === "business_owner"
              ? "bg-primary text-white"
              : "text-foreground hover:bg-accent"
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          Business
        </button>
        <button
          type="button"
          onClick={() => switchTo("provider")}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition ${
            role === "provider"
              ? "bg-primary text-white"
              : "text-foreground hover:bg-accent"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Provider
        </button>
      </div>
    </div>
  );
}
