const STATUS_COLORS = {
  open: 'bg-red-100 text-red-800',
  investigating: 'bg-amber-100 text-amber-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-slate-200 text-slate-700',
};

const SEVERITY_COLORS = {
  SEV1: 'bg-red-600 text-white',
  SEV2: 'bg-orange-500 text-white',
  SEV3: 'bg-yellow-400 text-slate-900',
  SEV4: 'bg-slate-300 text-slate-800',
};

const base = 'inline-block rounded px-2 py-0.5 text-xs font-semibold';

export function StatusBadge({ status }) {
  return <span className={`${base} ${STATUS_COLORS[status]}`}>{status}</span>;
}

export function SeverityBadge({ severity }) {
  return <span className={`${base} ${SEVERITY_COLORS[severity]}`}>{severity}</span>;
}
