export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function getTimeSlotFromTime(timeStr = '09:00') {
  const hour = parseInt(timeStr.split(':')[0], 10);
  if (Number.isNaN(hour)) return 'Morning (6 AM - 12 PM)';
  if (hour >= 5 && hour < 12) return 'Morning (6 AM - 12 PM)';
  if (hour >= 12 && hour < 18) return 'Afternoon (12 PM - 6 PM)';
  return 'Evening (6 PM - 11 PM)';
}

export function calculateEstimatedCharge({ ratePerDay = 1200, ratePerTrip = 850, tripType = 'One Way', durationDays = 1 }) {
  const days = Math.max(1, Number(durationDays) || 1);
  if (tripType === 'Outstation') {
    return ratePerDay * Math.max(days, 1) + 450;
  }
  if (tripType === 'Round Trip') {
    return Math.round(ratePerTrip * 1.45 * days);
  }
  if (tripType === 'Local') {
    return ratePerDay * days;
  }
  return ratePerTrip;
}
