import type { Severity, ActionType } from "@/lib/types";

interface FilterRowProps {
  severity: Severity | "all";
  type: ActionType | "all";
  availableTypes: ActionType[];
  onSeverityChange: (v: Severity | "all") => void;
  onTypeChange: (v: ActionType | "all") => void;
}

export function FilterRow({
  severity,
  type,
  availableTypes,
  onSeverityChange,
  onTypeChange,
}: FilterRowProps) {
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-600">Severity</label>
        <select
          value={severity}
          onChange={(e) => onSeverityChange(e.target.value as Severity | "all")}
          className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-600">Action type</label>
        <select
          value={type}
          onChange={(e) => onTypeChange(e.target.value as ActionType | "all")}
          className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All</option>
          {availableTypes.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
