const { ApiResponse, AppError } = require('../utils/ApiResponse');
const { asyncHandler } = require('../middleware/errorMiddleware');

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'DriveMate-StudentProject/1.0 (https://drivemate.local; support@drivemate.com)';
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const MIN_INTERVAL_MS = 1050;

const responseCache = new Map();
let lastRequestAt = 0;
let throttleChain = Promise.resolve();

function getCached(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, timestamp: Date.now() });
}

function throttledFetch(url) {
  const run = async () => {
    const waitMs = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastRequestAt = Date.now();
    return fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        'Accept-Language': 'en',
      },
      signal: AbortSignal.timeout(8000),
    });
  };

  const result = throttleChain.then(run, run);
  throttleChain = result.catch(() => {});
  return result;
}

function formatSuggestion(item) {
  const addr = item.address || {};
  const area =
    addr.suburb ||
    addr.neighbourhood ||
    addr.city_district ||
    addr.quarter ||
    addr.village ||
    addr.hamlet ||
    addr.road ||
    '';
  const city =
    addr.city ||
    addr.town ||
    addr.municipality ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    '';
  const state = addr.state || '';
  const country = addr.country || '';
  const primary = item.name || area || (item.display_name ? item.display_name.split(',')[0].trim() : '');

  const parts = [primary];
  if (area && area.toLowerCase() !== primary.toLowerCase()) parts.push(area);
  if (city && !parts.some((p) => p.toLowerCase() === city.toLowerCase())) parts.push(city);
  if (state && !parts.some((p) => p.toLowerCase() === state.toLowerCase())) parts.push(state);

  const label = parts.filter(Boolean).join(', ') || item.display_name || '';
  const shortParts = [area || primary, city].filter(Boolean);
  const shortName = Array.from(new Set(shortParts)).join(', ') || label;

  return {
    placeId: String(item.place_id || `${item.lat},${item.lon}`),
    label,
    shortName,
    displayName: item.display_name || label,
    city: city || primary,
    area: area || primary,
    state,
    country,
    type: item.type || item.addresstype || item.class || 'place',
    lat: Number(item.lat),
    lng: Number(item.lon),
  };
}

const searchLocations = asyncHandler(async (req, res, next) => {
  const rawQuery = String(req.query.q || '').trim();
  if (rawQuery.length < 2) {
    return next(new AppError('Please enter at least 2 characters to search locations.', 400));
  }

  const limit = Math.min(8, Math.max(1, Number(req.query.limit) || 6));
  const cacheKey = `search:${rawQuery.toLowerCase()}:${limit}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return ApiResponse.success(res, 200, 'Locations fetched (cached)', {
      locations: cached,
      provider: 'OpenStreetMap Nominatim',
    });
  }

  const params = new URLSearchParams({
    q: rawQuery,
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
  });
  if (req.query.countrycodes) {
    params.set('countrycodes', String(req.query.countrycodes));
  }

  let upstream;
  try {
    upstream = await throttledFetch(`${NOMINATIM_BASE}/search?${params.toString()}`);
  } catch (err) {
    return next(
      new AppError(
        'Location search service is currently unreachable. Check your internet connection or type the address manually.',
        503
      )
    );
  }

  if (!upstream.ok) {
    return next(
      new AppError(`Location provider returned status ${upstream.status}. Please try again shortly.`, 502)
    );
  }

  const rawList = await upstream.json();
  const locations = Array.isArray(rawList)
    ? rawList
        .map(formatSuggestion)
        .filter((loc) => loc.label && !Number.isNaN(loc.lat) && !Number.isNaN(loc.lng))
    : [];

  setCached(cacheKey, locations);

  return ApiResponse.success(res, 200, 'Locations fetched', {
    locations,
    provider: 'OpenStreetMap Nominatim',
  });
});

const reverseGeocode = asyncHandler(async (req, res, next) => {
  const lat = Number(req.query.lat);
  const lon = Number(req.query.lon ?? req.query.lng);

  if (
    Number.isNaN(lat) ||
    Number.isNaN(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return next(new AppError('Valid latitude and longitude coordinates are required.', 400));
  }

  const cacheKey = `reverse:${lat.toFixed(4)}:${lon.toFixed(4)}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return ApiResponse.success(res, 200, 'Location resolved (cached)', {
      location: cached,
      provider: 'OpenStreetMap Nominatim',
    });
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '18',
  });

  let upstream;
  try {
    upstream = await throttledFetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`);
  } catch (err) {
    return next(
      new AppError(
        'Unable to convert your GPS coordinates into an address. Check internet connectivity.',
        503
      )
    );
  }

  if (!upstream.ok) {
    return next(
      new AppError(`Reverse geocoding failed (status ${upstream.status}).`, 502)
    );
  }

  const item = await upstream.json();
  if (!item || item.error) {
    return next(new AppError('Could not determine a readable address for your coordinates.', 404));
  }

  const location = formatSuggestion(item);
  setCached(cacheKey, location);

  return ApiResponse.success(res, 200, 'Current location resolved', {
    location,
    provider: 'OpenStreetMap Nominatim',
  });
});

module.exports = {
  searchLocations,
  reverseGeocode,
};
