import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, PhoneCall, Send } from 'lucide-react';
import { submitContactMessage } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { validateEmail } from '../../utils/validators';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Full name is required.';
    if (!validateEmail(form.email)) errs.email = 'Please enter a valid email address.';
    if (!form.subject.trim()) errs.subject = 'Subject is required.';
    if (form.message.trim().length < 10) errs.message = 'Message must be at least 10 characters.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    await submitContactMessage(form);
    toast.success('Your inquiry has been delivered to the DriveMate support team.', 'Message Sent');
    setSubmitted(true);
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF8A3D] text-xs font-bold">
              Support & Inquiries
            </span>
            <h1 className="text-3xl font-display font-extrabold text-[#101B35] mt-3">
              Get in Touch with DriveMate
            </h1>
            <p className="text-sm text-[#778196] mt-2 leading-relaxed">
              Have questions about booking a chauffeur for your personal car, driver verification, or enterprise partnerships? Send us a message.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101B35] text-white flex items-center justify-center shrink-0">
                <PhoneCall className="w-4 h-4 text-[#FF8A3D]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#778196]">24/7 Helpline</p>
                <p className="text-sm font-bold text-[#101B35]">+91 1800-202-4545</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101B35] text-white flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-[#FF8A3D]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#778196]">Support Email</p>
                <p className="text-sm font-bold text-[#101B35]">support@drivemate.com</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101B35] text-white flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4 text-[#FF8A3D]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#778196]">Headquarters</p>
                <p className="text-sm font-bold text-[#101B35]">
                  Level 5, Mobility Hub, Bandra Kurla Complex, Mumbai
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            {submitted && (
              <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-sm text-[#16A36A] font-medium">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                Thank you! Your message has been recorded and forwarded to our admin notifications.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                  {errors.name && <p className="text-xs text-[#E34D59] mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                  {errors.email && <p className="text-xs text-[#E34D59] mt-1">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Subject</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                />
                {errors.subject && <p className="text-xs text-[#E34D59] mt-1">{errors.subject}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101B35] mb-1.5">Message</label>
                <textarea
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us about your trip, feedback, or driver onboarding question..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                />
                {errors.message && <p className="text-xs text-[#E34D59] mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Submit Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
