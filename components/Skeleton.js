export function SkeletonCard({ className = "" }) {
  return (
    <div className={`animate-pulse bg-white/5 rounded-2xl ${className}`} />
  );
}

export function SkeletonTable({ rows = 6, cols = 4 }) {
  return (
    <div className="animate-pulse bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
      <div className="h-12 bg-white/5 border-b border-white/10" />
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-4 px-5 py-3 border-b border-white/5">
          {[...Array(cols)].map((_, j) => (
            <div key={j} className={`h-4 bg-white/5 rounded flex-1 ${j === 0 ? "max-w-[40%]" : ""}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonText({ lines = 3, className = "" }) {
  return (
    <div className={`space-y-2 animate-pulse ${className}`}>
      {[...Array(lines)].map((_, i) => (
        <div key={i} className="h-4 bg-white/5 rounded" style={{ width: i === lines - 1 ? "60%" : "100%" }} />
      ))}
    </div>
  );
}

export default function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse p-4 lg:p-6">
      <div className="h-8 w-48 bg-white/5 rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-white/5 rounded-2xl" />
        ))}
      </div>
      <div className="h-64 bg-white/5 rounded-2xl" />
      <div className="h-48 bg-white/5 rounded-2xl" />
    </div>
  );
}
