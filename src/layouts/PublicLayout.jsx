import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, ShieldCheck, PhoneCall, Mail, MapPin } from 'lucide-react';
import Logo from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardRoute =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'driver'
      ? '/driver/dashboard'
      : '/customer/dashboard';

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/find-drivers', label: 'Find Drivers' },
    { to: '/about', label: 'About Us' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" onClick={() => setMobileMenu(false)}>
            <Logo />
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-semibold transition-colors ${
                    isActive ? 'text-[#FF8A3D]' : 'text-[#1B2430] hover:text-[#FF8A3D]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardRoute}
                  className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-sm font-semibold hover:bg-[#1C2D50] transition-colors"
                >
                  Go to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-[#1B2430] hover:bg-slate-50 cursor-pointer"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-[#101B35] hover:bg-slate-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu(!mobileMenu)}
            className="lg:hidden p-2 rounded-xl text-[#101B35] hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenu && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileMenu(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    isActive ? 'bg-orange-50 text-[#FF8A3D]' : 'text-[#1B2430] hover:bg-slate-50'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to={dashboardRoute}
                    onClick={() => setMobileMenu(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-[#101B35] text-white text-sm font-semibold"
                  >
                    Go to Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenu(false);
                      logout();
                      navigate('/');
                    }}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-rose-200 text-[#E34D59] text-sm font-semibold cursor-pointer"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenu(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#101B35]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenu(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl bg-[#FF8A3D] text-white text-sm font-semibold"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#101B35] text-slate-300 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <Logo dark />
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              Book verified professional drivers for your personal car. Safe, reliable chauffeurs for outstation family trips, city commutes, and airport drops.
            </p>
            <div className="inline-flex items-center gap-2 mt-4 text-xs font-semibold text-[#16A36A] bg-[#16A36A]/10 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-4 h-4" />
              100% Licence-Verified Drivers
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-[#FF8A3D] transition-colors">Home</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#FF8A3D] transition-colors">How It Works</Link></li>
              <li><Link to="/find-drivers" className="hover:text-[#FF8A3D] transition-colors">Find Drivers</Link></li>
              <li><Link to="/about" className="hover:text-[#FF8A3D] transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-[#FF8A3D] transition-colors">Contact Support</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-[#FF8A3D] transition-colors">Customer Login</Link></li>
              <li><Link to="/register?role=customer" className="hover:text-[#FF8A3D] transition-colors">Book a Driver</Link></li>
              <li><Link to="/register?role=driver" className="hover:text-[#FF8A3D] transition-colors">Become a Driver</Link></li>
              <li><Link to="/login" className="hover:text-[#FF8A3D] transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Contact</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#FF8A3D]" />
                +91 1800-202-4545
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF8A3D]" />
                support@drivemate.com
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FF8A3D] mt-0.5 shrink-0" />
                <span>Level 5, Mobility Hub, Bandra Kurla Complex, Mumbai</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <p>© {new Date().getFullYear()} DriveMate Technologies. Software Engineering & Web Technology Project.</p>
            <p className="text-slate-400">Book a Driver. Enjoy the Journey.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
