/** Skeleton shown while a page streams in: a title bar and a product grid, in solid brand tones. */
export default function Loading() {
  return (
    <div className="container section-sm" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="skeleton skeleton-title" />
      <div className="grid-products" style={{ marginTop: 32 }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton-card">
            <div className="skeleton skeleton-media" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        ))}
      </div>
    </div>
  );
}
