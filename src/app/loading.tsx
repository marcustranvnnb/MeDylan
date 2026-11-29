export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="medylan-card h-44 p-6" />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="medylan-card h-56 p-6" />
        <div className="medylan-card h-56 p-6" />
        <div className="medylan-card h-56 p-6" />
      </div>
    </div>
  );
}
