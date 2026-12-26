export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading products"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={`skel-${idx}`}
          className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]"
        >
          <div className="aspect-square w-full animate-pulse bg-[var(--bg-subtle)]" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--bg-subtle)]" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
            <div className="pt-2 flex justify-between">
              <div className="h-5 w-1/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
              <div className="h-8 w-1/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2" aria-busy="true" aria-label="Loading product details">
      <div className="space-y-4">
        <div className="aspect-square w-full animate-pulse rounded-[var(--radius-xl)] bg-[var(--bg-subtle)]" />
        <div className="flex gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 w-20 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-4 w-28 animate-pulse rounded bg-[var(--bg-subtle)]" />
        <div className="h-8 w-3/4 animate-pulse rounded bg-[var(--bg-subtle)]" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-[var(--bg-subtle)]" />
        <div className="h-14 w-full animate-pulse rounded bg-[var(--bg-subtle)]" />
        <div className="h-24 w-full animate-pulse rounded bg-[var(--bg-subtle)]" />
      </div>
    </div>
  );
}
