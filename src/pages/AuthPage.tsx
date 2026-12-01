import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Car, KeyRound } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useNavigation } from '../hooks/useBookings';
import { ApiError } from '../services/api';
import type { UserRole } from '../services/types';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  presetRole?: UserRole;
}

export function AuthPage({
  initialMode = 'login',
  presetRole = 'client',
}: AuthPageProps) {
  const { login, register } = useAuth();
  const { navigate } = useNavigation();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<UserRole>(presetRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setRole(presetRole);
  }, [presetRole]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const signedInUser =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register({
              email: email.trim(),
              full_name: fullName.trim(),
              phone: phone.trim(),
              role,
              password,
            });

      if (signedInUser.role === 'owner') {
        navigate({ page: 'owner' });
      } else {
        navigate({ page: 'fleet', category: 'all' });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Authentication failed. Please verify your details.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoRole: UserRole) => {
    setMode('login');
    setError(null);
    if (demoRole === 'owner') {
      setEmail('owner@easyrent.app');
      setPassword('OwnerPass123!');
    } else {
      setEmail('client@easyrent.app');
      setPassword('ClientPass123!');
    }
  };

  return (
    <section className="mx-auto max-w-[1200px] px-6 py-12">
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9">
        <div
          role="tablist"
          aria-label="Account mode"
          className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'login'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'register'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#0F172A]">
          {mode === 'login' ? 'Sign in to EasyRent' : 'Create your EasyRent account'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {mode === 'login'
            ? 'Access your Car Owner fleet portal or your Client reservations.'
            : 'Choose whether you are registering as a Client or a Car Owner.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <fieldset>
                <legend className="text-sm font-medium text-slate-700">Account Type</legend>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={role === 'client'}
                    onClick={() => setRole('client')}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                      role === 'client'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#0F172A]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <Car className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
                    <span className="mt-2 text-sm font-semibold text-[#0F172A]">Client</span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      Browse categories and book vehicles
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={role === 'owner'}
                    onClick={() => setRole('owner')}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                      role === 'owner'
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#0F172A]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <KeyRound className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
                    <span className="mt-2 text-sm font-semibold text-[#0F172A]">Car Owner</span>
                    <span className="mt-0.5 text-xs text-slate-500">
                      List cars and manage reservations
                    </span>
                  </button>
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="auth-full-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-sm font-medium text-slate-700">
                  Phone Number (optional)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (415) 555-0100"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : `Create ${role === 'owner' ? 'Car Owner' : 'Client'} Account`}
          </button>
        </form>

        {mode === 'login' && (
          <div className="mt-7 border-t border-slate-200 pt-5">
            <p className="text-xs font-medium text-slate-500">Quick demo credentials</p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemo('client')}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100"
              >
                Fill Client Account
              </button>
              <button
                type="button"
                onClick={() => fillDemo('owner')}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100"
              >
                Fill Car Owner Account
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
