const express = require('express');
const router = express.Router();
const pool = require('../db/db');

// GET bikes by city with optional category filter
router.get('/', async (req, res) => {
  try {
    const { city_id, category_id } = req.query;
    let query = `
      SELECT 
        b.id, b.name, b.price_per_hour, b.status, b.description, b.image_url,
        bc.name AS category_name, bc.icon AS category_icon,
        c.name AS city_name
      FROM bikes b
      JOIN bike_categories bc ON b.category_id = bc.id
      JOIN cities c ON b.city_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (city_id) {
      params.push(city_id);
      query += ` AND b.city_id = $${params.length}`;
    }
    if (category_id) {
      params.push(category_id);
      query += ` AND b.category_id = $${params.length}`;
    }
    query += ' ORDER BY bc.name, b.price_per_hour ASC';

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET bike categories
router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bike_categories ORDER BY id');
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET single bike
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT b.*, bc.name AS category_name, c.name AS city_name
      FROM bikes b
      JOIN bike_categories bc ON b.category_id = bc.id
      JOIN cities c ON b.city_id = c.id
      WHERE b.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Bike not found' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
