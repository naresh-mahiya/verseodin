export function SkeletonRows({ count = 8 }: { count?: number }) {
  return (
    <div className="space-y-1 py-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="mx-3 h-8 animate-pulse rounded bg-gray-100" />
      ))}
    </div>
  );
}
