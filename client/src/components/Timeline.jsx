import { formatDate } from '../utils/format';

export default function Timeline({ entries }) {
  if (entries.length === 0) return <p className="text-sm text-slate-500">No updates yet.</p>;
  return (
    <ol className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id} className="border-l-2 border-slate-300 pl-3">
          <p className={`text-sm ${entry.type === 'status_change' ? 'text-slate-500 italic' : ''}`}>
            {entry.message}
          </p>
          <p className="text-xs text-slate-500">
            {entry.author ? entry.author.name : 'System'} · {formatDate(entry.createdAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}
