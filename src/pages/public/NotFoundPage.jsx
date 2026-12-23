import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-[#101B35] text-[#FF8A3D] flex items-center justify-center mb-4">
        <Compass className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-display font-extrabold text-[#101B35]">Page Not Found</h1>
      <p className="text-sm text-[#778196] mt-2 max-w-md">
        The DriveMate route you requested does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-6 px-5 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold"
      >
        Return to Homepage
      </Link>
    </div>
  );
}
