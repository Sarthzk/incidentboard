import { useState } from 'react';

const STATUSES = ['open', 'investigating', 'resolved', 'closed'];
const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

function Select({ label, value, options, onChange }) {
  return (
    <label className="text-sm">
      <span className="label">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const simple = (list) => list.map((v) => ({ value: v, label: v }));

// `filters` is an object like { status: 'open' }; onChange(key, value) updates one filter.
export default function FilterBar({ filters, services, users, onChange }) {
  const [search, setSearch] = useState(filters.q || '');

  function submitSearch(e) {
    e.preventDefault();
    onChange('q', search.trim());
  }

  return (
    <div className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <form onSubmit={submitSearch}>
        <label className="label" htmlFor="search">
          Search title
        </label>
        <input
          id="search"
          className="input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Press Enter"
        />
      </form>
      <Select
        label="Status"
        value={filters.status || ''}
        options={simple(STATUSES)}
        onChange={(v) => onChange('status', v)}
      />
      <Select
        label="Severity"
        value={filters.severity || ''}
        options={simple(SEVERITIES)}
        onChange={(v) => onChange('severity', v)}
      />
      <Select
        label="Service"
        value={filters.service || ''}
        options={services.map((s) => ({ value: s.id, label: s.name }))}
        onChange={(v) => onChange('service', v)}
      />
      <Select
        label="Assignee"
        value={filters.assignee || ''}
        options={users.map((u) => ({ value: u.id, label: u.name }))}
        onChange={(v) => onChange('assignee', v)}
      />
    </div>
  );
}
