export function Loading() {
  return <p className="py-8 text-center text-slate-500">Loading...</p>;
}

export function ErrorMessage({ error, onRetry }) {
  return (
    <div className="card border-red-200 text-center">
      <p className="text-red-700">{error.message}</p>
      {onRetry && (
        <button className="btn-secondary mt-3" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="py-8 text-center text-slate-500">{children}</p>;
}
