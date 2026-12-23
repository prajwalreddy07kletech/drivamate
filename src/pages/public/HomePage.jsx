import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartHandshake,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  Wallet,
} from 'lucide-react';
import HeroIllustration from '../../components/common/HeroIllustration';
import Avatar from '../../components/common/Avatar';
import LocationAutocomplete from '../../components/forms/LocationAutocomplete';
import { getFeaturedDrivers } from '../../services/driverService';
import { formatCurrency } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { useDbSync } from '../../hooks/useDbSync';

const FAQS = [
  {
    q: 'Is DriveMate a car rental service?',
    a: 'No. DriveMate is strictly a personal-car driver booking platform. You provide your own vehicle (or family car), and we connect you with a verified professional driver to drive it for you.',
  },
  {
    q: 'How are drivers verified before appearing in search results?',
    a: 'Every driver must register with a valid Driving Licence number and upload both their Licence and Government Identity Proof. Our Admin team manually reviews and approves each driver before they appear in customer search.',
  },
  {
    q: 'Who pays for fuel, tolls, and parking during the trip?',
    a: 'Because the trip uses your own personal vehicle, fuel, FASTag tolls, and parking fees are handled directly by you. You only pay DriveMate for the driver’s service charge.',
  },
  {
    q: 'Can I save multiple family cars and choose one while booking?',
    a: 'Yes! In your Customer Portal under My Vehicles, you can store sedans, SUVs, hatchbacks, or EVs with registration and transmission details, and pick one during booking.',
  },
  {
    q: 'Can I cancel a booking if my plans change?',
    a: 'Yes, any Pending or Confirmed booking can be cancelled directly from My Bookings before the trip starts.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  useDbSync();
  const featuredDrivers = getFeaturedDrivers(4);

  const [searchForm, setSearchForm] = useState({
    location: '',
    destination: '',
    date: '2026-12-22',
    time: '09:00',
    tripType: 'Outstation',
  });
  const [openFaq, setOpenFaq] = useState(0);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchForm).toString();
    const target = user?.role === 'customer' ? `/customer/find-drivers?${params}` : `/find-drivers?${params}`;
    navigate(target);
  };

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#F7F8FC] to-[#F7F8FC] pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101B35]/6 border border-[#101B35]/10 text-xs font-semibold text-[#101B35]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF8A3D]" />
              <span>Book a Driver. Enjoy the Journey.</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-display font-extrabold text-[#101B35] leading-[1.1] tracking-tight">
              Your Car. Your Journey.{' '}
              <span className="text-[#FF8A3D]">Our Driver.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#778196] leading-relaxed max-w-xl">
              Book verified professional drivers for your personal vehicle. Travel comfortably while someone else takes the wheel.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={user?.role === 'customer' ? '/customer/find-drivers' : '/find-drivers'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white font-semibold text-sm shadow-lg shadow-[#FF8A3D]/25 transition-all"
              >
                Find a Driver
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register?role=driver"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white font-semibold text-sm transition-all"
              >
                Become a Driver
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-lg">
              <div>
                <p className="text-xl sm:text-2xl font-display font-extrabold text-[#101B35]">100%</p>
                <p className="text-xs text-[#778196]">Licence Verified</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-display font-extrabold text-[#101B35]">4.8★</p>
                <p className="text-xs text-[#778196]">Avg Driver Rating</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-display font-extrabold text-[#101B35]">24/7</p>
                <p className="text-xs text-[#778196]">Local & Outstation</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration />
          </div>
        </div>

        {/* SEARCH BAR SECTION */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <form
            onSubmit={handleSearchSubmit}
            className="bg-white rounded-2xl shadow-xl shadow-[#101B35]/8 border border-slate-200/90 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#101B35] flex items-center gap-2">
                <Search className="w-4 h-4 text-[#FF8A3D]" />
                Quick Driver Search for Your Personal Car
              </h2>
              <span className="hidden sm:inline text-xs text-[#778196]">
                Only Admin-Approved Drivers Displayed
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end">
              <LocationAutocomplete
                label="Pickup Location"
                labelClassName="text-xs font-semibold text-[#778196]"
                iconType="pickup"
                selectMode="city"
                showCurrentLocation
                value={searchForm.location}
                placeholder="e.g., Mumbai, Pune"
                onChangeText={(text) => setSearchForm((prev) => ({ ...prev, location: text }))}
                onSelectLocation={(loc) =>
                  setSearchForm((prev) => ({ ...prev, location: loc.displayValue }))
                }
              />

              <LocationAutocomplete
                label="Destination"
                labelClassName="text-xs font-semibold text-[#778196]"
                iconType="destination"
                selectMode="city"
                value={searchForm.destination}
                placeholder="e.g., Lonavala"
                onChangeText={(text) => setSearchForm((prev) => ({ ...prev, destination: text }))}
                onSelectLocation={(loc) =>
                  setSearchForm((prev) => ({ ...prev, destination: loc.displayValue }))
                }
              />

              <div>
                <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Date</label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    value={searchForm.date}
                    onChange={(e) => setSearchForm({ ...searchForm, date: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#778196] mb-1">Pickup Time</label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-[#778196] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="time"
                    value={searchForm.time}
                    onChange={(e) => setSearchForm({ ...searchForm, time: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#778196] mb-1">Trip Type</label>
                <select
                  value={searchForm.tripType}
                  onChange={(e) => setSearchForm({ ...searchForm, tripType: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D]"
                >
                  <option value="One Way">One Way</option>
                  <option value="Round Trip">Round Trip</option>
                  <option value="Local">Local</option>
                  <option value="Outstation">Outstation</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-[#101B35] hover:bg-[#1C2D50] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer h-[42px]"
              >
                <Search className="w-4 h-4 text-[#FF8A3D]" />
                Search Drivers
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* HOW DRIVEMATE WORKS */}
      <section className="py-16 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
              Simple 4-Step Flow
            </span>
            <h2 className="text-3xl font-display font-extrabold text-[#101B35] mt-2">
              How DriveMate Works
            </h2>
            <p className="text-sm text-[#778196] mt-2">
              Keep the comfort and familiarity of your own car while a vetted chauffeur handles traffic and highways.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                icon: Car,
                title: 'Add Your Own Car',
                desc: 'Save your sedan, SUV, hatchback, or EV once in your Customer Portal.',
              },
              {
                step: '02',
                icon: Search,
                title: 'Compare Verified Drivers',
                desc: 'Filter admin-approved drivers by city, experience, rating, and availability.',
              },
              {
                step: '03',
                icon: Calendar,
                title: 'Book Your Trip Slot',
                desc: 'Pick One Way, Round Trip, Local, or Outstation and submit your request.',
              },
              {
                step: '04',
                icon: HeartHandshake,
                title: 'Relax & Enjoy the Ride',
                desc: 'Your driver arrives on time, drives your vehicle safely, and you rate the trip.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl bg-[#F7F8FC] border border-slate-200/80 p-6 hover:shadow-md transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#101B35] text-white flex items-center justify-center">
                      <Icon className="w-5 h-5 text-[#FF8A3D]" />
                    </div>
                    <span className="text-2xl font-display font-extrabold text-slate-300">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#101B35]">{item.title}</h3>
                  <p className="text-sm text-[#778196] mt-2 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE DRIVEMATE */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
                Why DriveMate
              </span>
              <h2 className="text-3xl font-display font-extrabold text-[#101B35] mt-1">
                Built Around Your Own Vehicle
              </h2>
            </div>
            <p className="text-sm text-[#778196] max-w-md">
              Why rent an unfamiliar car or pay inflated cab fares when your own car is parked in the driveway?
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: ShieldCheck,
                title: 'Document & Licence Checked',
                desc: 'Administrators verify every driver’s driving licence and ID proof before activation.',
              },
              {
                icon: Wallet,
                title: 'Transparent Day & Trip Pricing',
                desc: 'Know your estimated driver charges upfront before submitting a booking request.',
              },
              {
                icon: UserCheck,
                title: 'Real-Time Slot Availability',
                desc: 'Drivers maintain live calendars and time slots so you never book an unavailable chauffeur.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FF8A3D]/12 text-[#FF8A3D] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#101B35]">{card.title}</h3>
                  <p className="text-sm text-[#778196] mt-2 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED PROFESSIONAL DRIVERS */}
      <section className="py-16 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#FF8A3D]">
                Top Rated Professionals
              </span>
              <h2 className="text-3xl font-display font-extrabold text-[#101B35] mt-1">
                Featured Verified Drivers
              </h2>
            </div>
            <Link
              to="/find-drivers"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101B35] hover:text-[#FF8A3D]"
            >
              View all drivers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredDrivers.map((drv) => (
              <div
                key={drv.id}
                className="rounded-2xl bg-[#F7F8FC] border border-slate-200/90 p-5 flex flex-col justify-between hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <Avatar name={drv.name} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <h3 className="text-sm font-bold text-[#101B35] truncate">{drv.name}</h3>
                        <BadgeCheck className="w-4 h-4 text-[#16A36A] shrink-0" />
                      </div>
                      <p className="text-xs text-[#778196]">{drv.city} • {drv.experience} yrs exp</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#778196] mt-3 line-clamp-2">{drv.bio}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-[#101B35]">
                    <Star className="w-3.5 h-3.5 fill-[#FF8A3D] text-[#FF8A3D]" />
                    {drv.rating.toFixed(1)} ({drv.completedTrips})
                  </div>
                  <span className="text-xs font-bold text-[#101B35]">
                    {formatCurrency(drv.ratePerDay)}/day
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS FOR CUSTOMERS & DRIVERS */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-xs">
            <span className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#FF8A3D] text-xs font-bold">
              For Car Owners & Families
            </span>
            <h3 className="text-2xl font-display font-extrabold text-[#101B35] mt-3">
              Benefits for Customers
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#1B2430]">
              {[
                'Travel in the comfort, hygiene, and safety of your own car',
                'Ideal for senior citizens, family vacations, and late-night events',
                'Side-by-side comparison of up to 3 verified drivers',
                'Save multiple vehicles and track every booking in real time',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A36A] mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register?role=customer"
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101B35] text-white text-sm font-semibold hover:bg-[#1C2D50]"
            >
              Register as Customer <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="bg-[#101B35] rounded-3xl p-7 sm:p-8 text-white shadow-xl">
            <span className="inline-block px-3 py-1 rounded-full bg-[#FF8A3D]/20 text-[#FF8A3D] text-xs font-bold">
              For Chauffeurs & Pros
            </span>
            <h3 className="text-2xl font-display font-extrabold mt-3">
              Benefits for Drivers
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-200">
              {[
                'Earn steady income without owning or maintaining a car',
                'Control your own calendar dates, time slots, and daily rates',
                'Accept or decline booking requests based on your schedule',
                'Track completed trips, customer ratings, and monthly earnings',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#FF8A3D] mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register?role=driver"
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF8A3D] text-white text-sm font-semibold hover:bg-[#F07120]"
            >
              Join as a Driver <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SAFETY & VERIFICATION */}
      <section className="py-14 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A36A]">
              Trust & Safety Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#101B35] mt-1">
              Strict 3-Gate Verification Before Any Trip
            </h2>
            <p className="text-sm text-[#778196] mt-3 leading-relaxed">
              Every newly registered driver enters a Pending Verification queue. Until our administrator inspects their Driving Licence and Government ID and marks them Approved, they cannot appear in customer search results.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full lg:w-auto">
            {[
              { label: 'Licence Check', value: 'Mandatory' },
              { label: 'Identity Proof', value: 'Admin Audited' },
              { label: 'Trip Reviews', value: 'Verified Only' },
            ].map((badge) => (
              <div key={badge.label} className="rounded-2xl bg-[#F7F8FC] border border-slate-200 p-4 text-center">
                <ShieldCheck className="w-6 h-6 text-[#16A36A] mx-auto mb-1.5" />
                <p className="text-xs text-[#778196]">{badge.label}</p>
                <p className="text-sm font-bold text-[#101B35]">{badge.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-3xl font-display font-extrabold text-[#101B35]">
              Trusted by Car Owners
            </h2>
            <p className="text-sm text-[#778196] mt-2">
              Real stories from families and commuters who love travelling in their own vehicle.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Aarav Sharma',
                city: 'Mumbai',
                car: 'Hyundai Creta Owner',
                quote: 'Our family trip to Mahabaleshwar was completely stress-free. Rajesh drove our Creta through the ghats smoothly while we enjoyed the views.',
              },
              {
                name: 'Priya Nair',
                city: 'Bengaluru',
                car: 'Toyota Innova Hycross Owner',
                quote: 'Being able to compare verified drivers side-by-side gave us total peace of mind for our 3-day Coorg vacation.',
              },
              {
                name: 'Rohan Kulkarni',
                city: 'Pune',
                car: 'Tata Nexon EV Owner',
                quote: 'Finding a driver experienced with EV regenerative braking for the Pune–Mumbai Expressway was effortless on DriveMate.',
              },
            ].map((t) => (
              <div key={t.name} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-4 h-4 fill-[#FF8A3D] text-[#FF8A3D]" />
                  ))}
                </div>
                <p className="text-sm text-[#1B2430] leading-relaxed">“{t.quote}”</p>
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-3">
                  <Avatar name={t.name} size="sm" />
                  <div>
                    <p className="text-xs font-bold text-[#101B35]">{t.name}</p>
                    <p className="text-[11px] text-[#778196]">{t.car} • {t.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 bg-white border-t border-slate-200/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-display font-extrabold text-[#101B35] text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200 bg-[#F7F8FC] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-bold text-[#101B35]">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#778196] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#778196] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="rounded-3xl bg-gradient-to-r from-[#101B35] to-[#1C2D50] p-8 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-2xl">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold">
              Ready to hand over the keys with confidence?
            </h2>
            <p className="text-sm text-slate-300 mt-2 max-w-xl">
              Explore verified chauffeurs in your city or try out Customer, Driver, and Admin portals using our instant demo accounts.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/find-drivers"
              className="px-6 py-3 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold transition-colors"
            >
              Find a Driver Now
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20 transition-colors"
            >
              Try Demo Accounts
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
