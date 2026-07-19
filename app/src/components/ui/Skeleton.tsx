export function SkeletonCard({ className = "" }: { className?: string }) {
  return <div className={`rounded-2xl bg-purple-100 animate-pulse ${className}`} />;
}

export function SkeletonGrid({ count = 8, cols = 4 }: { count?: number; cols?: number }) {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-${cols} gap-4`}>
      {[...Array(count)].map((_, i) => (
        <SkeletonCard key={i} className="aspect-square" />
      ))}
    </div>
  );
}
