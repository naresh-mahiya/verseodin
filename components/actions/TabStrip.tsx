interface TabStripProps {
  activeCount: number;
  dismissedCount: number;
  selected: "active" | "dismissed";
  onChange: (tab: "active" | "dismissed") => void;
}

export function TabStrip({ activeCount, dismissedCount, selected, onChange }: TabStripProps) {
  return (
    <div className="mt-4 flex gap-1 border-b border-gray-200">
      <button
        type="button"
        onClick={() => onChange("active")}
        className={`px-4 py-2 text-sm font-medium transition-colors ${
          selected === "active"
            ? "border-b-2 border-blue-600 text-blue-600"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Active ({activeCount})
      </button>
      <button
        type="button"
        onClick={() => onChange("dismissed")}
        className={`px-4 py-2 text-sm font-medium transition-colors ${
          selected === "dismissed"
            ? "border-b-2 border-blue-600 text-blue-600"
            : "text-gray-500 hover:text-gray-700"
        }`}
      >
        Dismissed ({dismissedCount})
      </button>
    </div>
  );
}
