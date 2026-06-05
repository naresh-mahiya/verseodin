interface TopPagesProps {
  pageTotals: Map<string, number>;
}

export function TopPages({ pageTotals }: TopPagesProps) {
  const topPages = [...pageTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const maxCount = topPages[0]?.[1] ?? 1;

  return (
    <div className="flex-1 rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-900">Top Pages</h2>
      </div>
      <div>
        {topPages.map(([path, count]) => (
          <div
            key={path}
            className="relative flex items-center gap-2 overflow-hidden border-b border-gray-50 px-3 py-2 last:border-0"
          >
            <div
              className="absolute inset-y-0 left-0 bg-blue-50"
              style={{ width: `${(count / maxCount) * 100}%` }}
            />
            <span className="relative flex-1 truncate font-mono text-sm text-gray-700">
              {path}
            </span>
            <span className="relative shrink-0 tabular-nums text-sm text-gray-600">
              {count.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
