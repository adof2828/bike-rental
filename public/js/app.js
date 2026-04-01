/* ==========================================
   VELORIDE — FRONTEND APPLICATION
   ========================================== */

const API = '/api';

// ---- STATE ----
let state = {
  selectedCity: null,
  selectedCategory: '',
  bikes: [],
  cities: [],
  bookingModal: null,
  rideModal: null,
  activeTimer: null,
};

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  initBootstrapModals();
  loadCities();
  detectLocation();
});

function initBootstrapModals() {
  state.bookingModal = new bootstrap.Modal(document.getElementById('bookingModal'));
  state.rideModal = new bootstrap.Modal(document.getElementById('rideModal'));
}

// ---- TOAST ----
function showToast(message, type = 'info') {
  const toast = document.getElementById('toastEl');
  const body = document.getElementById('toastBody');
  body.textContent = message;
  toast.className = 'toast velo-toast align-items-center border-0';
  if (type === 'success') toast.style.borderLeft = '3px solid #22c55e';
  else if (type === 'error') toast.style.borderLeft = '3px solid #ef4444';
  else toast.style.borderLeft = '3px solid #ff6b00';
  const bsToast = new bootstrap.Toast(toast, { delay: 4000 });
  bsToast.show();
}

// ---- CITIES ----
async function loadCities() {
  try {
    const res = await fetch(`${API}/cities`);
    const data = await res.json();
    if (data.success) {
      state.cities = data.data;
      populateCitySelect(data.data);
    }
  } catch (e) {
    console.error('Failed to load cities:', e);
  }
}

function populateCitySelect(cities) {
  const sel = document.getElementById('citySelect');
  cities.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.name}, ${c.state}`;
    sel.appendChild(opt);
  });
}

function onCitySelect() {
  const sel = document.getElementById('citySelect');
  const cityId = sel.value;
  if (!cityId) return;
  const city = state.cities.find(c => c.id == cityId);
  if (city) {
    setCity(city);
  }
}

function setCity(city) {
  state.selectedCity = city;
  document.getElementById('detectedCity').textContent = `${city.name}, ${city.state}`;
  document.getElementById('bikeSectionTitle').textContent = `Rides in ${city.name}`;
  document.getElementById('bikeSectionCity').textContent = `Showing all available vehicles in ${city.name}`;
  loadBikes();
  scrollToBikes();
}

// ---- GEOLOCATION ----
async function detectLocation() {
  const cityEl = document.getElementById('detectedCity');
  const detectBtn = document.getElementById('detectBtn');

  if (!navigator.geolocation) {
    cityEl.textContent = 'Geolocation not supported';
    return;
  }

  cityEl.textContent = 'Detecting...';
  detectBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Detecting';
  detectBtn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude: lat, longitude: lng } = pos.coords;
        const res = await fetch(`${API}/cities/detect`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng })
        });
        const data = await res.json();

        detectBtn.innerHTML = '<i class="bi bi-crosshair2 me-1"></i> Detect';
        detectBtn.disabled = false;

        if (data.success && data.detected) {
          const city = data.city;
          cityEl.textContent = `${city.name}, ${city.state}`;
          // Sync the dropdown
          document.getElementById('citySelect').value = city.id;
          setCity(city);
          showToast(`📍 Location detected: ${city.name}`, 'success');
        } else {
          cityEl.textContent = 'Not in service area';
          showToast('Your area is not in our service zone yet. Please select a city manually.', 'error');
        }
      } catch (e) {
        detectBtn.innerHTML = '<i class="bi bi-crosshair2 me-1"></i> Detect';
        detectBtn.disabled = false;
        cityEl.textContent = 'Detection failed';
      }
    },
    (err) => {
      detectBtn.innerHTML = '<i class="bi bi-crosshair2 me-1"></i> Detect';
      detectBtn.disabled = false;
      cityEl.textContent = 'Permission denied';
      showToast('Please allow location access or select a city manually.', 'error');
    },
    { timeout: 8000, maximumAge: 300000 }
  );
}

// ---- LOAD BIKES ----
async function loadBikes() {
  if (!state.selectedCity) return;

  const grid = document.getElementById('bikesGrid');
  grid.innerHTML = `<div class="loading-spinner"><div class="spinner-ring"></div> Loading bikes...</div>`;

  try {
    let url = `${API}/bikes?city_id=${state.selectedCity.id}`;
    if (state.selectedCategory) url += `&category_id=${state.selectedCategory}`;

    const res = await fetch(url);
    const data = await res.json();

    if (!data.success) throw new Error('Failed to load');

    state.bikes = data.data;
    renderBikes(data.data);
    updateResultsSummary(data.data);
  } catch (e) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h4>Could not load bikes</h4><p>Please try again</p></div>`;
  }
}

function renderBikes(bikes) {
  const grid = document.getElementById('bikesGrid');
  document.getElementById('emptyState')?.remove();

  if (bikes.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><h4>No bikes found</h4><p>Try a different category or city</p></div>`;
    return;
  }

  const catEmoji = { 'Scooter': '🛵', 'Normal Bike': '🏍️', 'Mountain Bike': '🚵' };
  const delay_step = 0.06;

  grid.innerHTML = bikes.map((bike, i) => {
    const emoji = catEmoji[bike.category_name] || '🚲';
    const isAvailable = bike.status === 'available';
    return `
    <div class="bike-card ${!isAvailable ? 'rented' : ''}" style="animation-delay:${i * delay_step}s">
      <div class="bike-card-header">
        <span class="bike-emoji">${emoji}</span>
        <div class="bike-cat-badge">${emoji} ${bike.category_name}</div>
        <span class="status-badge ${isAvailable ? 'status-available' : 'status-rented'}">
          ${isAvailable ? '✓ Available' : '✗ In Use'}
        </span>
      </div>
      <div class="bike-card-body">
        <div class="bike-name">${bike.name}</div>
        <div class="bike-desc">${bike.description || 'Great ride for the city'}</div>
        <div class="bike-footer">
          <div class="bike-price">
            <span class="price-amount">₹${parseFloat(bike.price_per_hour).toFixed(0)}</span>
            <span class="price-unit">per hour</span>
          </div>
          ${isAvailable
            ? `<button class="btn-book" onclick="openBookingModal(${bike.id})">Book Now</button>`
            : `<span class="btn-unavailable">Not Available</span>`
          }
        </div>
      </div>
    </div>`;
  }).join('');
}

function updateResultsSummary(bikes) {
  const available = bikes.filter(b => b.status === 'available').length;
  const total = bikes.length;
  document.getElementById('resultsSummary').textContent = `${available} of ${total} available`;
}

// ---- CATEGORY FILTER ----
function filterCategory(btn, catId) {
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  state.selectedCategory = catId;
  loadBikes();
}

// ---- BOOKING MODAL ----
function openBookingModal(bikeId) {
  const bike = state.bikes.find(b => b.id === bikeId);
  if (!bike) return;

  const modal = document.getElementById('bookingModal');
  modal.querySelector('.modal-title').textContent = 'Book Your Ride';
  modal.querySelector('.modal-subtitle').textContent = `${bike.name} — ₹${parseFloat(bike.price_per_hour).toFixed(0)}/hr`;

  document.getElementById('bookingModalBody').innerHTML = `
    <div class="booking-summary mb-4">
      <div class="summary-row">
        <span class="summary-label">Vehicle</span>
        <span class="summary-value">${bike.name}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Type</span>
        <span class="summary-value">${bike.category_name}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">City</span>
        <span class="summary-value">${state.selectedCity.name}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Rate</span>
        <span class="summary-value accent">₹${parseFloat(bike.price_per_hour).toFixed(0)} / hour</span>
      </div>
    </div>

    <div class="velo-form-group">
      <label class="velo-label">Full Name</label>
      <input class="velo-input" id="custName" type="text" placeholder="e.g. Rahul Sharma" maxlength="100" />
    </div>
    <div class="velo-form-group">
      <label class="velo-label">Mobile Number</label>
      <div class="input-group">
        <span style="background:var(--bg-elevated);border:1px solid var(--border);border-right:none;border-radius:10px 0 0 10px;padding:12px 14px;color:var(--text-secondary);font-size:0.9rem;">+91</span>
        <input class="velo-input" id="custPhone" type="tel" placeholder="9876543210" maxlength="10" pattern="[0-9]{10}" style="border-radius:0 10px 10px 0;border-left:none;" />
      </div>
    </div>

    <div id="bookingError"></div>

    <button class="btn btn-accent w-100 mt-2 py-3" style="font-size:1rem;border-radius:12px;" onclick="confirmBooking(${bikeId})">
      <i class="bi bi-check2-circle me-2"></i> Confirm Booking
    </button>
    <p style="color:var(--text-muted);font-size:0.75rem;text-align:center;margin-top:10px;">
      You'll receive a code to start your ride. Pay only for time used.
    </p>
  `;

  state.bookingModal.show();
}

async function confirmBooking(bikeId) {
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const errEl = document.getElementById('bookingError');

  if (!name || name.length < 2) {
    errEl.innerHTML = `<div class="error-message">Please enter your full name</div>`;
    return;
  }
  if (!/^[0-9]{10}$/.test(phone)) {
    errEl.innerHTML = `<div class="error-message">Please enter a valid 10-digit mobile number</div>`;
    return;
  }

  const btn = document.querySelector('#bookingModalBody .btn-accent');
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> Booking...';
  btn.disabled = true;
  errEl.innerHTML = '';

  try {
    const res = await fetch(`${API}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bike_id: bikeId,
        customer_name: name,
        customer_phone: `+91${phone}`,
        city_id: state.selectedCity.id
      })
    });
    const data = await res.json();

    if (!data.success) {
      errEl.innerHTML = `<div class="error-message">${data.message}</div>`;
      btn.innerHTML = '<i class="bi bi-check2-circle me-2"></i> Confirm Booking';
      btn.disabled = false;
      return;
    }

    // Show success with code
    showBookingSuccess(data.data);
    // Refresh bike list
    loadBikes();

  } catch (e) {
    errEl.innerHTML = `<div class="error-message">Something went wrong. Please try again.</div>`;
    btn.innerHTML = '<i class="bi bi-check2-circle me-2"></i> Confirm Booking';
    btn.disabled = false;
  }
}

function showBookingSuccess(booking) {
  document.getElementById('bookingModalBody').innerHTML = `
    <div style="text-align:center;padding:10px 0;">
      <div class="success-icon">🎉</div>
      <h4 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);margin-bottom:6px;">
        Booking Confirmed!
      </h4>
      <p style="color:var(--text-muted);font-size:0.875rem;margin-bottom:20px;">
        Show this code at the station to pick up your ${booking.bike_name}
      </p>

      <div class="booking-code-display">
        <div class="booking-code-label">Your Booking Code</div>
        <div class="booking-code-value">${booking.booking_code}</div>
        <div class="booking-code-hint">📱 Screenshot or note this code</div>
      </div>

      <div class="booking-summary mt-3">
        <div class="summary-row">
          <span class="summary-label">Name</span>
          <span class="summary-value">${booking.customer_name}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Vehicle</span>
          <span class="summary-value">${booking.bike_name}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Rate</span>
          <span class="summary-value accent">₹${parseFloat(booking.price_per_hour).toFixed(0)}/hr</span>
        </div>
      </div>

      <div style="background:rgba(255,107,0,0.07);border:1px solid var(--accent-border);border-radius:12px;padding:14px;margin-top:16px;font-size:0.82rem;color:var(--text-secondary);text-align:left;">
        <strong style="color:var(--accent-warm);">How to ride:</strong>
        <ol style="margin:8px 0 0 16px;padding:0;">
          <li>Go to the VeloRide station in ${booking.city_name || 'your city'}</li>
          <li>Click <strong>Start Ride</strong> in the navbar and enter your code</li>
          <li>Collect your bike — timer starts now</li>
          <li>When done, return bike & click <strong>Return Bike</strong></li>
          <li>Pay your bill — only for time used!</li>
        </ol>
      </div>

      <button class="btn btn-accent w-100 mt-4" onclick="document.getElementById('bookingModal').querySelector('[data-bs-dismiss]').click()">
        Done <i class="bi bi-check ms-2"></i>
      </button>
    </div>
  `;
  document.querySelector('#bookingModal .modal-subtitle').textContent = '';
}

// ---- RIDE ACTIONS (Start/End/Status) ----
function openRideModal(action) {
  const modal = document.getElementById('rideModal');
  const title = document.getElementById('rideModalTitle');
  const body = document.getElementById('rideModalBody');

  // Clear timer if any
  if (state.activeTimer) {
    clearInterval(state.activeTimer);
    state.activeTimer = null;
  }

  if (action === 'start') {
    title.textContent = '🏍️ Start Your Ride';
    body.innerHTML = rideCodeInputUI('start', 'Start Ride', 'Enter your booking code to begin your ride. Timer starts immediately.');
  } else if (action === 'end') {
    title.textContent = '🔑 Return Bike';
    body.innerHTML = rideCodeInputUI('end', 'Return & Pay', 'Enter your code to end your ride and see your final bill.');
  } else if (action === 'status') {
    title.textContent = '📋 Booking Status';
    body.innerHTML = rideCodeInputUI('status', 'Check Status', 'Enter your booking code to check ride status and elapsed time.');
  }

  state.rideModal.show();
}

function rideCodeInputUI(action, btnLabel, hint) {
  return `
    <p style="color:var(--text-muted);font-size:0.875rem;margin-bottom:20px;">${hint}</p>
    <div class="velo-form-group">
      <label class="velo-label">Booking Code</label>
      <input class="velo-input code-input-big" id="rideCode" type="text"
        placeholder="BRXXXXXX" maxlength="8"
        oninput="this.value = this.value.toUpperCase()"
        onkeydown="if(event.key==='Enter') submitRideAction('${action}')"
      />
    </div>
    <div id="rideError"></div>
    <div id="rideResult"></div>
    <button class="btn btn-accent w-100 mt-3 py-3" style="font-size:1rem;border-radius:12px;" onclick="submitRideAction('${action}')">
      ${btnLabel} <i class="bi bi-arrow-right ms-2"></i>
    </button>
  `;
}

async function submitRideAction(action) {
  const code = document.getElementById('rideCode').value.trim().toUpperCase();
  const errEl = document.getElementById('rideError');
  const resultEl = document.getElementById('rideResult');

  if (!code || code.length < 6) {
    errEl.innerHTML = `<div class="error-message">Please enter a valid booking code</div>`;
    return;
  }

  const btn = document.querySelector('#rideModalBody .btn-accent');
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span> Processing...';
  btn.disabled = true;
  errEl.innerHTML = '';
  resultEl.innerHTML = '';

  try {
    let url, method, bodyData;

    if (action === 'start') {
      url = `${API}/bookings/start`;
      method = 'POST';
      bodyData = { booking_code: code };
    } else if (action === 'end') {
      url = `${API}/bookings/end`;
      method = 'POST';
      bodyData = { booking_code: code };
    } else {
      url = `${API}/bookings/status/${code}`;
      method = 'GET';
    }

    const res = await fetch(url, {
      method,
      headers: method !== 'GET' ? { 'Content-Type': 'application/json' } : {},
      body: method !== 'GET' ? JSON.stringify(bodyData) : undefined,
    });
    const data = await res.json();

    if (!data.success) {
      errEl.innerHTML = `<div class="error-message">${data.message}</div>`;
      btn.innerHTML = 'Try Again <i class="bi bi-arrow-right ms-2"></i>';
      btn.disabled = false;
      return;
    }

    btn.style.display = 'none';

    if (action === 'start') {
      showStartSuccess(data.data, data.already_active);
    } else if (action === 'end') {
      showEndSuccess(data.data);
      loadBikes(); // refresh availability
    } else {
      showStatusResult(data.data);
    }

  } catch (e) {
    errEl.innerHTML = `<div class="error-message">Connection error. Please try again.</div>`;
    btn.innerHTML = 'Try Again <i class="bi bi-arrow-right ms-2"></i>';
    btn.disabled = false;
  }
}

function showStartSuccess(d, alreadyActive) {
  const startTime = new Date(d.start_time);
  const resultEl = document.getElementById('rideResult');

  resultEl.innerHTML = `
    <div style="text-align:center;margin-top:10px;">
      <div class="success-icon">${alreadyActive ? '⏱️' : '🚀'}</div>
      <h5 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);margin-bottom:4px;">
        ${alreadyActive ? 'Ride In Progress' : 'Ride Started!'}
      </h5>
      <p style="color:var(--text-muted);font-size:0.82rem;margin-bottom:16px;">
        ${d.bike_name} · ₹${parseFloat(d.price_per_hour).toFixed(0)}/hr
      </p>
      <div class="timer-card">
        <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:1.5px;color:var(--text-muted);margin-bottom:8px;">Time Elapsed</div>
        <div class="timer-display" id="liveTimer">00:00:00</div>
        <div style="font-size:0.75rem;color:var(--text-muted);margin-top:8px;">
          Started: ${startTime.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}
        </div>
      </div>
      <p style="color:var(--text-muted);font-size:0.8rem;margin-top:14px;">
        Return the bike and click <strong style="color:var(--accent-warm);">Return Bike</strong> to end your ride
      </p>
    </div>
  `;

  // Start live timer
  if (state.activeTimer) clearInterval(state.activeTimer);
  state.activeTimer = setInterval(() => {
    const el = document.getElementById('liveTimer');
    if (!el) { clearInterval(state.activeTimer); return; }
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const h = Math.floor(elapsed / 3600).toString().padStart(2, '0');
    const m = Math.floor((elapsed % 3600) / 60).toString().padStart(2, '0');
    const s = (elapsed % 60).toString().padStart(2, '0');
    el.textContent = `${h}:${m}:${s}`;
  }, 1000);

  // Clear timer when modal closes
  document.getElementById('rideModal').addEventListener('hide.bs.modal', () => {
    if (state.activeTimer) { clearInterval(state.activeTimer); state.activeTimer = null; }
  }, { once: true });
}

function showEndSuccess(d) {
  const resultEl = document.getElementById('rideResult');
  resultEl.innerHTML = `
    <div style="text-align:center;margin-top:10px;">
      <div class="success-icon">✅</div>
      <h5 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);margin-bottom:4px;">
        Ride Completed!
      </h5>
      <p style="color:var(--text-muted);font-size:0.82rem;margin-bottom:16px;">Thank you for riding with VeloRide</p>

      <div class="bill-card">
        <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:1.5px;color:var(--text-muted);">Total Amount</div>
        <div class="bill-amount">₹${d.total_amount}</div>
        <div class="bill-duration">${d.hours_display} · ${d.bike_name}</div>
        <div class="bill-detail-row">
          <span>Start Time</span>
          <span>${new Date(d.start_time).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}</span>
        </div>
        <div class="bill-detail-row">
          <span>End Time</span>
          <span>${new Date(d.end_time).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})}</span>
        </div>
        <div class="bill-detail-row">
          <span>Duration</span>
          <span>${d.hours_display}</span>
        </div>
        <div class="bill-detail-row">
          <span>Rate</span>
          <span>₹${parseFloat(d.price_per_hour).toFixed(0)}/hr</span>
        </div>
        <div class="bill-detail-row" style="border-top:2px solid var(--accent-border);margin-top:4px;padding-top:12px;">
          <span style="color:var(--accent-warm);font-weight:700;">Total Payable</span>
          <span style="color:var(--accent);font-weight:800;font-family:var(--font-display);font-size:1.2rem;">₹${d.total_amount}</span>
        </div>
      </div>

      <p style="color:var(--text-muted);font-size:0.78rem;margin-top:14px;">
        Please pay ₹${d.total_amount} to the station attendant. UPI/Cash accepted.
      </p>
    </div>
  `;
  showToast(`Ride completed! Total: ₹${d.total_amount}`, 'success');
}

function showStatusResult(d) {
  const resultEl = document.getElementById('rideResult');
  const statusColors = {
    confirmed: 'var(--warning)',
    active: 'var(--success)',
    completed: 'var(--text-secondary)',
    cancelled: 'var(--danger)'
  };
  const statusLabels = {
    confirmed: '⏳ Confirmed — Not yet started',
    active: '🏍️ Ride in Progress',
    completed: '✅ Completed',
    cancelled: '❌ Cancelled'
  };

  let extraInfo = '';
  if (d.status === 'active' && d.elapsed_minutes !== null) {
    const h = Math.floor(d.elapsed_minutes / 60);
    const m = d.elapsed_minutes % 60;
    const estCost = Math.ceil((d.elapsed_minutes / 60) * parseFloat(d.price_per_hour));
    extraInfo = `
      <div class="timer-card mt-3">
        <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">Elapsed Time</div>
        <div style="font-family:var(--font-display);font-size:2rem;font-weight:800;color:var(--success);">
          ${h > 0 ? `${h}h ` : ''}${m}m
        </div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin-top:4px;">
          Estimated cost so far: <strong style="color:var(--accent);">₹${estCost}</strong>
        </div>
      </div>`;
  }

  if (d.status === 'completed') {
    extraInfo = `
      <div class="bill-card mt-3">
        <div style="font-size:0.75rem;color:var(--text-muted);">Final Amount Paid</div>
        <div class="bill-amount">₹${d.total_amount}</div>
        <div class="bill-duration">${d.bike_name}</div>
      </div>`;
  }

  resultEl.innerHTML = `
    <div style="margin-top:10px;">
      <div class="booking-summary">
        <div class="summary-row">
          <span class="summary-label">Code</span>
          <span class="summary-value" style="font-family:var(--font-display);letter-spacing:2px;">${d.booking_code}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Customer</span>
          <span class="summary-value">${d.customer_name}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Vehicle</span>
          <span class="summary-value">${d.bike_name}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">City</span>
          <span class="summary-value">${d.city_name}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Status</span>
          <span class="summary-value" style="color:${statusColors[d.status]}">${statusLabels[d.status] || d.status}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Rate</span>
          <span class="summary-value accent">₹${parseFloat(d.price_per_hour).toFixed(0)}/hr</span>
        </div>
      </div>
      ${extraInfo}
    </div>
  `;
}

// ---- SCROLL ----
function scrollToBikes() {
  document.getElementById('bikes').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
