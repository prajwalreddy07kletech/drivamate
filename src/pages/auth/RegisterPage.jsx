import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Car, IdCard, ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  validateEmail,
  validateLicenceNumber,
  validatePassword,
  validatePhone,
} from '../../utils/validators';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'driver' ? 'driver' : 'customer';

  const { registerCustomer, registerDriver } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    experience: '3',
    city: '',
    licenceNumber: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Full name is required.';
    if (!validateEmail(form.email)) errs.email = 'Valid email is required.';
    if (!validatePhone(form.phone)) errs.phone = 'Enter a valid 10–15 digit phone number.';
    if (!validatePassword(form.password)) errs.password = 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match.';

    if (role === 'driver') {
      if (Number(form.experience) < 1) errs.experience = 'Enter at least 1 year of driving experience.';
      if (!form.city.trim()) errs.city = 'City is required.';
      if (!validateLicenceNumber(form.licenceNumber)) {
        errs.licenceNumber = 'Enter a valid Driving Licence number (6-20 chars).';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (role === 'customer') {
        await registerCustomer(form);
        toast.success('Customer account created! Welcome to DriveMate.', 'Registration Complete');
        navigate('/customer/dashboard', { replace: true });
      } else {
        await registerDriver(form);
        toast.info(
          'Your driver account is Pending Verification. An administrator must approve your licence before you appear in customer searches.',
          'Pending Admin Approval'
        );
        navigate('/driver/dashboard', { replace: true });
      }
    } catch (err) {
      toast.error(err.message);
      setErrors((prev) => ({ ...prev, server: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-9 shadow-xs">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#101B35]">
            Create Your DriveMate Account
          </h1>
          <p className="text-sm text-[#778196] mt-1">
            Choose whether you want to book a driver for your car or drive professionally.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              setRole('customer');
              setErrors({});
            }}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              role === 'customer'
                ? 'border-[#FF8A3D] bg-orange-50/60'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <Car className={`w-5 h-5 mb-2 ${role === 'customer' ? 'text-[#FF8A3D]' : 'text-[#778196]'}`} />
            <p className="text-sm font-bold text-[#101B35]">Register as Customer</p>
            <p className="text-xs text-[#778196] mt-0.5">Book drivers for your car</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setRole('driver');
              setErrors({});
            }}
            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              role === 'driver'
                ? 'border-[#FF8A3D] bg-orange-50/60'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <IdCard className={`w-5 h-5 mb-2 ${role === 'driver' ? 'text-[#FF8A3D]' : 'text-[#778196]'}`} />
            <p className="text-sm font-bold text-[#101B35]">Register as Driver</p>
            <p className="text-xs text-[#778196] mt-0.5">Drive customer vehicles</p>
          </button>
        </div>

        {role === 'driver' && (
          <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed">
              <p className="font-bold">Verification Notice</p>
              <p className="mt-0.5">
                New driver accounts start in <strong>Pending Verification</strong> status. You must upload your documents and be approved by the Administrator before appearing in customer search results.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Arjun Mehta"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              {errors.name && <p className="text-xs text-[#E34D59] mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="arjun@example.com"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              {errors.email && <p className="text-xs text-[#E34D59] mt-1">{errors.email}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98200 11223"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            {errors.phone && <p className="text-xs text-[#E34D59] mt-1">{errors.phone}</p>}
          </div>

          {role === 'driver' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
                {errors.experience && <p className="text-xs text-[#E34D59] mt-1">{errors.experience}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Mumbai"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
                {errors.city && <p className="text-xs text-[#E34D59] mt-1">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1">
                  Licence Number
                </label>
                <input
                  type="text"
                  value={form.licenceNumber}
                  onChange={(e) => setForm({ ...form, licenceNumber: e.target.value })}
                  placeholder="MH02-20190012345"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm uppercase"
                />
                {errors.licenceNumber && <p className="text-xs text-[#E34D59] mt-1">{errors.licenceNumber}</p>}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              {errors.password && <p className="text-xs text-[#E34D59] mt-1">{errors.password}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Repeat password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[#E34D59] mt-1">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          {errors.server && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-[#E34D59]"
            >
              {errors.server}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Creating Account...'
              : role === 'customer'
              ? 'Register as Customer'
              : 'Submit Driver Registration'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-center text-xs text-[#778196] pt-2">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#101B35] hover:text-[#FF8A3D]">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
