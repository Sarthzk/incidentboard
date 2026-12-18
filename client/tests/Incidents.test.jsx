import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Incidents from '../src/pages/Incidents.jsx';
import { api } from '../src/api/client.js';

vi.mock('../src/api/client.js', () => ({ api: { get: vi.fn() } }));

const incident = {
  id: '1',
  title: 'Database is slow',
  severity: 'SEV1',
  status: 'open',
  service: { name: 'Payments API' },
  assignee: null,
  createdAt: '2026-01-01T10:00:00Z',
};

// Answers each URL the page asks for with fake server data.
function fakeServer(url) {
  if (url.startsWith('/incidents')) {
    return Promise.resolve({ data: [incident], page: 1, limit: 20, total: 1 });
  }
  return Promise.resolve({ data: [] }); // /services and /users
}

describe('Incidents page', () => {
  beforeEach(() => {
    api.get.mockImplementation(fakeServer);
  });

  it('renders the incidents it receives', async () => {
    render(
      <MemoryRouter>
        <Incidents />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Database is slow')).toBeInTheDocument();
    expect(screen.getByText('Payments API')).toBeInTheDocument();
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
  });

  it('asks the server for filtered incidents when a filter changes', async () => {
    render(
      <MemoryRouter>
        <Incidents />
      </MemoryRouter>,
    );
    await screen.findByText('Database is slow');

    await userEvent.selectOptions(screen.getByLabelText('Severity'), 'SEV1');

    expect(api.get).toHaveBeenCalledWith('/incidents?severity=SEV1');
  });

  it('shows an empty state when nothing matches', async () => {
    api.get.mockImplementation((url) =>
      Promise.resolve(
        url.startsWith('/incidents') ? { data: [], page: 1, limit: 20, total: 0 } : { data: [] },
      ),
    );
    render(
      <MemoryRouter>
        <Incidents />
      </MemoryRouter>,
    );
    expect(await screen.findByText('No incidents match these filters.')).toBeInTheDocument();
  });
});
