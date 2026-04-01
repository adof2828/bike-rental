const express = require('express');
const router = express.Router();
const pool = require('../db/db');
const { v4: uuidv4 } = require('uuid');

// Generate a unique 8-character booking code
function generateBookingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'BR';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// POST - Create a new booking
router.post('/', async (req, res) => {
  const { bike_id, customer_name, customer_phone, city_id } = req.body;

  if (!bike_id || !customer_name || !customer_phone || !city_id) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check bike availability
    const bikeCheck = await client.query(
      'SELECT * FROM bikes WHERE id = $1 FOR UPDATE',
      [bike_id]
    );

    if (bikeCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Bike not found' });
    }

    if (bikeCheck.rows[0].status !== 'available') {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'Bike is not available' });
    }

    // Generate unique booking code
    let bookingCode;
    let isUnique = false;
    while (!isUnique) {
      bookingCode = generateBookingCode();
      const existing = await client.query(
        'SELECT id FROM bookings WHERE booking_code = $1', [bookingCode]
      );
      if (existing.rows.length === 0) isUnique = true;
    }

    // Create booking
    const booking = await client.query(
      `INSERT INTO bookings (booking_code, bike_id, customer_name, customer_phone, city_id, status)
       VALUES ($1, $2, $3, $4, $5, 'confirmed')
       RETURNING *`,
      [bookingCode, bike_id, customer_name, customer_phone, city_id]
    );

    // Mark bike as rented
    await client.query(
      'UPDATE bikes SET status = $1 WHERE id = $2',
      ['rented', bike_id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Booking confirmed!',
      data: {
        booking_code: bookingCode,
        bike_name: bikeCheck.rows[0].name,
        price_per_hour: bikeCheck.rows[0].price_per_hour,
        customer_name,
        booking_id: booking.rows[0].id
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ success: false, message: 'Booking failed. Please try again.' });
  } finally {
    client.release();
  }
});

// POST - Start ride (enter booking code to begin timer)
router.post('/start', async (req, res) => {
  const { booking_code } = req.body;

  if (!booking_code) {
    return res.status(400).json({ success: false, message: 'Booking code is required' });
  }

  try {
    const booking = await pool.query(
      `SELECT bk.*, b.name AS bike_name, b.price_per_hour, c.name AS city_name
       FROM bookings bk
       JOIN bikes b ON bk.bike_id = b.id
       JOIN cities c ON bk.city_id = c.id
       WHERE bk.booking_code = $1`,
      [booking_code.toUpperCase()]
    );

    if (booking.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invalid booking code' });
    }

    const bk = booking.rows[0];

    if (bk.status === 'active') {
      return res.json({
        success: true,
        already_active: true,
        message: 'Ride already in progress',
        data: {
          booking_code: bk.booking_code,
          bike_name: bk.bike_name,
          customer_name: bk.customer_name,
          start_time: bk.start_time,
          price_per_hour: bk.price_per_hour,
          elapsed_minutes: Math.floor((Date.now() - new Date(bk.start_time)) / 60000)
        }
      });
    }

    if (bk.status !== 'confirmed') {
      return res.status(400).json({ success: false, message: `Ride status is: ${bk.status}` });
    }

    // Start the ride
    const startTime = new Date();
    await pool.query(
      `UPDATE bookings SET status = 'active', start_time = $1 WHERE booking_code = $2`,
      [startTime, booking_code.toUpperCase()]
    );

    res.json({
      success: true,
      message: '🏍️ Ride started! Enjoy your journey.',
      data: {
        booking_code: bk.booking_code,
        bike_name: bk.bike_name,
        customer_name: bk.customer_name,
        start_time: startTime,
        price_per_hour: bk.price_per_hour,
        city_name: bk.city_name
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST - End ride (return bike and calculate bill)
router.post('/end', async (req, res) => {
  const { booking_code } = req.body;

  if (!booking_code) {
    return res.status(400).json({ success: false, message: 'Booking code is required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const booking = await client.query(
      `SELECT bk.*, b.name AS bike_name, b.price_per_hour, b.id AS bike_db_id
       FROM bookings bk
       JOIN bikes b ON bk.bike_id = b.id
       WHERE bk.booking_code = $1 FOR UPDATE`,
      [booking_code.toUpperCase()]
    );

    if (booking.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Invalid booking code' });
    }

    const bk = booking.rows[0];

    if (bk.status !== 'active') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: bk.status === 'completed'
          ? 'This ride has already been completed'
          : 'Ride has not been started yet. Please use the start code first.'
      });
    }

    const endTime = new Date();
    const startTime = new Date(bk.start_time);
    const diffMs = endTime - startTime;
    const diffHours = diffMs / (1000 * 60 * 60);
    const totalHours = Math.max(diffHours, 1/12); // Minimum 5 minutes billing
    const totalAmount = Math.ceil(totalHours * parseFloat(bk.price_per_hour));
    const totalMinutes = Math.floor(diffMs / 60000);

    // Update booking
    await client.query(
      `UPDATE bookings 
       SET status = 'completed', end_time = $1, total_hours = $2, total_amount = $3
       WHERE booking_code = $4`,
      [endTime, totalHours.toFixed(4), totalAmount, booking_code.toUpperCase()]
    );

    // Free up the bike
    await client.query(
      'UPDATE bikes SET status = $1 WHERE id = $2',
      ['available', bk.bike_db_id]
    );

    await client.query('COMMIT');

    res.json({
      success: true,
      message: '✅ Ride completed! Thank you.',
      data: {
        booking_code: bk.booking_code,
        bike_name: bk.bike_name,
        customer_name: bk.customer_name,
        start_time: startTime,
        end_time: endTime,
        total_minutes: totalMinutes,
        total_hours: totalHours.toFixed(2),
        price_per_hour: bk.price_per_hour,
        total_amount: totalAmount,
        hours_display: `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
      }
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  } finally {
    client.release();
  }
});

// GET - Check booking status
router.get('/status/:code', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT bk.*, b.name AS bike_name, b.price_per_hour, bc.name AS category, c.name AS city_name
       FROM bookings bk
       JOIN bikes b ON bk.bike_id = b.id
       JOIN bike_categories bc ON b.category_id = bc.id
       JOIN cities c ON bk.city_id = c.id
       WHERE bk.booking_code = $1`,
      [req.params.code.toUpperCase()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const bk = result.rows[0];
    let elapsed = null;
    if (bk.status === 'active' && bk.start_time) {
      elapsed = Math.floor((Date.now() - new Date(bk.start_time)) / 60000);
    }

    res.json({ success: true, data: { ...bk, elapsed_minutes: elapsed } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
