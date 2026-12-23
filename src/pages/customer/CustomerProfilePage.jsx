import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, KeyRound, LogOut, Save } from 'lucide-react';
import Avatar from '../../components/common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { changeCustomerPassword, updateCustomerProfile } from '../../services/customerService';
import { validatePhone } from '../../utils/validators';

export default function CustomerProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user.name || '',
    phone: user.phone || '',
    city: user.city || '',
    address: user.address || '',
    avatar: user.avatar || '',
    preferences: {
      emailAlerts: user.preferences?.emailAlerts ?? true,
      smsAlerts: user.preferences?.smsAlerts ?? true,
      preferredTripType: user.preferences?.preferredTripType || 'Outstation',
      emergencyContact: user.preferences?.emergencyContact || '',
    },
  });
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw] = useState(false);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, avatar: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Full name cannot be empty.');
      return;
    }
    if (!validatePhone(form.phone)) {
      toast.error('Please enter a valid phone number.');
      return;
    }
    setSaving(true);
    try {
      await updateCustomerProfile(user.id, form);
      await refreshUser();
      toast.success('Profile and preferences saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New password and confirm password do not match.');
      return;
    }
    setChangingPw(true);
    try {
      await changeCustomerPassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success('Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-[#101B35]">My Profile</h1>
        <p className="text-sm text-[#778196] mt-0.5">
          Manage your contact details, local profile photo preview, and trip preferences.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          {/* Avatar preview */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
            <Avatar src={form.avatar} name={form.name} size="xl" />
            <div>
              <h2 className="text-base font-bold text-[#101B35]">{form.name}</h2>
              <p className="text-xs text-[#778196]">{user.email}</p>
              <label className="mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 cursor-pointer">
                <Camera className="w-4 h-4 text-[#FF8A3D]" />
                Change Profile Image
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B35] mb-1">
                Emergency Contact
              </label>
              <input
                type="tel"
                value={form.preferences.emergencyContact}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferences: { ...form.preferences, emergencyContact: e.target.value },
                  })
                }
                placeholder="+91 98201 00000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Home / Pickup Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Apartment, Street, Locality"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Account Preferences */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h3 className="text-sm font-bold text-[#101B35]">Account Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#778196] mb-1">
                  Default Trip Type
                </label>
                <select
                  value={form.preferences.preferredTripType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      preferences: { ...form.preferences, preferredTripType: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value="One Way">One Way</option>
                  <option value="Round Trip">Round Trip</option>
                  <option value="Local">Local</option>
                  <option value="Outstation">Outstation</option>
                </select>
              </div>
              <div className="flex flex-col justify-center gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.preferences.emailAlerts}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        preferences: { ...form.preferences, emailAlerts: e.target.checked },
                      })
                    }
                    className="accent-[#FF8A3D]"
                  />
                  Receive booking updates via email
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.preferences.smsAlerts}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        preferences: { ...form.preferences, smsAlerts: e.target.checked },
                      })
                    }
                    className="accent-[#FF8A3D]"
                  />
                  Receive SMS arrival alerts
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-sm font-semibold cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#FF8A3D]" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#FF8A3D]" />
          <h2 className="text-base font-bold text-[#101B35]">Update Account Password</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Current Password</label>
            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">New Password</label>
            <input
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101B35] mb-1">Confirm New Password</label>
            <input
              type="password"
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={changingPw}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-xs font-semibold cursor-pointer"
          >
            {changingPw ? 'Updating...' : 'Change Password'}
          </button>
        </div>
      </form>

      {/* Account Session */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#101B35]">Account Session</h2>
          <p className="text-xs text-[#778196] mt-0.5">
            Sign out of your DriveMate customer account on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[#E34D59] text-xs font-semibold cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
