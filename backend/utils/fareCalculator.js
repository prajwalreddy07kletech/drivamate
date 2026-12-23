function getTimeSlotFromTime(timeStr = '09:00') {
  const hour = parseInt(String(timeStr).split(':')[0], 10);
  if (Number.isNaN(hour)) return 'Morning (6 AM - 12 PM)';
  if (hour >= 5 && hour < 12) return 'Morning (6 AM - 12 PM)';
  if (hour >= 12 && hour < 18) return 'Afternoon (12 PM - 6 PM)';
  return 'Evening (6 PM - 11 PM)';
}

function normalizeTripType(tripType = 'outstation') {
  const raw = String(tripType).trim().toLowerCase();
  if (raw === 'one way' || raw === 'one-way') return 'one-way';
  if (raw === 'round trip' || raw === 'round-trip') return 'round-trip';
  if (raw === 'local') return 'local';
  return 'outstation';
}

/**
 * Centralized fare calculation utility (configurable demonstration pricing).
 */
function calculateFare({ dailyRate = 1300, tripBaseRate = 850, tripType = 'outstation', estimatedDuration = 1 }) {
  const normalizedType = normalizeTripType(tripType);
  const days = Math.max(1, Number(estimatedDuration) || 1);

  let baseRate = Number(dailyRate) || 1300;
  let tripTypeMultiplier = 1;
  let outstationAllowance = 0;

  if (normalizedType === 'one-way') {
    baseRate = Number(tripBaseRate) || 850;
    tripTypeMultiplier = 1;
  } else if (normalizedType === 'round-trip') {
    baseRate = Number(tripBaseRate) || 850;
    tripTypeMultiplier = 1.45;
  } else if (normalizedType === 'outstation') {
    baseRate = Number(dailyRate) || 1300;
    tripTypeMultiplier = 1;
    outstationAllowance = 450;
  } else if (normalizedType === 'local') {
    baseRate = Number(dailyRate) || 1300;
    tripTypeMultiplier = 1;
  }

  const subtotal = Math.round(baseRate * tripTypeMultiplier * days) + outstationAllowance;
  const platformFee = 0; // Transparent demo pricing: no hidden fees
  const totalFare = subtotal + platformFee;

  return {
    tripType: normalizedType,
    totalFare,
    breakdown: {
      baseRate,
      tripTypeMultiplier,
      durationDays: days,
      outstationAllowance,
      platformFee,
      totalFare,
    },
  };
}

module.exports = {
  calculateFare,
  getTimeSlotFromTime,
  normalizeTripType,
};
