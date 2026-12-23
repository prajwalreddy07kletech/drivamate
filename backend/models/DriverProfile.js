const { query } = require('../config/db');
const { mapDriverRow } = require('../utils/mappers');

const JOIN_SELECT = `
  SELECT
    d.id, d.user_id, d.experience, d.license_number,
    d.license_doc_status, d.license_doc_name, d.license_doc_path, d.license_doc_mime,
    d.license_doc_uploaded_at, d.license_doc_rejection_reason,
    (d.license_doc_data IS NOT NULL) AS license_doc_has_data,
    d.identity_doc_status, d.identity_doc_name, d.identity_doc_path, d.identity_doc_mime,
    d.identity_doc_uploaded_at, d.identity_doc_rejection_reason,
    (d.identity_doc_data IS NOT NULL) AS identity_doc_has_data,
    d.city, d.service_areas, d.languages, d.transmission_types, d.specialties, d.description,
    d.hourly_rate, d.daily_rate, d.trip_base_rate,
    d.availability_status, d.blocked_dates, d.time_slots,
    d.verification_status, d.rejection_reason, d.average_rating, d.total_reviews, d.total_trips,
    d.created_at, d.updated_at,
    u.name AS user_name,
    u.email AS user_email,
    u.phone AS user_phone,
    u.profile_image AS user_profile_image,
    u.city AS user_city,
    u.is_active AS user_is_active,
    u.created_at AS user_created_at
  FROM drivers d
  INNER JOIN users u ON d.user_id = u.id
`;

async function findById(id) {
  const rows = await query(`${JOIN_SELECT} WHERE d.id = ? LIMIT 1`, [Number(id)]);
  return mapDriverRow(rows[0]);
}

async function findByUserId(userId) {
  const rows = await query(`${JOIN_SELECT} WHERE d.user_id = ? LIMIT 1`, [Number(userId)]);
  return mapDriverRow(rows[0]);
}

async function findByLicenseNumber(licenseNumber) {
  const lic = String(licenseNumber || '').trim().toUpperCase();
  if (!lic) return null;
  const rows = await query(`${JOIN_SELECT} WHERE d.license_number = ? LIMIT 1`, [lic]);
  return mapDriverRow(rows[0]);
}

async function findByIdOrUserId(identifier, { preferProfileId = false } = {}) {
  const id = Number(identifier);
  if (Number.isNaN(id)) return null;
  const orderCol = preferProfileId ? 'd.id = ?' : 'd.user_id = ?';
  const rows = await query(
    `${JOIN_SELECT} WHERE d.id = ? OR d.user_id = ? ORDER BY (${orderCol}) DESC LIMIT 1`,
    [id, id, id]
  );
  return mapDriverRow(rows[0]);
}

async function create({
  userId,
  experience = 1,
  licenseNumber,
  city = 'Mumbai',
  serviceAreas,
  languages,
  transmissionTypes,
  specialties,
  description = 'Registered professional driver awaiting administrator verification.',
  hourlyRate = 180,
  dailyRate = 1300,
  tripBaseRate = 850,
  verificationStatus = 'pending',
  rejectionReason = '',
  availabilityStatus = 'available',
  blockedDates = [],
  timeSlots,
  averageRating = 0,
  totalReviews = 0,
  totalTrips = 0,
  licenseDocument,
  identityDocument,
}) {
  const defaultSlots = [
    'Morning (6 AM - 12 PM)',
    'Afternoon (12 PM - 6 PM)',
    'Evening (6 PM - 11 PM)',
    'Full Day (24 Hrs)',
  ];

  const licDoc = licenseDocument || {};
  const idDoc = identityDocument || {};

  const result = await query(
    `INSERT INTO drivers (
      user_id, experience, license_number,
      license_doc_status, license_doc_name, license_doc_path, license_doc_mime, license_doc_uploaded_at, license_doc_rejection_reason,
      identity_doc_status, identity_doc_name, identity_doc_path, identity_doc_mime, identity_doc_uploaded_at, identity_doc_rejection_reason,
      city, service_areas, languages, transmission_types, specialties, description,
      hourly_rate, daily_rate, trip_base_rate,
      availability_status, blocked_dates, time_slots,
      verification_status, rejection_reason, average_rating, total_reviews, total_trips
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(userId),
      Number(experience) || 1,
      String(licenseNumber).trim().toUpperCase(),
      licDoc.status || 'not_submitted',
      licDoc.fileName || '',
      licDoc.filePath || '',
      licDoc.mimeType || '',
      licDoc.uploadedAt || null,
      licDoc.rejectionReason || '',
      idDoc.status || 'not_submitted',
      idDoc.fileName || '',
      idDoc.filePath || '',
      idDoc.mimeType || '',
      idDoc.uploadedAt || null,
      idDoc.rejectionReason || '',
      city.trim(),
      JSON.stringify(serviceAreas || [city.trim()]),
      JSON.stringify(languages || ['English', 'Hindi']),
      JSON.stringify(transmissionTypes || ['Manual', 'Automatic']),
      JSON.stringify(specialties || ['City & Outstation']),
      description,
      Number(hourlyRate) || 180,
      Number(dailyRate) || 1300,
      Number(tripBaseRate) || 850,
      availabilityStatus,
      JSON.stringify(blockedDates || []),
      JSON.stringify(timeSlots || defaultSlots),
      verificationStatus,
      rejectionReason,
      Number(averageRating) || 0,
      Number(totalReviews) || 0,
      Number(totalTrips) || 0,
    ]
  );

  return findById(result.insertId);
}

async function findAll({ verificationStatus, minExperience, minRating, maxRate, onlyActiveUsers = false } = {}) {
  const where = [];
  const params = [];

  if (verificationStatus && verificationStatus !== 'all') {
    where.push('d.verification_status = ?');
    params.push(verificationStatus);
  }
  if (onlyActiveUsers) {
    where.push('u.is_active = 1');
  }
  if (minExperience !== undefined) {
    where.push('d.experience >= ?');
    params.push(Number(minExperience) || 0);
  }
  if (minRating !== undefined) {
    where.push('d.average_rating >= ?');
    params.push(Number(minRating) || 0);
  }
  if (maxRate !== undefined) {
    where.push('d.daily_rate <= ?');
    params.push(Number(maxRate) || 100000);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(`${JOIN_SELECT} ${whereSql} ORDER BY d.created_at DESC`, params);
  return rows.map(mapDriverRow);
}

async function updateById(id, updates) {
  const fields = [];
  const params = [];

  const directMap = {
    experience: 'experience',
    licenseNumber: 'license_number',
    city: 'city',
    description: 'description',
    hourlyRate: 'hourly_rate',
    dailyRate: 'daily_rate',
    tripBaseRate: 'trip_base_rate',
    availabilityStatus: 'availability_status',
    verificationStatus: 'verification_status',
    rejectionReason: 'rejection_reason',
    averageRating: 'average_rating',
    totalReviews: 'total_reviews',
    totalTrips: 'total_trips',
  };

  for (const [key, col] of Object.entries(directMap)) {
    if (updates[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(key === 'licenseNumber' ? String(updates[key]).trim().toUpperCase() : updates[key]);
    }
  }

  const jsonMap = {
    serviceAreas: 'service_areas',
    languages: 'languages',
    transmissionTypes: 'transmission_types',
    specialties: 'specialties',
    blockedDates: 'blocked_dates',
    timeSlots: 'time_slots',
  };

  for (const [key, col] of Object.entries(jsonMap)) {
    if (updates[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(JSON.stringify(updates[key]));
    }
  }

  if (updates.licenseDocument) {
    const ld = updates.licenseDocument;
    if (ld.status !== undefined) {
      fields.push('license_doc_status = ?');
      params.push(ld.status);
    }
    if (ld.fileName !== undefined) {
      fields.push('license_doc_name = ?');
      params.push(ld.fileName);
    }
    if (ld.filePath !== undefined) {
      fields.push('license_doc_path = ?');
      params.push(ld.filePath);
    }
    if (ld.mimeType !== undefined) {
      fields.push('license_doc_mime = ?');
      params.push(ld.mimeType);
    }
    if (ld.fileData !== undefined) {
      fields.push('license_doc_data = ?');
      params.push(ld.fileData);
    }
    if (ld.uploadedAt !== undefined) {
      fields.push('license_doc_uploaded_at = ?');
      params.push(ld.uploadedAt);
    }
    if (ld.rejectionReason !== undefined) {
      fields.push('license_doc_rejection_reason = ?');
      params.push(ld.rejectionReason);
    }
  }

  if (updates.identityDocument) {
    const idoc = updates.identityDocument;
    if (idoc.status !== undefined) {
      fields.push('identity_doc_status = ?');
      params.push(idoc.status);
    }
    if (idoc.fileName !== undefined) {
      fields.push('identity_doc_name = ?');
      params.push(idoc.fileName);
    }
    if (idoc.filePath !== undefined) {
      fields.push('identity_doc_path = ?');
      params.push(idoc.filePath);
    }
    if (idoc.mimeType !== undefined) {
      fields.push('identity_doc_mime = ?');
      params.push(idoc.mimeType);
    }
    if (idoc.fileData !== undefined) {
      fields.push('identity_doc_data = ?');
      params.push(idoc.fileData);
    }
    if (idoc.uploadedAt !== undefined) {
      fields.push('identity_doc_uploaded_at = ?');
      params.push(idoc.uploadedAt);
    }
    if (idoc.rejectionReason !== undefined) {
      fields.push('identity_doc_rejection_reason = ?');
      params.push(idoc.rejectionReason);
    }
  }

  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE drivers SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function incrementTotalTrips(driverProfileId) {
  await query('UPDATE drivers SET total_trips = total_trips + 1 WHERE id = ?', [
    Number(driverProfileId),
  ]);
}

async function findDocumentBlob(id, docType) {
  const isIdentity = docType === 'identity';
  const rows = await query(
    `SELECT
      ${isIdentity ? 'identity_doc_name' : 'license_doc_name'} AS file_name,
      ${isIdentity ? 'identity_doc_path' : 'license_doc_path'} AS file_path,
      ${isIdentity ? 'identity_doc_mime' : 'license_doc_mime'} AS mime_type,
      ${isIdentity ? 'identity_doc_data' : 'license_doc_data'} AS file_data
     FROM drivers WHERE id = ? LIMIT 1`,
    [Number(id)]
  );
  if (!rows[0]) return null;
  return {
    fileName: rows[0].file_name || 'document',
    filePath: rows[0].file_path || '',
    mimeType: rows[0].mime_type || 'application/octet-stream',
    fileData: rows[0].file_data || null,
  };
}

module.exports = {
  findById,
  findByUserId,
  findByLicenseNumber,
  findByIdOrUserId,
  findDocumentBlob,
  create,
  findAll,
  updateById,
  incrementTotalTrips,
};
