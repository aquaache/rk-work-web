export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
      <div className="h-9 w-72 rounded-xl bg-slate-200" />
      <div className="h-4 w-96 rounded bg-panel" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-4 space-y-3">
            <div className="aspect-square w-full rounded-xl bg-panel" />
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-1/2 rounded bg-panel" />
          </div>
        ))}
      </div>
    </div>
  );
}
