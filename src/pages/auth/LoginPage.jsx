import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { requestPasswordReset } from '../../services/authService';
import { DEMO_PASSWORD } from '../../data/mockUsers';
import { validateEmail } from '../../utils/validators';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: '',
    password: '',
    remember: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const redirectForRole = (role) => {
    const requested = location.state?.from?.pathname;
    if (requested && requested.startsWith(`/${role}`)) {
      return requested;
    }
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'driver') return '/driver/dashboard';
    return '/customer/dashboard';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const account = await login(form);
      toast.success(`Signed in as ${account.name} (${account.role}).`, 'Welcome Back');
      navigate(redirectForRole(account.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email) => {
    setForm({ email, password: DEMO_PASSWORD, remember: true });
    setError('');
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!validateEmail(resetEmail)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    try {
      const res = await requestPasswordReset(resetEmail);
      toast.success(res.message, 'Password Reset (Demo)');
      setForgotMode(false);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Login Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xs">
          <div className="mb-6">
            <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF8A3D] text-xs font-bold">
              Role-Aware Portal Sign In
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#101B35] mt-2">
              {forgotMode ? 'Reset Your Password' : 'Sign in to DriveMate'}
            </h1>
            <p className="text-sm text-[#778196] mt-1">
              {forgotMode
                ? 'Enter your account email to receive demo password recovery instructions.'
                : 'You will be automatically redirected to your Customer, Driver, or Admin dashboard.'}
            </p>
          </div>

          {!forgotMode ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-[#E34D59]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#778196] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="customer@drivemate.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#778196] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#778196] hover:text-[#101B35] p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-[#1B2430] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.remember}
                    onChange={(e) => setForm({ ...form, remember: e.target.checked })}
                    className="rounded border-slate-300 text-[#FF8A3D] focus:ring-[#FF8A3D]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="font-semibold text-[#FF8A3D] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Login to Portal'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-xs text-[#778196] pt-2">
                New to DriveMate?{' '}
                <Link to="/register" className="font-bold text-[#FF8A3D] hover:underline">
                  Create an account
                </Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Registered Email</label>
                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#FF8A3D] text-white text-sm font-semibold cursor-pointer"
                >
                  Send Reset Link
                </button>
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-sm font-semibold text-[#1B2430] cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Demo Credentials Panel */}
        <div className="lg:col-span-5 bg-[#101B35] text-white rounded-3xl p-6 sm:p-7 shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-[#FF8A3D]">
            <KeyRound className="w-5 h-5" />
            <h2 className="text-base font-bold">Frontend Demo Credentials</h2>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Click any role below to auto-fill the login form. All demo accounts use password:{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/15 text-[#FF8A3D] font-bold">
              {DEMO_PASSWORD}
            </code>
          </p>

          <div className="space-y-2.5">
            {[
              {
                role: 'Customer Portal',
                email: 'customer@drivemate.com',
                desc: 'Search drivers, manage own cars, book & review.',
              },
              {
                role: 'Driver Portal',
                email: 'driver@drivemate.com',
                desc: 'Manage availability, accept requests, update trips.',
              },
              {
                role: 'Admin Dashboard',
                email: 'admin@drivemate.com',
                desc: 'Verify drivers, manage users, analytics & complaints.',
              },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => fillDemo(demo.email)}
                className="w-full text-left rounded-2xl bg-white/8 hover:bg-white/14 border border-white/10 p-3.5 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#FF8A3D]">{demo.role}</span>
                  <span className="text-[11px] bg-white/15 px-2 py-0.5 rounded-full">Click to fill</span>
                </div>
                <p className="text-sm font-semibold mt-1">{demo.email}</p>
                <p className="text-[11px] text-slate-300 mt-0.5">{demo.desc}</p>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-start gap-2 text-[11px] text-slate-300">
            <ShieldCheck className="w-4 h-4 text-[#16A36A] shrink-0 mt-0.5" />
            <span>
              Authenticated sessions use JWT tokens backed by the DriveMate Node.js + Express + MySQL REST API.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
