import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import { Loading, ErrorMessage, Empty } from '../components/States';

const EMPTY_FORM = { name: '', description: '', tier: 'standard', owner: '' };

export default function Services() {
  const { user } = useAuth();
  const showToast = useToast();
  const services = useFetch('/services');
  const users = useFetch('/users');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const isAdmin = user.role === 'admin';

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function save(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) return showToast('Name must be at least 2 characters');
    if (!form.owner) return showToast('Choose an owner');
    try {
      const body = { ...form, name: form.name.trim() };
      if (editingId) await api.patch(`/services/${editingId}`, body);
      else await api.post('/services', body);
      setForm(EMPTY_FORM);
      setEditingId(null);
      services.reload();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function remove(service) {
    if (!window.confirm(`Delete ${service.name}?`)) return;
    try {
      await api.delete(`/services/${service.id}`);
      services.reload();
    } catch (err) {
      showToast(err.message); // e.g. "Service has 2 open incident(s)"
    }
  }

  function startEdit(service) {
    setEditingId(service.id);
    setForm({
      name: service.name,
      description: service.description,
      tier: service.tier,
      owner: service.owner?.id || '',
    });
  }

  if (services.loading || users.loading) return <Loading />;
  if (services.error || users.error)
    return <ErrorMessage error={services.error || users.error} onRetry={services.reload} />;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Services</h1>
      {isAdmin && (
        <form onSubmit={save} className="card grid gap-3 sm:grid-cols-5">
          <input
            className="input"
            aria-label="Name"
            placeholder="Name"
            value={form.name}
            onChange={set('name')}
          />
          <input
            className="input"
            aria-label="Description"
            placeholder="Description"
            value={form.description}
            onChange={set('description')}
          />
          <select className="input" aria-label="Tier" value={form.tier} onChange={set('tier')}>
            <option>critical</option>
            <option>high</option>
            <option>standard</option>
          </select>
          <select className="input" aria-label="Owner" value={form.owner} onChange={set('owner')}>
            <option value="">Owner...</option>
            {users.data.data.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <button className="btn">{editingId ? 'Save' : 'Add service'}</button>
        </form>
      )}
      {services.data.data.length === 0 ? (
        <Empty>No services yet.{isAdmin ? ' Add one above.' : ''}</Empty>
      ) : (
        <table className="card w-full text-left text-sm">
          <thead>
            <tr className="text-slate-500">
              <th className="p-2">Name</th>
              <th className="p-2">Tier</th>
              <th className="p-2">Owner</th>
              <th className="p-2">Description</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {services.data.data.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-2 font-medium">{s.name}</td>
                <td className="p-2">{s.tier}</td>
                <td className="p-2">{s.owner?.name}</td>
                <td className="p-2">{s.description}</td>
                <td className="p-2 text-right">
                  {isAdmin && (
                    <span className="flex justify-end gap-2">
                      <button className="btn-secondary" onClick={() => startEdit(s)}>
                        Edit
                      </button>
                      <button className="btn-danger" onClick={() => remove(s)}>
                        Delete
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
