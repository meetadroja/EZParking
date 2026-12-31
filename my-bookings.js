// My Bookings JS - Handles auth, fetch history, render table, receipts
// Compatible with script.js (reuses getUser(), generateReceiptPDF(), BASE_URL)

// BASE_URL from script.js
// const BASE_URL = "http://localhost:5000"; // Removed duplicate declaration

document.addEventListener('DOMContentLoaded', function() {
  // Auth forms (reuse logic from script.js)
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');
  
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // Update navbar and load bookings
  updateNavbar();
  
  // Auto-load bookings if logged in
  const user = getUser();
  if (user) {
    loadMyBookings();
  }
});

async function loadMyBookings() {
  const token = localStorage.getItem('token');
  if (!token) {
    showLoginPrompt();
    return;
  }
  
  const loadingEl = document.getElementById('bookings-loading');
  const errorEl = document.getElementById('bookings-error');
  const tableEl = document.getElementById('bookings-table');
  const noBookingsEl = document.getElementById('no-bookings');
  
  try {
    loadingEl.classList.remove('d-none');
    tableEl.classList.add('d-none');
    noBookingsEl.classList.add('d-none');
    errorEl.classList.add('d-none');
    
    const res = await fetch(`${BASE_URL}/api/bookings/history`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
      throw new Error(await res.text());
    }
    
    const bookings = await res.json();
    loadingEl.classList.add('d-none');
    
    if (bookings.length === 0) {
      noBookingsEl.classList.remove('d-none');
      return;
    }
    
    renderBookings(bookings);
    tableEl.classList.remove('d-none');
    
  } catch (err) {
    loadingEl.classList.add('d-none');
    errorEl.textContent = `Error loading bookings: ${err.message}. Please login again.`;
    errorEl.classList.remove('d-none');
  }
}

function renderBookings(bookings) {
  const tbody = document.getElementById('bookings-body');
  tbody.innerHTML = '';
  
  bookings.forEach(booking => {
    const row = document.createElement('tr');
    let statusClass;
    if (booking.status === 'active') {
      statusClass = 'status-active';
    } else if (booking.status === 'cancelled') {
      statusClass = 'status-cancelled';
    } else if (booking.status === 'expired') {
      statusClass = 'status-expired';
    } else {
      statusClass = 'status-unknown';
    }
    
    row.innerHTML = `
      <td><strong>${booking.slotNumber}</strong></td>
      <td>
        <div>${booking.vehicleNumber}</div>
        <small class="text-muted">${booking.vehicleType}</small>
      </td>
      <td>
        <div>${new Date(booking.checkIn).toLocaleString('en-IN')}</div>
        <div><small class="text-muted">${new Date(booking.checkOut).toLocaleString('en-IN')}</small></div>
      </td>
      <td><span class="badge ${statusClass}">${booking.status.toUpperCase()}</span></td>
      <td><strong>₹${booking.charge}</strong></td>
      <td>
        <button class="btn btn-receipt btn-sm" onclick="downloadReceipt('${booking._id}')">
          <i class="bi bi-download me-1"></i>Receipt
        </button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

async function downloadReceipt(bookingId) {
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${BASE_URL}/api/bookings/receipt/${bookingId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!res.ok) {
      throw new Error('Failed to fetch booking');
    }
    
    const booking = await res.json();
    generateReceiptPDF(booking);
  } catch (err) {
    alert(`Error: ${err.message}`);
  }
}

function showLoginPrompt() {
  const tableEl = document.getElementById('bookings-table');
  const noBookingsEl = document.getElementById('no-bookings');
  tableEl.classList.add('d-none');
  noBookingsEl.classList.remove('d-none');
  noBookingsEl.innerHTML = `
    <div class="p-5 text-center">
      <i class="bi bi-box-arrow-in-right display-4 text-muted mb-3"></i>
      <h5 class="text-muted">Please login to view bookings</h5>
      <p class="text-muted">Use Login/Register buttons above</p>
    </div>
  `;
}

// =============== AUTH FUNCTIONS (copied from script.js) ===============
async function handleLogin(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  try {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (res.ok) {
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      alert('Login successful!');
      bootstrap.Offcanvas.getInstance(document.getElementById('signin'))?.hide();
      updateNavbar();
      loadMyBookings(); // Reload after login
    } else {
      alert(result.msg);
    }
  } catch {
    alert('Server error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  try {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (res.ok) {
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      alert('Registration successful!');
      bootstrap.Offcanvas.getInstance(document.getElementById('login'))?.hide();
      updateNavbar();
      loadMyBookings(); // Reload after register
    } else {
      alert(result.msg);
    }
  } catch {
    alert('Server error');
  }
}

function getUser() {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

window.handleLogout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateNavbar();
  document.getElementById('bookings-table').classList.add('d-none');
  document.getElementById('no-bookings').classList.remove('d-none');
  alert('Logged out!');
};

async function updateNavbar() {
  const loginSection = document.getElementById('login-section');
  const userSection = document.getElementById('user-section');
  const usernameDisplay = document.getElementById('username-display');
  
  loginSection.classList.remove('d-none');
  userSection.style.display = 'none';
  
  const user = getUser();
  const token = localStorage.getItem('token');
  if (!user || !token) return;
  
  try {
    const res = await fetch(`${BASE_URL}/api/auth/check-session`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      loginSection.classList.add('d-none');
      userSection.style.display = 'flex';
      if (usernameDisplay && user.username) {
        usernameDisplay.textContent = `${user.username}`;
        const avatarLetter = document.getElementById('avatar-letter');
        if (avatarLetter) avatarLetter.textContent = user.username.charAt(0).toUpperCase();
      }
      loadMyBookings();
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  } catch {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}

// Make functions global for onclick
window.downloadReceipt = downloadReceipt;
window.handleLogout = handleLogout;

// Reuse generateReceiptPDF from script.js (loaded first)
// If not available, define minimal version
if (typeof generateReceiptPDF === 'undefined') {
  window.generateReceiptPDF = function(booking) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text(`Receipt for ${booking.slotNumber}`, 20, 20);
    doc.text(`Vehicle: ${booking.vehicleNumber}`, 20, 30);
    doc.text(`Charge: ₹${booking.charge}`, 20, 40);
    doc.save(`receipt_${booking._id}.pdf`);
    alert('Receipt downloaded (minimal version)');
  };
}
