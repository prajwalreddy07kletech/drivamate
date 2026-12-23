const { query } = require('../config/db');
const { mapVehicleRow } = require('../utils/mappers');

async function findById(id) {
  const rows = await query('SELECT * FROM vehicles WHERE id = ? LIMIT 1', [Number(id)]);
  return mapVehicleRow(rows[0]);
}

async function findByOwner(ownerId) {
  const rows = await query('SELECT * FROM vehicles WHERE owner_id = ? ORDER BY created_at DESC', [
    Number(ownerId),
  ]);
  return rows.map(mapVehicleRow);
}

async function create({
  ownerId,
  vehicleType,
  brand,
  model,
  registrationNumber,
  fuelType,
  transmission = 'Manual',
  seatingCapacity = 5,
  color = 'Metallic Silver',
}) {
  const result = await query(
    `INSERT INTO vehicles (owner_id, vehicle_type, brand, model, registration_number, fuel_type, transmission, seating_capacity, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(ownerId),
      vehicleType,
      brand.trim(),
      model.trim(),
      String(registrationNumber).trim().toUpperCase(),
      fuelType,
      transmission || 'Manual',
      Number(seatingCapacity) || 5,
      color || 'Metallic Silver',
    ]
  );
  return findById(result.insertId);
}

async function updateById(id, updates) {
  const fields = [];
  const params = [];
  const map = {
    vehicleType: 'vehicle_type',
    brand: 'brand',
    model: 'model',
    registrationNumber: 'registration_number',
    fuelType: 'fuel_type',
    transmission: 'transmission',
    seatingCapacity: 'seating_capacity',
    color: 'color',
  };

  for (const [key, col] of Object.entries(map)) {
    if (updates[key] !== undefined) {
      fields.push(`${col} = ?`);
      params.push(
        key === 'registrationNumber'
          ? String(updates[key]).trim().toUpperCase()
          : updates[key]
      );
    }
  }

  if (fields.length === 0) return findById(id);

  params.push(Number(id));
  await query(`UPDATE vehicles SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function deleteById(id) {
  await query('DELETE FROM vehicles WHERE id = ?', [Number(id)]);
}

module.exports = {
  findById,
  findByOwner,
  create,
  updateById,
  deleteById,
};
