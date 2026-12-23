import React, { useState } from 'react';
import { Car, Edit3, Plus, Trash2, X } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDbSync } from '../../hooks/useDbSync';
import {
  addVehicle,
  deleteVehicle,
  getCustomerDashboardData,
  getCustomerSyncStatus,
  retryCustomerSync,
  updateVehicle,
} from '../../services/customerService';
import { validateRegistrationNumber } from '../../utils/validators';

const INITIAL_FORM = {
  brand: '',
  model: '',
  registrationNumber: '',
  vehicleType: 'Sedan',
  fuelType: 'Petrol',
  transmission: 'Manual',
  seatingCapacity: 5,
  color: '',
};

export default function MyVehiclesPage() {
  const { user } = useAuth();
  const toast = useToast();
  useDbSync();

  const dash = getCustomerDashboardData(user.id);
  const { vehicles } = dash;
  const syncState = getCustomerSyncStatus();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  if (!dash.customer && (syncState.loading || !syncState.hasLoaded)) {
    return <LoadingSpinner label="Loading your saved vehicles..." />;
  }

  if (!dash.customer && syncState.error) {
    return <ErrorBanner message={syncState.error} onRetry={retryCustomerSync} />;
  }

  const openAdd = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (vehicle) => {
    setEditingId(vehicle.id);
    setForm({
      brand: vehicle.brand,
      model: vehicle.model,
      registrationNumber: vehicle.registrationNumber,
      vehicleType: vehicle.vehicleType,
      fuelType: vehicle.fuelType,
      transmission: vehicle.transmission || 'Manual',
      seatingCapacity: vehicle.seatingCapacity,
      color: vehicle.color || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.brand.trim()) errs.brand = 'Vehicle brand is required.';
    if (!form.model.trim()) errs.model = 'Model is required.';
    if (!validateRegistrationNumber(form.registrationNumber)) {
      errs.registrationNumber = 'Enter a valid registration number (e.g., MH-02-AB-1234).';
    }
    if (Number(form.seatingCapacity) < 2 || Number(form.seatingCapacity) > 12) {
      errs.seatingCapacity = 'Seating capacity must be between 2 and 12.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      if (editingId) {
        await updateVehicle(editingId, form);
        toast.success('Vehicle details updated.');
      } else {
        await addVehicle(user.id, form);
        toast.success('Vehicle added to your garage.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not save vehicle.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteVehicle(deleteTarget.id);
      toast.info(`${deleteTarget.brand} ${deleteTarget.model} removed.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Could not remove vehicle.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-extrabold text-[#101B35]">My Vehicles</h1>
          <p className="text-sm text-[#778196] mt-0.5">
            Save your personal cars here so you can select one when booking a DriveMate driver.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF8A3D] hover:bg-[#F07120] text-white text-sm font-semibold shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title="No vehicles added yet"
          description="Add your sedan, SUV, hatchback, or EV so drivers know which vehicle they will be driving."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
            >
              Add Your First Vehicle
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#101B35] text-white flex items-center justify-center shrink-0">
                    <Car className="w-5 h-5 text-[#FF8A3D]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-slate-200 text-xs font-bold text-[#101B35]">
                    {v.registrationNumber}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#101B35] mt-4">
                  {v.brand} {v.model}
                </h3>
                <p className="text-xs text-[#778196] mt-1">{v.color || 'Standard Finish'}</p>

                <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-[#778196]">Type:</span>{' '}
                    <strong className="text-[#101B35]">{v.vehicleType}</strong>
                  </div>
                  <div>
                    <span className="text-[#778196]">Fuel:</span>{' '}
                    <strong className="text-[#101B35]">{v.fuelType}</strong>
                  </div>
                  <div>
                    <span className="text-[#778196]">Gearbox:</span>{' '}
                    <strong className="text-[#101B35]">{v.transmission || 'Manual'}</strong>
                  </div>
                  <div>
                    <span className="text-[#778196]">Seats:</span>{' '}
                    <strong className="text-[#101B35]">{v.seatingCapacity}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#101B35] hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(v)}
                  className="flex-1 py-2 rounded-xl bg-rose-50 text-xs font-semibold text-[#E34D59] hover:bg-rose-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#101B35]">
                {editingId ? 'Edit Vehicle' : 'Add Personal Vehicle'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#778196] hover:text-[#101B35]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Brand</label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="e.g., Hyundai"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  {errors.brand && <p className="text-xs text-[#E34D59] mt-1">{errors.brand}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Model</label>
                  <input
                    type="text"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="e.g., Creta SX"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  {errors.model && <p className="text-xs text-[#E34D59] mt-1">{errors.model}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    value={form.registrationNumber}
                    onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                    placeholder="MH-02-FQ-4821"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase"
                  />
                  {errors.registrationNumber && (
                    <p className="text-xs text-[#E34D59] mt-1">{errors.registrationNumber}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Color</label>
                  <input
                    type="text"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    placeholder="e.g., Pearl White"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Vehicle Type</label>
                  <select
                    value={form.vehicleType}
                    onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white"
                  >
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="Hatchback">Hatchback</option>
                    <option value="MPV">MPV</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Fuel Type</label>
                  <select
                    value={form.fuelType}
                    onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="CNG">CNG</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Transmission</label>
                  <select
                    value={form.transmission}
                    onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white"
                  >
                    <option value="Manual">Manual</option>
                    <option value="Automatic">Automatic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101B35] mb-1">Seats</label>
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={form.seatingCapacity}
                    onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-[#1B2430]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#101B35] text-white text-xs font-semibold cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Vehicle"
        message={`Remove ${deleteTarget?.brand} ${deleteTarget?.model} (${deleteTarget?.registrationNumber}) from your saved vehicles?`}
        confirmLabel="Delete Vehicle"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
