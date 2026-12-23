import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { detectCurrentLocation, searchLocations } from '../../services/locationService';

export default function LocationAutocomplete({
  label,
  value = '',
  onChangeText,
  onSelectLocation,
  placeholder = 'Search city, area, or landmark...',
  iconType = 'pickup',
  error = '',
  showCurrentLocation = false,
  selectMode = 'full', // 'full' | 'city'
  selectedCoords = null,
  inputClassName = '',
  labelClassName = 'text-xs font-semibold text-[#101B35]',
}) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef(null);
  const abortRef = useRef(null);
  const userTypedRef = useRef(false);

  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!userTypedRef.current) {
      return;
    }

    const trimmed = String(value || '').trim();
    if (trimmed.length < 2) {
      if (abortRef.current) abortRef.current.abort();
      setResults([]);
      setLoading(false);
      setSearchError('');
      setHasSearched(false);
      setActiveIndex(-1);
      return;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setSearchError('');
      setOpen(true);

      try {
        const list = await searchLocations(trimmed, { signal: controller.signal });
        setResults(list);
        setHasSearched(true);
        setActiveIndex(-1);
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || err?.name === 'AbortError') {
          return;
        }
        setResults([]);
        setHasSearched(true);
        setSearchError(
          err?.message || 'Unable to fetch location suggestions. Check your internet connection.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const handleSelect = (loc) => {
    userTypedRef.current = false;
    const chosenText =
      selectMode === 'city' ? loc.city || loc.shortName || loc.label : loc.label;
    onSelectLocation?.({ ...loc, displayValue: chosenText });
    setOpen(false);
    setActiveIndex(-1);
    setSearchError('');
    setGpsError('');
  };

  const handleInputChange = (e) => {
    userTypedRef.current = true;
    setGpsError('');
    onChangeText?.(e.target.value);
    if (e.target.value.trim().length >= 2) {
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const handleClear = () => {
    userTypedRef.current = false;
    if (abortRef.current) abortRef.current.abort();
    setResults([]);
    setOpen(false);
    setSearchError('');
    setGpsError('');
    setHasSearched(false);
    onChangeText?.('');
  };

  const handleUseCurrentLocation = async () => {
    setDetectingGps(true);
    setGpsError('');
    setSearchError('');
    setOpen(false);
    try {
      const detected = await detectCurrentLocation();
      userTypedRef.current = false;
      const chosenText =
        selectMode === 'city'
          ? detected.city || detected.shortName || detected.label
          : detected.label;
      onSelectLocation?.({ ...detected, displayValue: chosenText });
    } catch (err) {
      setGpsError(err?.message || 'Unable to detect your current location.');
    } finally {
      setDetectingGps(false);
    }
  };

  const handleKeyDown = (e) => {
    if (!open || results.length === 0) {
      if (e.key === 'Escape') setOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const LeadingIcon = iconType === 'destination' ? Navigation : MapPin;

  return (
    <div ref={containerRef} className="relative">
      {(label || showCurrentLocation) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {label && (
            <label htmlFor={inputId} className={`block ${labelClassName}`}>
              {label}
            </label>
          )}
          {showCurrentLocation && (
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={detectingGps}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF8A3D] hover:text-[#F07120] transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              {detectingGps ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Detecting...
                </>
              ) : (
                <>
                  <Crosshair className="w-3 h-3" />
                  Use Current Location
                </>
              )}
            </button>
          )}
        </div>
      )}

      <div className="relative">
        <LeadingIcon
          className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
            selectedCoords ? 'text-[#16A36A]' : 'text-[#778196]'
          }`}
        />
        <input
          id={inputId}
          type="text"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0 || searchError) setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          className={`w-full pl-9 pr-9 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF8A3D]/40 focus:border-[#FF8A3D] ${
            inputClassName || 'py-2.5'
          }`}
        />

        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading ? (
            <Loader2 className="w-4 h-4 text-[#FF8A3D] animate-spin" />
          ) : value ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear location"
              className="p-0.5 rounded-md text-[#778196] hover:text-[#101B35] hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Coordinates locked badge */}
      {selectedCoords && selectMode === 'full' && (
        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#16A36A]">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          Verified pin ({Number(selectedCoords.lat).toFixed(4)}, {Number(selectedCoords.lng).toFixed(4)})
        </p>
      )}

      {/* Field or GPS errors */}
      {gpsError && (
        <p className="mt-1 text-xs text-[#E34D59] flex items-start gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{gpsError}</span>
        </p>
      )}
      {error && !gpsError && <p className="text-xs text-[#E34D59] mt-1">{error}</p>}

      {/* Suggestions Dropdown */}
      {open && (loading || searchError || hasSearched) && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden max-h-72 overflow-y-auto"
        >
          {loading ? (
            <div className="px-4 py-3.5 flex items-center gap-2.5 text-xs text-[#778196]">
              <Loader2 className="w-4 h-4 text-[#FF8A3D] animate-spin shrink-0" />
              <span>Searching places & landmarks...</span>
            </div>
          ) : searchError ? (
            <div className="px-4 py-3 text-xs text-[#E34D59] flex items-start gap-2 bg-rose-50/70">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{searchError}</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3.5 text-xs text-[#778196]">
              No matching locations found for <strong className="text-[#101B35]">“{value}”</strong>. Try a nearby locality, area, or city.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((loc, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={loc.placeId || idx} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(loc);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isActive ? 'bg-orange-50' : 'hover:bg-[#F7F8FC]'
                      }`}
                    >
                      <LeadingIcon
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isActive ? 'text-[#FF8A3D]' : 'text-[#778196]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#101B35] truncate">{loc.label}</p>
                          {loc.type && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-[#778196] shrink-0">
                              {String(loc.type).replace(/_/g, ' ')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#778196] truncate mt-0.5">
                          {loc.displayName}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
