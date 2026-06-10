import { CheckCircle, ChevronRight, Clock, PlayCircle } from "lucide-react";
import Card from "./ui/Card";

export type ProjectStatus = "Completed" | "In Progress" | "Pending";

export interface ProjectListItem {
  id: number | string;
  client: string;
  service: string;
  status: ProjectStatus;
  startDate: string;
}

const getStatusConfig = (status: ProjectStatus) => {
  switch (status) {
    case "Completed":
      return {
        icon: CheckCircle,
        color: "text-green-700",
        bgColor: "bg-green-50 border-green-200",
      };
    case "In Progress":
      return {
        icon: PlayCircle,
        color: "text-blue-700",
        bgColor: "bg-blue-50 border-blue-200",
      };
    case "Pending":
      return {
        icon: Clock,
        color: "text-amber-700",
        bgColor: "bg-amber-50 border-amber-200",
      };
  }
};

const getInitials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

interface ProjectListCardProps {
  project: ProjectListItem;
  onClick?: () => void;
  compact?: boolean;
}

export default function ProjectListCard({ project, onClick, compact = false }: ProjectListCardProps) {
  const { icon: StatusIcon, color, bgColor } = getStatusConfig(project.status);

  return (
    <Card hover onClick={onClick} className={`p-4 ${compact ? "" : "lg:p-5"}`}>
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-to-br from-primary/15 to-purple-100 flex items-center justify-center shrink-0 border border-primary/10">
          <span className="font-bold text-primary text-sm">{getInitials(project.client)}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-sm lg:text-base truncate leading-tight">{project.client}</h3>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] lg:text-xs font-semibold shrink-0 ${bgColor} ${color}`}
            >
              <StatusIcon className="w-3 h-3" />
              {project.status}
            </span>
          </div>

          <p className="text-xs lg:text-sm text-muted-foreground truncate mb-2">{project.service}</p>

          <div className="flex items-center gap-1.5 text-[11px] lg:text-xs text-muted-foreground">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Started {project.startDate}</span>
          </div>
        </div>

        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 self-center" />
      </div>
    </Card>
  );
}
