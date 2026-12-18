import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded px-3 py-1 text-sm ${isActive ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
          <Link to="/" className="mr-4 font-bold text-indigo-700">
            IncidentBoard
          </Link>
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/incidents" className={linkClass}>
            Incidents
          </NavLink>
          <NavLink to="/services" className={linkClass}>
            Services
          </NavLink>
          <span className="ml-auto text-sm text-slate-600">
            {user.name} ({user.role})
          </span>
          <button className="btn-secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
