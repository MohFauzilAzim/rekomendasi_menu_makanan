export default function Loading() {
  return (
    <div className="page" aria-busy="true" aria-label="Memuat halaman">
      <div className="container">
        <div className="page-heading">
          <div className="skeleton skeleton-title" />
        </div>
        <div className="box">
          <div className="skeleton skeleton-line" style={{ width: '42%' }} />
          <div className="skeleton skeleton-line" style={{ width: '88%' }} />
          <div className="skeleton skeleton-line" style={{ width: '72%' }} />
        </div>
        <div className="box">
          <div className="skeleton skeleton-line" style={{ width: '35%' }} />
          <div className="skeleton skeleton-line" style={{ width: '95%' }} />
          <div className="skeleton skeleton-line" style={{ width: '80%' }} />
        </div>
      </div>
    </div>
  );
}
