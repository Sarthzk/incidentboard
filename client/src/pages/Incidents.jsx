import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import FilterBar from '../components/FilterBar';
import Pagination from '../components/Pagination';
import { StatusBadge, SeverityBadge } from '../components/Badges';
import { Loading, ErrorMessage, Empty } from '../components/States';
import { formatDate } from '../utils/format';

export default function Incidents() {
  // Filters live in the URL (?status=open&page=2), so links can be shared and Back works.
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(params);
  const page = Number(filters.page) || 1;

  const incidents = useFetch(`/incidents?${params.toString()}`);
  const services = useFetch('/services');
  const users = useFetch('/users');

  function changeFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page'); // a new filter starts again from page 1
    setParams(next);
  }

  function changePage(newPage) {
    const next = new URLSearchParams(params);
    next.set('page', newPage);
    setParams(next);
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Incidents</h1>
        <Link to="/incidents/new" className="btn">
          New incident
        </Link>
      </div>
      <FilterBar
        filters={filters}
        services={services.data?.data || []}
        users={users.data?.data || []}
        onChange={changeFilter}
      />
      {incidents.loading && <Loading />}
      {incidents.error && <ErrorMessage error={incidents.error} onRetry={incidents.reload} />}
      {incidents.data && incidents.data.data.length === 0 && (
        <Empty>No incidents match these filters.</Empty>
      )}
      {incidents.data && incidents.data.data.length > 0 && (
        <>
          <table className="card w-full text-left text-sm">
            <thead>
              <tr className="text-slate-500">
                <th className="p-2">Title</th>
                <th className="p-2">Service</th>
                <th className="p-2">Severity</th>
                <th className="p-2">Status</th>
                <th className="p-2">Assignee</th>
                <th className="p-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {incidents.data.data.map((i) => (
                <tr key={i.id} className="border-t border-slate-100">
                  <td className="p-2">
                    <Link className="text-indigo-700 hover:underline" to={`/incidents/${i.id}`}>
                      {i.title}
                    </Link>
                  </td>
                  <td className="p-2">{i.service?.name || '(deleted service)'}</td>
                  <td className="p-2">
                    <SeverityBadge severity={i.severity} />
                  </td>
                  <td className="p-2">
                    <StatusBadge status={i.status} />
                  </td>
                  <td className="p-2">{i.assignee?.name || 'Unassigned'}</td>
                  <td className="p-2">{formatDate(i.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            limit={incidents.data.limit}
            total={incidents.data.total}
            onPage={changePage}
          />
        </>
      )}
    </div>
  );
}
