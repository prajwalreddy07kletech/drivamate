export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePhone(phone) {
  const cleaned = String(phone || '').replace(/[\s\-+()]/g, '');
  return cleaned.length >= 10 && cleaned.length <= 15 && /^\d+$/.test(cleaned);
}

export function validatePassword(password) {
  return String(password || '').length >= 6;
}

export function validateLicenceNumber(licence) {
  return /^[A-Z0-9\-\s]{6,20}$/i.test(String(licence || '').trim());
}

export function validateRegistrationNumber(reg) {
  return /^[A-Z0-9\-\s]{6,15}$/i.test(String(reg || '').trim());
}
