import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  FileCheck2,
  Navigation,
  Search,
  Star,
  UserPlus,
} from 'lucide-react';

export default function HowItWorksPage() {
  const customerSteps = [
    {
      num: '01',
      icon: UserPlus,
      title: 'Create Your Account & Add Your Car',
      desc: 'Sign up as a Customer and save your vehicle details (Brand, Model, Registration Number, Transmission & Fuel Type) under My Vehicles.',
    },
    {
      num: '02',
      icon: Search,
      title: 'Search & Compare Verified Drivers',
      desc: 'Enter your pickup city, date, time, and trip type. Only Admin-approved drivers available for that slot appear. Compare up to 3 drivers side-by-side.',
    },
    {
      num: '03',
      icon: CalendarCheck,
      title: 'Submit Your Booking Request',
      desc: 'Choose your saved vehicle, review the estimated charge summary, and submit. Every new booking starts in Pending status until the driver confirms.',
    },
    {
      num: '04',
      icon: Navigation,
      title: 'Track Trip Progress & Rate Driver',
      desc: 'The driver updates the trip from Confirmed → Started → Completed. Afterward, settle the simulated payment and leave a 1–5 star review.',
    },
  ];

  const driverSteps = [
    {
      num: '01',
      icon: FileCheck2,
      title: 'Register & Upload Verification Docs',
      desc: 'Sign up as a Driver with your licence number, city, and experience. Upload Driving Licence and Identity Proof in the Documents tab.',
    },
    {
      num: '02',
      icon: CheckCircle2,
      title: 'Receive Administrator Approval',
      desc: 'Once the Admin verifies your documents, your status changes from Pending Verification to Approved and you appear in customer searches.',
    },
    {
      num: '03',
      icon: Car,
      title: 'Set Availability & Accept Requests',
      desc: 'Block unavailable calendar dates, configure your time slots, and accept or reject incoming customer booking requests.',
    },
    {
      num: '04',
      icon: Star,
      title: 'Complete Trips & Grow Earnings',
      desc: 'Update live trip statuses, collect great customer ratings, and track monthly earnings in your Driver Portal.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14 animate-fade-in">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF8A3D] text-xs font-bold">
          Step-by-Step Guide
        </span>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#101B35] mt-3">
          How DriveMate Connects Car Owners & Drivers
        </h1>
        <p className="text-sm sm:text-base text-[#778196] mt-3">
          Remember: DriveMate is not a car rental service. Customers bring their own car, and verified drivers take the wheel.
        </p>
      </div>

      {/* Customer Journey */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#101B35]">
            For Customers (Car Owners)
          </h2>
          <Link to="/register?role=customer" className="text-sm font-semibold text-[#FF8A3D] inline-flex items-center gap-1">
            Register Customer <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {customerSteps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#101B35] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#FF8A3D]" />
                  </div>
                  <span className="text-xl font-display font-extrabold text-slate-300">{s.num}</span>
                </div>
                <h3 className="text-base font-bold text-[#101B35]">{s.title}</h3>
                <p className="text-sm text-[#778196] mt-2 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Driver Journey */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#101B35]">
            For Professional Drivers
          </h2>
          <Link to="/register?role=driver" className="text-sm font-semibold text-[#FF8A3D] inline-flex items-center gap-1">
            Become a Driver <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {driverSteps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#FF8A3D]/12 text-[#FF8A3D] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xl font-display font-extrabold text-slate-300">{s.num}</span>
                </div>
                <h3 className="text-base font-bold text-[#101B35]">{s.title}</h3>
                <p className="text-sm text-[#778196] mt-2 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
