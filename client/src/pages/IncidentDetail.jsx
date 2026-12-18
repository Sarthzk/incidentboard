import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import { StatusBadge, SeverityBadge } from '../components/Badges';
import StatusControl from '../components/StatusControl';
import Timeline from '../components/Timeline';
import { Loading, ErrorMessage } from '../components/States';
import { formatDate } from '../utils/format';

export default function IncidentDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();
  const { data, loading, error, reload } = useFetch(`/incidents/${id}`);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;
  const incident = data.data;
  // Mirrors the server rule so we don't show buttons that would be refused. The server still enforces it.
  const canModify = user.role === 'admin' || !incident.assignee || incident.assignee.id === user.id;

  // Runs an API call, then reloads the incident. Errors become a toast.
  async function act(call, successMessage) {
    setBusy(true);
    try {
      await call();
      if (successMessage) showToast(successMessage, 'success');
      reload();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function addNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    await act(() => api.post(`/incidents/${id}/updates`, { message: note }));
    setNote('');
  }

  async function remove() {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await api.delete(`/incidents/${id}`);
      navigate('/incidents');
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <h1 className="text-xl font-bold">{incident.title}</h1>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm">
          {incident.description || 'No description.'}
        </p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>Service: {incident.service?.name || '(deleted service)'}</div>
          <div>Assignee: {incident.assignee?.name || 'Unassigned'}</div>
          <div>Reported by: {incident.reportedBy?.name}</div>
          <div>Created: {formatDate(incident.createdAt)}</div>
          {incident.resolvedAt && <div>Resolved: {formatDate(incident.resolvedAt)}</div>}
        </dl>
        <div className="mt-4 flex gap-2">
          {canModify && (
            <Link to={`/incidents/${id}/edit`} className="btn-secondary">
              Edit
            </Link>
          )}
          {user.role === 'admin' && (
            <button className="btn-danger" onClick={remove}>
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="mb-2 font-semibold">Change status</h2>
        {canModify ? (
          <StatusControl
            allowedNextStatuses={incident.allowedNextStatuses}
            disabled={busy}
            onChange={(status) =>
              act(() => api.patch(`/incidents/${id}/status`, { status }), `Moved to ${status}`)
            }
          />
        ) : (
          <p className="text-sm text-slate-500">
            Only the assignee or an admin can change the status.
          </p>
        )}
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Timeline</h2>
        <Timeline entries={incident.timeline} />
        <form onSubmit={addNote} className="mt-4 flex gap-2">
          <input
            className="input"
            aria-label="Add a note"
            placeholder="Add a note..."
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
          />
          <button className="btn" disabled={busy}>
            Add
          </button>
        </form>
      </div>
    </div>
  );
}
