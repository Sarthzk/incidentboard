// Shows one button per status the SERVER says is allowed next. The transition rules
// live only on the server, so this component never needs to know them.
export default function StatusControl({ allowedNextStatuses, disabled, onChange }) {
  if (allowedNextStatuses.length === 0) {
    return <p className="text-sm text-slate-500">This incident is closed. No further changes.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {allowedNextStatuses.map((status) => (
        <button
          key={status}
          className="btn-secondary"
          disabled={disabled}
          onClick={() => onChange(status)}
        >
          Move to {status}
        </button>
      ))}
    </div>
  );
}
