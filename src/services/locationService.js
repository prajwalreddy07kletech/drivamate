import api from './api';

/**
 * Search real locations (cities, localities, areas, landmarks) via the backend Nominatim proxy.
 */
export async function searchLocations(query, { signal, limit = 6 } = {}) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const res = await api.get('/locations/search', {
    params: { q: trimmed, limit },
    signal,
  });

  return res.data?.locations || [];
}

/**
 * Convert latitude/longitude coordinates into a human-readable address.
 */
export async function reverseGeocodeCoordinates(lat, lng) {
  const res = await api.get('/locations/reverse', {
    params: { lat, lon: lng },
  });
  return res.data?.location || null;
}

/**
 * One-time browser Geolocation API lookup + reverse geocoding.
 * Never watches location or tracks users in the background.
 */
export function detectCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      reject(
        new Error(
          'Location detection is not supported by this browser. Please enter your pickup location manually.'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        try {
          const resolved = await reverseGeocodeCoordinates(lat, lng);
          if (resolved) {
            resolve({ ...resolved, lat, lng });
          } else {
            resolve({
              placeId: `${lat},${lng}`,
              label: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
              shortName: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
              city: '',
              area: '',
              state: '',
              type: 'gps',
              lat,
              lng,
            });
          }
        } catch (err) {
          reject(
            new Error(
              err?.message ||
                'Detected GPS coordinates, but could not fetch street address. Check your internet connection.'
            )
          );
        }
      },
      (geoErr) => {
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission denied. Please allow location access in your browser or enter your pickup address manually.'
            )
          );
          return;
        }
        if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              'Unable to detect your location right now. Please check GPS/network or enter your pickup address manually.'
            )
          );
          return;
        }
        if (geoErr.code === geoErr.TIMEOUT) {
          reject(
            new Error(
              'Location request timed out. Please try again or type your pickup location.'
            )
          );
          return;
        }
        reject(new Error('Could not detect current location.'));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
}

export function calculateDistanceKm(pickupCoords, destinationCoords) {
  if (!pickupCoords || !destinationCoords) return null;
  const lat1 = Number(pickupCoords.lat);
  const lon1 = Number(pickupCoords.lng);
  const lat2 = Number(destinationCoords.lat);
  const lon2 = Number(destinationCoords.lng);
  if ([lat1, lon1, lat2, lon2].some(Number.isNaN)) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(5, Math.round(straightKm * 1.25));
}
