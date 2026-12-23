import React from 'react';
import { CheckCircle2, MapPin, ShieldCheck, Star } from 'lucide-react';

export default function HeroIllustration() {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      {/* Main visual card */}
      <div className="relative rounded-3xl bg-gradient-to-br from-[#1C2D50] to-[#101B35] p-6 sm:p-8 shadow-2xl border border-white/10 overflow-hidden">
        {/* Subtle decorative circles */}
        <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#FF8A3D]/15 blur-2xl" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-blue-400/10 blur-2xl" />

        {/* Header chip inside illustration */}
        <div className="relative flex items-center justify-between mb-5">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3 py-1.5 rounded-full border border-white/15">
            <ShieldCheck className="w-4 h-4 text-[#16A36A]" />
            <span className="text-xs font-semibold text-white">Your Car • Verified Chauffeur</span>
          </div>
          <span className="text-xs font-semibold text-[#FF8A3D] bg-[#FF8A3D]/15 px-2.5 py-1 rounded-full">
            Live Match
          </span>
        </div>

        {/* Custom vector scene: Professional Driver + Customer's Personal SUV */}
        <svg viewBox="0 0 420 220" className="w-full h-auto relative z-10" fill="none">
          {/* Road & route arc */}
          <path
            d="M20 185 Q210 168 400 185"
            stroke="#2D4373"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M36 185 Q210 168 384 185"
            stroke="#FF8A3D"
            strokeWidth="2.5"
            strokeDasharray="10 10"
            strokeLinecap="round"
          />

          {/* City skyline silhouette */}
          <rect x="42" y="72" width="32" height="92" rx="4" fill="#172748" />
          <rect x="82" y="52" width="40" height="112" rx="4" fill="#1F325C" />
          <rect x="130" y="84" width="28" height="80" rx="4" fill="#172748" />
          <rect x="278" y="64" width="38" height="100" rx="4" fill="#172748" />
          <rect x="324" y="46" width="44" height="118" rx="4" fill="#1F325C" />

          {/* Personal Car (SUV) */}
          <g transform="translate(105, 86)">
            {/* Car Shadow */}
            <ellipse cx="122" cy="84" rx="108" ry="8" fill="#091022" opacity="0.6" />
            {/* Car Body */}
            <path
              d="M22 46 C26 24 44 10 74 10 H148 C172 10 192 22 204 40 L226 45 C235 47 240 54 240 62 V72 C240 76 236 79 230 79 H16 C11 79 8 75 8 69 V58 C8 51 14 47 22 46 Z"
              fill="#F8FAFC"
            />
            {/* Roofline & Windows */}
            <path
              d="M54 16 H144 C162 16 177 25 186 40 H44 C47 26 50 19 54 16 Z"
              fill="#101B35"
            />
            <rect x="106" y="16" width="5" height="24" fill="#F8FAFC" />
            {/* Headlight & Taillight */}
            <rect x="224" y="52" width="14" height="7" rx="3.5" fill="#FF8A3D" />
            <rect x="10" y="54" width="10" height="6" rx="3" fill="#E34D59" />
            {/* Accent door stripe */}
            <path d="M36 56 H204" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
            {/* Wheels */}
            <circle cx="58" cy="79" r="18" fill="#0F172A" />
            <circle cx="58" cy="79" r="10" fill="#94A3B8" />
            <circle cx="58" cy="79" r="4" fill="#101B35" />
            <circle cx="188" cy="79" r="18" fill="#0F172A" />
            <circle cx="188" cy="79" r="10" fill="#94A3B8" />
            <circle cx="188" cy="79" r="4" fill="#101B35" />
          </g>

          {/* Professional Driver Avatar standing by car */}
          <g transform="translate(38, 86)">
            <ellipse cx="26" cy="84" rx="20" ry="5" fill="#091022" opacity="0.5" />
            {/* Uniform jacket */}
            <path d="M10 48 C10 38 42 38 42 48 L45 78 H7 L10 48 Z" fill="#101B35" stroke="#FF8A3D" strokeWidth="1.8" />
            {/* Collar & Tie */}
            <path d="M22 40 L26 52 L30 40" fill="#FFFFFF" />
            <path d="M25 46 L26 60 L27 46" stroke="#FF8A3D" strokeWidth="2" />
            {/* Head */}
            <circle cx="26" cy="24" r="12" fill="#FDBA74" />
            {/* Chauffeur Cap */}
            <path d="M13 20 C13 11 39 11 39 20 H13 Z" fill="#1C2D50" />
            <rect x="12" y="19" width="29" height="3.5" rx="1.5" fill="#FF8A3D" />
          </g>
        </svg>

        {/* Floating mini driver info bar */}
        <div className="relative z-10 mt-4 rounded-2xl bg-white p-3.5 shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#101B35] text-white font-bold text-xs flex items-center justify-center shrink-0">
              RV
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-[#101B35] truncate">Rajesh Verma</p>
                <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
              </div>
              <p className="text-xs text-[#778196] truncate">9 yrs exp • Drives your SUV / Sedan</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="inline-flex items-center gap-1 text-xs font-bold text-[#101B35]">
              <Star className="w-3.5 h-3.5 fill-[#FF8A3D] text-[#FF8A3D]" />
              4.9
            </div>
            <p className="text-[11px] text-[#16A36A] font-semibold flex items-center justify-end gap-0.5">
              <MapPin className="w-3 h-3" /> Verified
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
