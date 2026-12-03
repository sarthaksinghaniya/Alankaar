import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (admin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-ivory px-4 py-16">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-tealDeep/15 bg-white shadow-editorial">
        <div className="bg-gradient-to-r from-tealDeep to-tealPrimary px-7 py-7 text-white text-center">
          <img
            src="/uploads/brand/logo.jpeg"
            alt="ALANKAAR Logo"
            className="mx-auto h-14 w-14 rounded-2xl border border-white/30 bg-white object-cover"
          />
          <h1 className="mt-3 font-serif text-3xl font-bold">Administrator Portal</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-tealLight">
            ALANKAAR · Authorized Access Only
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@alankaar.bbdu.ac.in"
              className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-2.5 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-2.5 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-tealDeep py-3 text-sm font-semibold text-white shadow transition hover:bg-tealPrimary disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Verifying...' : 'Sign In to Dashboard'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal/55">
            <ShieldCheck className="h-3.5 w-3.5 text-tealPrimary" />
            Protected by bcrypt verification & role-based JWT sessions.
          </p>
        </form>
      </div>
    </div>
  );
}
