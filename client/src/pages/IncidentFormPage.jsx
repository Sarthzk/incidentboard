import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import IncidentForm from '../components/IncidentForm';
import { Loading, ErrorMessage } from '../components/States';

// Used for both /incidents/new and /incidents/:id/edit. An id in the URL means "edit".
export default function IncidentFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const services = useFetch('/services');
  const users = useFetch('/users');
  const existing = useFetch(id ? `/incidents/${id}` : null);

  const error = services.error || users.error || existing.error;
  if (error) return <ErrorMessage error={error} />;
  if (services.loading || users.loading || existing.loading) return <Loading />;

  const incident = existing.data?.data;
  const initial = {
    title: incident?.title || '',
    description: incident?.description || '',
    service: incident?.service?.id || '',
    severity: incident?.severity || 'SEV3',
    assignee: incident?.assignee?.id || '',
  };

  async function save(values) {
    try {
      const res = id
        ? await api.patch(`/incidents/${id}`, values)
        : await api.post('/incidents', values);
      navigate(`/incidents/${res.data.id}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{id ? 'Edit incident' : 'New incident'}</h1>
      <IncidentForm
        initial={initial}
        services={services.data.data}
        users={users.data.data}
        submitLabel={id ? 'Save changes' : 'Create incident'}
        onSubmit={save}
      />
    </div>
  );
}
