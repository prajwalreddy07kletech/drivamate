const express = require('express');
const locationController = require('../controllers/locationController');

const router = express.Router();

// Public location autocomplete & reverse geocoding (used on home search & customer booking form)
router.get('/search', locationController.searchLocations);
router.get('/reverse', locationController.reverseGeocode);

module.exports = router;
