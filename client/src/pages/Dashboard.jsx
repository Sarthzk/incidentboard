import { useFetch } from '../hooks/useFetch';
import { Loading, ErrorMessage, Empty } from '../components/States';
import { SeverityBadge } from '../components/Badges';
import { formatDuration } from '../utils/format';

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch('/stats/summary');
  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const stats = data.data;
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Dashboard</h1>

      <section>
        <h2 className="mb-2 font-semibold">Open incidents by severity</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(stats.openBySeverity).map(([severity, count]) => (
            <div key={severity} className="card text-center">
              <SeverityBadge severity={severity} />
              <p className="mt-2 text-3xl font-bold">{count}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="font-semibold">Mean time to resolve (MTTR)</h2>
        <p className="mt-1 text-3xl font-bold">{formatDuration(stats.mttrMs)}</p>
        <p className="text-sm text-slate-500">
          Across {stats.resolvedCount} resolved or closed incidents
        </p>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Incidents per service</h2>
        {stats.perService.length === 0 ? (
          <Empty>No incidents yet.</Empty>
        ) : (
          <table className="card w-full text-left text-sm">
            <thead>
              <tr className="text-slate-500">
                <th className="p-2">Service</th>
                <th className="p-2">Open</th>
                <th className="p-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {stats.perService.map((row) => (
                <tr key={row.serviceId} className="border-t border-slate-100">
                  <td className="p-2">{row.name || '(deleted service)'}</td>
                  <td className="p-2">{row.open}</td>
                  <td className="p-2">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
