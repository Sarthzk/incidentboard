import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { api, clearToken, getToken } from '../src/api/client.js';

vi.mock('../src/api/client.js', () => ({
  api: { get: vi.fn() },
  getToken: vi.fn(),
  setToken: vi.fn(),
  clearToken: vi.fn(),
}));

function Who() {
  const { user, loading } = useAuth();
  return <p>{loading ? 'loading' : user ? user.name : 'signed out'}</p>;
}

const show = () =>
  render(
    <AuthProvider>
      <Who />
    </AuthProvider>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  getToken.mockReturnValue('saved-token');
});

describe('restoring the session on page load', () => {
  it('signs the user in when the saved token is accepted', async () => {
    api.get.mockResolvedValue({ data: { name: 'Riya' } });
    show();
    expect(await screen.findByText('Riya')).toBeInTheDocument();
  });

  it('keeps the saved token when the server cannot be reached', async () => {
    api.get.mockRejectedValue(new Error('Cannot reach the server'));
    show();
    await waitFor(() => expect(screen.getByText('signed out')).toBeInTheDocument());
    expect(clearToken).not.toHaveBeenCalled();
  });
});
