const express = require('express');
const router = express.Router();
const pool = require('../db/db');

// GET all cities
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM cities ORDER BY name ASC');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET city by coordinates (geolocation match)
router.post('/detect', async (req, res) => {
  const { lat, lng } = req.body;
  // Simple bounding box detection for major Indian cities
  const cityBounds = [
    { name: 'Mumbai', minLat: 18.87, maxLat: 19.28, minLng: 72.77, maxLng: 73.0 },
    { name: 'Delhi', minLat: 28.4, maxLat: 28.88, minLng: 76.84, maxLng: 77.35 },
    { name: 'Bengaluru', minLat: 12.83, maxLat: 13.14, minLng: 77.46, maxLng: 77.78 },
    { name: 'Hyderabad', minLat: 17.27, maxLat: 17.56, minLng: 78.3, maxLng: 78.62 },
    { name: 'Chennai', minLat: 12.9, maxLat: 13.23, minLng: 80.17, maxLng: 80.33 },
    { name: 'Pune', minLat: 18.42, maxLat: 18.63, minLng: 73.77, maxLng: 74.0 },
    { name: 'Jaipur', minLat: 26.78, maxLat: 27.02, minLng: 75.7, maxLng: 75.93 },
    { name: 'Ahmedabad', minLat: 22.97, maxLat: 23.13, minLng: 72.53, maxLng: 72.7 },
    { name: 'Kolkata', minLat: 22.46, maxLat: 22.65, minLng: 88.26, maxLng: 88.44 },
    { name: 'Goa', minLat: 14.89, maxLat: 15.78, minLng: 73.68, maxLng: 74.34 },
    { name: 'Chandigarh', minLat: 30.66, maxLat: 30.78, minLng: 76.7, maxLng: 76.86 },
    { name: 'Mysuru', minLat: 12.25, maxLat: 12.38, minLng: 76.6, maxLng: 76.75 },
    { name: 'Kochi', minLat: 9.88, maxLat: 10.08, minLng: 76.23, maxLng: 76.38 },
    { name: 'Manali', minLat: 32.2, maxLat: 32.28, minLng: 77.17, maxLng: 77.2 },
    { name: 'Rishikesh', minLat: 30.06, maxLat: 30.15, minLng: 78.27, maxLng: 78.35 },
  ];

  let detectedCity = null;
  for (const city of cityBounds) {
    if (lat >= city.minLat && lat <= city.maxLat && lng >= city.minLng && lng <= city.maxLng) {
      detectedCity = city.name;
      break;
    }
  }

  if (detectedCity) {
    const result = await pool.query('SELECT * FROM cities WHERE name = $1', [detectedCity]);
    if (result.rows.length > 0) {
      return res.json({ success: true, detected: true, city: result.rows[0] });
    }
  }

  res.json({ success: true, detected: false, message: 'City not in service area' });
});

module.exports = router;
