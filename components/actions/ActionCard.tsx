import { MessageCircle, Mail, FileText } from "lucide-react";
import type { Action, ActionType, Severity } from "@/lib/types";

function relativeDate(isoString: string): string {
  const now = new Date();
  const date = new Date(isoString);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  if (diffHours < 24) return "today";
  if (diffHours < 48) return "yesterday";
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

const TYPE_ICONS: Record<ActionType, React.ReactNode> = {
  reddit: <MessageCircle className="h-3.5 w-3.5" />,
  outreach: <Mail className="h-3.5 w-3.5" />,
  content: <FileText className="h-3.5 w-3.5" />,
};

const TYPE_COLORS: Record<ActionType, string> = {
  reddit: "bg-orange-100 text-orange-700",
  outreach: "bg-blue-100 text-blue-700",
  content: "bg-green-100 text-green-700",
};

const SEVERITY_COLORS: Record<Severity, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-gray-100 text-gray-600",
};

interface ActionCardProps {
  action: Action;
  onAccept: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function ActionCard({ action, onAccept, onDismiss }: ActionCardProps) {
  const isActive = action.status === "active";

  return (
    <div className="flex min-h-[220px] flex-col rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      {/* Top row: type chip + severity badge */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${TYPE_COLORS[action.type]}`}
        >
          {TYPE_ICONS[action.type]}
          {action.type}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${SEVERITY_COLORS[action.severity]}`}
        >
          {action.severity}
        </span>
      </div>

      {/* Title */}
      <p className="mt-3 line-clamp-3 text-sm font-semibold leading-snug text-gray-900">
        {action.title}
      </p>

      {/* Description */}
      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-gray-500">
        {action.description}
      </p>

      {/* Bottom row */}
      <div className="mt-auto flex items-center justify-between pt-4">
        <span className="text-xs text-gray-400">{relativeDate(action.created_at)}</span>

        {isActive ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onAccept(action.id)}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => onDismiss(action.id)}
              className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 focus:ring-offset-1"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              action.status === "accepted"
                ? "bg-green-100 text-green-700"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            {action.status === "accepted" ? "✓ Accepted" : "✕ Dismissed"}
          </span>
        )}
      </div>
    </div>
  );
}
