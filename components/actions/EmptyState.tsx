interface EmptyStateProps {
  tab: "active" | "dismissed";
  isFiltered: boolean;
  onClearFilters: () => void;
}

export function EmptyState({ tab, isFiltered, onClearFilters }: EmptyStateProps) {
  if (tab === "dismissed") {
    return (
      <p className="py-12 text-center text-gray-500">Nothing here yet.</p>
    );
  }

  if (isFiltered) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">No actions match these filters.</p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-3 text-sm text-blue-600 underline"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <p className="py-12 text-center text-gray-500">
      All caught up — no active actions
    </p>
  );
}
