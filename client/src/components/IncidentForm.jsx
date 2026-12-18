import { useState } from 'react';

const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

// Checks the form before it is sent. The server checks again; this just gives instant feedback.
function validate(values) {
  const errors = {};
  if (values.title.trim().length < 5) errors.title = 'Title must be at least 5 characters';
  if (values.title.length > 120) errors.title = 'Title must be at most 120 characters';
  if (values.description.length > 2000)
    errors.description = 'Description must be at most 2000 characters';
  if (!values.service) errors.service = 'Choose a service';
  return errors;
}

export default function IncidentForm({ initial, services, users, submitLabel, onSubmit }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => setValues({ ...values, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSending(true);
    try {
      await onSubmit({ ...values, assignee: values.assignee || null });
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input id="title" className="input" value={values.title} onChange={set('title')} />
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>
      <div>
        <label className="label" htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          rows={4}
          className="input"
          value={values.description}
          onChange={set('description')}
        />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="service">
            Service
          </label>
          <select id="service" className="input" value={values.service} onChange={set('service')}>
            <option value="">Choose...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {errors.service && <p className="field-error">{errors.service}</p>}
        </div>
        <div>
          <label className="label" htmlFor="severity">
            Severity
          </label>
          <select
            id="severity"
            className="input"
            value={values.severity}
            onChange={set('severity')}
          >
            {SEVERITIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="assignee">
            Assignee
          </label>
          <select
            id="assignee"
            className="input"
            value={values.assignee}
            onChange={set('assignee')}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button className="btn" disabled={sending}>
        {sending ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}
