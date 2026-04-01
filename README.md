# 🏍️ VeloRide — Bike Rental System for India

A full-stack bike rental platform with auto location detection, real-time bike availability, booking codes, and time-based billing.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5.3, Vanilla JS |
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| Fonts | Google Fonts (Syne + DM Sans) |

---

## 📁 Project Structure

```
bike-rental/
├── server.js           # Express entry point
├── package.json
├── .env.example        # Copy to .env and fill in details
├── db/
│   ├── db.js          # PostgreSQL connection pool
│   └── schema.sql     # Database schema + seed data
├── routes/
│   ├── cities.js      # City APIs + geolocation detection
│   ├── bikes.js       # Bike listing APIs
│   └── bookings.js    # Booking + ride start/end APIs
└── public/
    ├── index.html     # Main page
    ├── css/style.css  # Complete styling
    └── js/app.js      # Frontend logic
```

---

## ⚡ Quick Setup

### 1. PostgreSQL Setup
```sql
-- In psql or pgAdmin:
CREATE DATABASE bike_rental;
\c bike_rental
\i db/schema.sql
```

### 2. Environment Config
```bash
cp .env.example .env
# Edit .env with your DB credentials
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Start Server
```bash
npm start
# or for development:
npm run dev
```

### 5. Open Browser
```
http://localhost:3000
```

---

## 🌐 API Endpoints

### Cities
| Method | Route | Description |
|---|---|---|
| GET | `/api/cities` | List all cities |
| POST | `/api/cities/detect` | Detect city from GPS coords `{lat, lng}` |

### Bikes
| Method | Route | Description |
|---|---|---|
| GET | `/api/bikes` | List bikes (query: `city_id`, `category_id`) |
| GET | `/api/bikes/categories` | List bike categories |
| GET | `/api/bikes/:id` | Get single bike |

### Bookings
| Method | Route | Description |
|---|---|---|
| POST | `/api/bookings` | Create booking `{bike_id, customer_name, customer_phone, city_id}` |
| POST | `/api/bookings/start` | Start ride `{booking_code}` |
| POST | `/api/bookings/end` | End ride + calculate bill `{booking_code}` |
| GET | `/api/bookings/status/:code` | Check booking status |

---

## 🔄 Booking Flow

```
1. User visits site → Location auto-detected OR manually selected
2. Browse bikes by city + category → Available / In Use shown
3. Click "Book Now" → Enter name + phone → Get 8-char booking code (e.g. BRXY34AB)
4. Go to station → Click "Start Ride" → Enter code → Timer begins
5. Ride!
6. Return bike → Click "Return Bike" → Enter code → Bill calculated
7. Pay amount shown (time × rate per hour)
```

---

## 🌆 Supported Cities (Seeded)

Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Pune, Jaipur, Ahmedabad, Kolkata, **Goa**, Chandigarh, Mysuru, Kochi, **Manali**, Rishikesh

---

## 🚲 Bike Categories & Pricing (per city)

| Category | Examples | Rate |
|---|---|---|
| 🛵 Scooter | Honda Activa, TVS Jupiter, Ola S1 | ₹70–₹110/hr |
| 🏍️ Normal Bike | Hero Splendor, Bajaj Pulsar, Royal Enfield | ₹50–₹170/hr |
| 🚵 Mountain Bike | RE Himalayan, KTM 390, Hero XPulse | ₹130–₹280/hr |

---

## 🔧 Production Notes

- Add proper authentication (JWT) for admin panel
- Integrate Razorpay/Paytm for online payments
- Add SMS notifications via Twilio/MSG91 for booking codes
- Add rate limiting with `express-rate-limit`
- Use `helmet.js` for security headers
- Deploy on AWS/Railway/Render with managed PostgreSQL

---

## 📄 License
MIT — Built for India 🇮🇳
