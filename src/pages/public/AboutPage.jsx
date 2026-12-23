import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Eye, HeartHandshake, ShieldCheck, Target, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 animate-fade-in">
      {/* Intro */}
      <section className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-xs">
        <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF8A3D] text-xs font-bold">
          About DriveMate
        </span>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-[#101B35] mt-3">
          Reimagining Personal Car Travel Without Renting Another Vehicle
        </h1>
        <p className="text-base text-[#778196] mt-4 leading-relaxed max-w-3xl">
          DriveMate is a software engineering & web mobility platform built around a clear real-world insight: millions of families and professionals already own reliable cars, yet long highway drives, city gridlock, medical visits, and late-night commutes make driving exhausting. DriveMate connects car owners with verified professional drivers who drive the customer’s own vehicle.
        </p>
      </section>

      {/* Problem / Mission / Vision */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-[#E34D59] flex items-center justify-center mb-4">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#101B35]">The Problem We Solve</h2>
          <p className="text-sm text-[#778196] mt-2 leading-relaxed">
            Car owners often feel forced to book expensive cabs or rental cars for outstation family trips just to avoid driving fatigue—leaving their own car parked unused at home.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FF8A3D] flex items-center justify-center mb-4">
            <Target className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#101B35]">Our Mission</h2>
          <p className="text-sm text-[#778196] mt-2 leading-relaxed">
            To make hiring a background-checked, licence-verified chauffeur for your own car as transparent, fast, and dependable as booking any modern travel service.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#16A36A] flex items-center justify-center mb-4">
            <Eye className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#101B35]">Our Vision</h2>
          <p className="text-sm text-[#778196] mt-2 leading-relaxed">
            Creating dignified, flexible livelihoods for skilled professional drivers while helping families enjoy safer, fatigue-free road journeys across cities and highways.
          </p>
        </div>
      </div>

      {/* Why DriveMate Exists */}
      <section className="bg-[#101B35] text-white rounded-3xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-2xl font-display font-extrabold">Why DriveMate Exists</h2>
          <p className="text-sm text-slate-300 mt-3 leading-relaxed">
            Traditional driver agencies rely on phone calls, unverified referrals, and opaque pricing. DriveMate replaces guesswork with structured digital workflows across three dedicated portals—Customer, Driver, and Administrator.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/how-it-works"
              className="px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold"
            >
              See How It Works
            </Link>
            <Link
              to="/contact"
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold"
            >
              Contact Team
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { icon: ShieldCheck, title: 'Admin-Gated Onboarding', text: 'Drivers cannot appear in searches until verified.' },
            { icon: Users, title: 'Three Role Portals', text: 'Dedicated UX for Customers, Drivers, and Admins.' },
            { icon: HeartHandshake, title: 'Vehicle-First Bookings', text: 'Every trip links directly to the customer’s saved car.' },
            { icon: Compass, title: 'Full Transparency', text: 'Live booking statuses, reviews, and simulated billing.' },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="rounded-2xl bg-white/8 border border-white/10 p-4">
                <Icon className="w-5 h-5 text-[#FF8A3D] mb-2" />
                <h3 className="text-sm font-bold">{b.title}</h3>
                <p className="text-xs text-slate-300 mt-1">{b.text}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
