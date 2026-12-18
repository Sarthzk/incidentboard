import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import AuthForm from '../src/pages/AuthForm.jsx';

const login = vi.fn();
vi.mock('../src/context/AuthContext.jsx', () => ({
  useAuth: () => ({ login, register: vi.fn() }),
}));

function renderLogin() {
  render(
    <MemoryRouter>
      <AuthForm mode="login" />
    </MemoryRouter>,
  );
}

describe('login form validation', () => {
  beforeEach(() => login.mockReset());

  it('shows inline errors and does not call the server for bad input', async () => {
    renderLogin();
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('submits valid input', async () => {
    login.mockResolvedValue();
    renderLogin();
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(login).toHaveBeenCalledWith('a@b.com', 'password123');
  });
});
