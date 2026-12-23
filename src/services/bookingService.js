import api, { USE_MOCK_API } from './api';
import { getDb, pushNotification, updateDb } from './storageService';
import { calculateEstimatedCharge, getTimeSlotFromTime } from '../utils/formatters';
import {
  ensureCustomerDashboardSynced,
  ensureDriverDashboardSynced,
  liveStore,
  normalizeBooking,
} from './backendSync';

function resolveBookingMongoId(bookingId) {
  const lists = [
    liveStore.customerDashboard?.bookings,
    liveStore.driverDashboard?.bookings,
    liveStore.adminDashboard?.bookings,
  ];
  for (const list of lists) {
    const match = list?.find((b) => b.id === bookingId || b._id === bookingId);
    if (match?._id) return match._id;
  }
  return bookingId;
}

export async function createBooking(payload) {
  if (!USE_MOCK_API) {
    const res = await api.post('/bookings', {
      driverId: payload.driverId,
      vehicleId: payload.vehicleId,
      pickupLocation: payload.pickupLocation,
      destination: payload.destination,
      pickupCoords: payload.pickupCoords || null,
      destinationCoords: payload.destinationCoords || null,
      distance: payload.distance,
      travelDate: payload.pickupDate,
      pickupTime: payload.pickupTime,
      tripType: payload.tripType,
      estimatedDuration: payload.durationDays,
      specialInstructions: payload.additionalInstructions,
    });
    ensureCustomerDashboardSynced(true);
    return normalizeBooking(res.data?.booking);
  }

  let createdBooking = null;
  updateDb((draft) => {
    const customer = draft.customers.find((c) => c.id === payload.customerId);
    const driver = draft.drivers.find((d) => d.id === payload.driverId);
    const vehicle = draft.vehicles.find((v) => v.id === payload.vehicleId);

    if (!customer) throw new Error('Customer account not found.');
    if (!driver || driver.verificationStatus !== 'Approved') {
      throw new Error('Selected driver is not verified for bookings.');
    }
    if (!vehicle) throw new Error('Please select one of your saved vehicles.');

    const estimatedCharges = calculateEstimatedCharge({
      ratePerDay: driver.ratePerDay,
      ratePerTrip: driver.ratePerTrip,
      tripType: payload.tripType,
      durationDays: payload.durationDays,
    });

    const bookingId = `BK-${Math.floor(1020 + Math.random() * 8900)}`;
    createdBooking = {
      id: bookingId,
      customerId: customer.id,
      customerName: customer.name,
      driverId: driver.id,
      driverName: driver.name,
      vehicleId: vehicle.id,
      vehicleSummary: `${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber})`,
      pickupLocation: payload.pickupLocation.trim(),
      destination: payload.destination.trim(),
      pickupDate: payload.pickupDate,
      pickupTime: payload.pickupTime,
      timeSlot: getTimeSlotFromTime(payload.pickupTime),
      tripType: payload.tripType,
      durationDays: Number(payload.durationDays) || 1,
      estimatedCharges,
      additionalInstructions: payload.additionalInstructions?.trim() || '',
      status: 'Pending',
      rejectionReason: '',
      paymentStatus: 'Pending',
      createdAt: new Date().toISOString(),
      reviewed: false,
    };

    draft.bookings.unshift(createdBooking);

    draft.payments.unshift({
      id: `PAY-${Math.floor(5100 + Math.random() * 4800)}`,
      bookingId: createdBooking.id,
      customerId: customer.id,
      customerName: customer.name,
      driverId: driver.id,
      driverName: driver.name,
      amount: estimatedCharges,
      method: 'Pending',
      status: 'Pending',
      transactionDate: new Date().toISOString(),
    });

    pushNotification(draft, {
      userId: driver.id,
      role: 'driver',
      title: 'New Booking Request',
      message: `${customer.name} requested a ${payload.tripType} trip (${createdBooking.id}) for ${createdBooking.vehicleSummary} on ${payload.pickupDate}.`,
      type: 'booking',
    });

    pushNotification(draft, {
      userId: customer.id,
      role: 'customer',
      title: 'Booking Submitted (Pending)',
      message: `Your request ${createdBooking.id} with ${driver.name} is pending driver confirmation.`,
      type: 'booking',
    });

    return draft;
  });

  return createdBooking;
}

export async function respondToBooking({ bookingId, driverId, action, rejectionReason = '' }) {
  if (!USE_MOCK_API) {
    const mongoId = resolveBookingMongoId(bookingId);
    const endpoint =
      action === 'accept'
        ? `/drivers/bookings/${mongoId}/accept`
        : `/drivers/bookings/${mongoId}/reject`;
    const res = await api.patch(endpoint, { rejectionReason });
    ensureDriverDashboardSynced(true);
    return res.data?.booking;
  }

  let updated = null;
  updateDb((draft) => {
    const booking = draft.bookings.find((b) => b.id === bookingId && b.driverId === driverId);
    if (!booking) throw new Error('Booking request not found.');

    if (action === 'accept') {
      booking.status = 'Confirmed';
      booking.rejectionReason = '';
      pushNotification(draft, {
        userId: booking.customerId,
        role: 'customer',
        title: 'Booking Confirmed',
        message: `${booking.driverName} accepted your booking ${booking.id} for ${booking.pickupDate}.`,
        type: 'booking',
      });
    } else if (action === 'reject') {
      booking.status = 'Rejected';
      booking.rejectionReason = rejectionReason.trim() || 'Driver unavailable for this slot.';
      if (booking.paymentStatus === 'Paid') {
        booking.paymentStatus = 'Refunded';
        draft.payments = draft.payments.map((p) =>
          p.bookingId === booking.id ? { ...p, status: 'Refunded' } : p
        );
      }
      pushNotification(draft, {
        userId: booking.customerId,
        role: 'customer',
        title: 'Booking Rejected',
        message: `${booking.driverName} declined booking ${booking.id}. Reason: ${booking.rejectionReason}`,
        type: 'booking',
      });
    }
    updated = { ...booking };
    return draft;
  });

  return updated;
}

export async function updateTripStatus({ bookingId, driverId, nextStatus }) {
  if (!USE_MOCK_API) {
    const mongoId = resolveBookingMongoId(bookingId);
    const endpoint =
      nextStatus === 'Started'
        ? `/drivers/bookings/${mongoId}/start`
        : `/drivers/bookings/${mongoId}/complete`;
    const res = await api.patch(endpoint);
    ensureDriverDashboardSynced(true);
    return res.data?.booking;
  }

  let updated = null;
  updateDb((draft) => {
    const booking = draft.bookings.find((b) => b.id === bookingId && b.driverId === driverId);
    if (!booking) throw new Error('Booking not found.');

    const previousStatus = booking.status;
    booking.status = nextStatus;

    if (nextStatus === 'Completed' && previousStatus !== 'Completed') {
      draft.drivers = draft.drivers.map((d) =>
        d.id === driverId ? { ...d, completedTrips: (d.completedTrips || 0) + 1 } : d
      );
      if (booking.paymentStatus === 'Pending') {
        booking.paymentStatus = 'Paid';
        draft.payments = draft.payments.map((p) =>
          p.bookingId === booking.id
            ? { ...p, status: 'Paid', method: p.method === 'Pending' ? 'UPI' : p.method, transactionDate: new Date().toISOString() }
            : p
        );
      }
      pushNotification(draft, {
        userId: booking.customerId,
        role: 'customer',
        title: 'Trip Completed!',
        message: `Trip ${booking.id} with ${booking.driverName} is complete. Please rate your experience in Reviews.`,
        type: 'booking',
      });
    } else if (nextStatus === 'Started') {
      pushNotification(draft, {
        userId: booking.customerId,
        role: 'customer',
        title: 'Trip Started',
        message: `${booking.driverName} has started your trip ${booking.id}. Have a comfortable journey!`,
        type: 'booking',
      });
    }

    updated = { ...booking };
    return draft;
  });
  return updated;
}

export async function cancelCustomerBooking({ bookingId, customerId }) {
  if (!USE_MOCK_API) {
    const mongoId = resolveBookingMongoId(bookingId);
    const res = await api.patch(`/bookings/${mongoId}/cancel`);
    ensureCustomerDashboardSynced(true);
    return res.data?.booking;
  }

  let updated = null;
  updateDb((draft) => {
    const booking = draft.bookings.find((b) => b.id === bookingId && b.customerId === customerId);
    if (!booking) throw new Error('Booking not found.');
    if (!['Pending', 'Confirmed'].includes(booking.status)) {
      throw new Error('Only Pending or Confirmed bookings can be cancelled.');
    }

    booking.status = 'Cancelled';
    if (booking.paymentStatus === 'Paid') {
      booking.paymentStatus = 'Refunded';
      draft.payments = draft.payments.map((p) =>
        p.bookingId === booking.id ? { ...p, status: 'Refunded' } : p
      );
    }

    pushNotification(draft, {
      userId: booking.driverId,
      role: 'driver',
      title: 'Booking Cancelled by Customer',
      message: `${booking.customerName} cancelled booking ${booking.id} scheduled for ${booking.pickupDate}.`,
      type: 'booking',
    });
    pushNotification(draft, {
      userId: customerId,
      role: 'customer',
      title: 'Booking Cancelled',
      message: `Booking ${booking.id} has been cancelled.`,
      type: 'booking',
    });

    updated = { ...booking };
    return draft;
  });
  return updated;
}

export async function submitComplaint({ bookingId, reporterId, reporterName, reporterRole, subject, description, category }) {
  if (!USE_MOCK_API) {
    const mongoId = resolveBookingMongoId(bookingId);
    const res = await api.post('/customers/complaints', {
      bookingId: mongoId,
      subject,
      description,
      category,
    });
    return res.data?.complaint;
  }

  const complaint = {
    id: `CMP-${Math.floor(305 + Math.random() * 690)}`,
    bookingId: bookingId || 'General',
    reporterId,
    reporterName,
    reporterRole,
    subject: subject.trim(),
    description: description.trim(),
    category: category || 'Service',
    priority: 'Medium',
    status: 'Open',
    adminNotes: '',
    createdAt: new Date().toISOString(),
    resolvedAt: '',
  };
  updateDb((draft) => {
    draft.complaints.unshift(complaint);
    pushNotification(draft, {
      userId: 'admin-1',
      role: 'admin',
      title: 'New Support Complaint',
      message: `${reporterName} (${reporterRole}) raised complaint ${complaint.id}: ${complaint.subject}`,
      type: 'system',
    });
    return draft;
  });
  return complaint;
}

export function getBookingById(bookingId) {
  if (!USE_MOCK_API) {
    const lists = [
      liveStore.customerDashboard?.bookings,
      liveStore.driverDashboard?.bookings,
      liveStore.adminDashboard?.bookings,
    ];
    for (const list of lists) {
      const match = list?.find((b) => b.id === bookingId || b._id === bookingId);
      if (match) return match;
    }
    return null;
  }
  const db = getDb();
  return db.bookings.find((b) => b.id === bookingId) || null;
}
