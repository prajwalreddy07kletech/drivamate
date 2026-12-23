function parseJson(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    profileImage: row.profile_image || '',
    city: row.city || 'Mumbai',
    address: row.address || '',
    preferences: parseJson(row.preferences, {
      emailAlerts: true,
      smsAlerts: true,
      preferredTripType: 'outstation',
      emergencyContact: '',
    }),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDriverRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    user: row.user_name
      ? {
          id: row.user_id,
          _id: String(row.user_id),
          name: row.user_name,
          email: row.user_email,
          phone: row.user_phone,
          profileImage: row.user_profile_image || '',
          city: row.user_city || row.city,
          isActive: row.user_is_active !== undefined ? Boolean(row.user_is_active) : true,
          createdAt: row.user_created_at || row.created_at,
        }
      : String(row.user_id),
    userId: row.user_id,
    experience: Number(row.experience) || 0,
    licenseNumber: row.license_number,
    licenseDocument: {
      status: row.license_doc_status || 'not_submitted',
      fileName: row.license_doc_name || '',
      filePath: row.license_doc_path || '',
      mimeType: row.license_doc_mime || '',
      hasFile: Boolean(row.license_doc_has_data || row.license_doc_path),
      uploadedAt: row.license_doc_uploaded_at || null,
      rejectionReason: row.license_doc_rejection_reason || '',
    },
    identityDocument: {
      status: row.identity_doc_status || 'not_submitted',
      fileName: row.identity_doc_name || '',
      filePath: row.identity_doc_path || '',
      mimeType: row.identity_doc_mime || '',
      hasFile: Boolean(row.identity_doc_has_data || row.identity_doc_path),
      uploadedAt: row.identity_doc_uploaded_at || null,
      rejectionReason: row.identity_doc_rejection_reason || '',
    },
    city: row.city,
    serviceAreas: parseJson(row.service_areas, []),
    languages: parseJson(row.languages, ['English', 'Hindi']),
    transmissionTypes: parseJson(row.transmission_types, ['Manual', 'Automatic']),
    specialties: parseJson(row.specialties, []),
    description: row.description || '',
    hourlyRate: Number(row.hourly_rate) || 180,
    dailyRate: Number(row.daily_rate) || 1300,
    tripBaseRate: Number(row.trip_base_rate) || 850,
    availability: {
      status: row.availability_status || 'available',
      blockedDates: parseJson(row.blocked_dates, []),
      timeSlots: parseJson(row.time_slots, [
        'Morning (6 AM - 12 PM)',
        'Afternoon (12 PM - 6 PM)',
        'Evening (6 PM - 11 PM)',
        'Full Day (24 Hrs)',
      ]),
    },
    verificationStatus: row.verification_status || 'pending',
    rejectionReason: row.rejection_reason || '',
    averageRating: Number(row.average_rating) || 0,
    totalReviews: Number(row.total_reviews) || 0,
    totalTrips: Number(row.total_trips) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapVehicleRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    owner: String(row.owner_id),
    ownerId: row.owner_id,
    vehicleType: row.vehicle_type,
    brand: row.brand,
    model: row.model,
    registrationNumber: row.registration_number,
    fuelType: row.fuel_type,
    transmission: row.transmission || 'Manual',
    seatingCapacity: Number(row.seating_capacity) || 5,
    color: row.color || 'Metallic Silver',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBookingRow(row) {
  if (!row) return null;
  const fareBreakdown = parseJson(row.fare_breakdown, null);
  const coords = fareBreakdown?.coordinates || {};
  return {
    id: row.id,
    _id: String(row.id),
    bookingCode: row.booking_code,
    customer: row.customer_name
      ? {
          id: row.customer_id,
          _id: String(row.customer_id),
          name: row.customer_name,
          email: row.customer_email || '',
          phone: row.customer_phone || '',
        }
      : String(row.customer_id),
    driver: row.driver_name
      ? {
          id: row.driver_id,
          _id: String(row.driver_id),
          name: row.driver_name,
          email: row.driver_email || '',
          phone: row.driver_phone || '',
          city: row.driver_city || '',
          profileImage: row.driver_profile_image || '',
        }
      : String(row.driver_id),
    driverProfile: String(row.driver_profile_id),
    vehicle: row.vehicle_brand
      ? {
          id: row.vehicle_id,
          _id: String(row.vehicle_id),
          brand: row.vehicle_brand,
          model: row.vehicle_model,
          registrationNumber: row.vehicle_registration_number,
          vehicleType: row.vehicle_type,
          fuelType: row.vehicle_fuel_type,
          transmission: row.vehicle_transmission,
        }
      : String(row.vehicle_id),
    pickupLocation: row.pickup_location,
    destination: row.destination,
    pickupCoords: coords.pickup || null,
    destinationCoords: coords.destination || null,
    travelDate: row.travel_date,
    pickupTime: row.pickup_time,
    timeSlot: row.time_slot,
    tripType: row.trip_type,
    estimatedDuration: Number(row.estimated_duration) || 1,
    distance: Number(row.distance) || 50,
    specialInstructions: row.special_instructions || '',
    fare: Number(row.fare) || 0,
    fareBreakdown,
    bookingStatus: row.booking_status,
    rejectionReason: row.rejection_reason || '',
    paymentStatus: row.payment_status,
    isReviewed: Boolean(row.is_reviewed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapReviewRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    customer: row.customer_name
      ? { id: row.customer_id, _id: String(row.customer_id), name: row.customer_name, profileImage: row.customer_profile_image || '' }
      : String(row.customer_id),
    driver: row.driver_name
      ? { id: row.driver_id, _id: String(row.driver_id), name: row.driver_name }
      : String(row.driver_id),
    booking: row.booking_code
      ? { id: row.booking_id, _id: String(row.booking_id), bookingCode: row.booking_code, travelDate: row.booking_travel_date || '' }
      : String(row.booking_id),
    rating: Number(row.rating),
    comment: row.comment || '',
    createdAt: row.created_at,
  };
}

function mapPaymentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    booking: row.booking_code
      ? {
          id: row.booking_id,
          _id: String(row.booking_id),
          bookingCode: row.booking_code,
          destination: row.booking_destination || '',
          travelDate: row.booking_travel_date || '',
          bookingStatus: row.booking_status || '',
        }
      : String(row.booking_id),
    customer: row.customer_name
      ? { id: row.customer_id, _id: String(row.customer_id), name: row.customer_name }
      : String(row.customer_id),
    driver: row.driver_name
      ? { id: row.driver_id, _id: String(row.driver_id), name: row.driver_name }
      : String(row.driver_id),
    amount: Number(row.amount) || 0,
    paymentMethod: row.payment_method || 'Pending',
    transactionId: row.transaction_id,
    paymentStatus: row.payment_status,
    paymentDate: row.payment_date || row.created_at,
    createdAt: row.created_at,
  };
}

function mapNotificationRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    recipient: String(row.recipient_id),
    title: row.title,
    message: row.message,
    type: row.type,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function mapComplaintRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    _id: String(row.id),
    complaintCode: row.complaint_code,
    customer: row.customer_name
      ? { id: row.customer_id, _id: String(row.customer_id), name: row.customer_name, email: row.customer_email || '' }
      : String(row.customer_id),
    booking: row.booking_code
      ? { id: row.booking_id, _id: String(row.booking_id), bookingCode: row.booking_code }
      : row.booking_id
      ? String(row.booking_id)
      : null,
    category: row.category,
    priority: row.priority,
    subject: row.subject,
    description: row.description,
    status: row.status,
    adminResponse: row.admin_response || '',
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
  };
}

module.exports = {
  parseJson,
  mapUserRow,
  mapDriverRow,
  mapVehicleRow,
  mapBookingRow,
  mapReviewRow,
  mapPaymentRow,
  mapNotificationRow,
  mapComplaintRow,
};
