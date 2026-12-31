// Complete parking system - 40 slots per category, right-side booking form

const BASE_URL = "http://localhost:5000";

// Auth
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

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

async function updateNavbar() {
  // Always start with unauthenticated
  document.body.classList.remove('authenticated');
  document.body.classList.add('unauthenticated');
  
  const loginSection = document.getElementById('login-section');
  const userSection = document.getElementById('user-section');
  const usernameDisplay = document.getElementById('username-display');
  
  const user = getUser();
  const token = localStorage.getItem('token');
  if (!user || !token) {
    if (loginSection) loginSection.classList.remove('d-none');
    return;
  }
  
  try {
    const res = await fetch(`${BASE_URL}/api/auth/check-session`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const result = await res.json();
    if (res.ok) {
      document.body.classList.remove('unauthenticated');
      document.body.classList.add('authenticated');
      if (loginSection) loginSection.classList.add('d-none');
      if (userSection) userSection.style.display = 'flex';
      if (usernameDisplay && user.username) {
        usernameDisplay.textContent = `${user.username}`;
        const avatarLetter = document.getElementById('avatar-letter');
        if (avatarLetter) avatarLetter.textContent = user.username.charAt(0).toUpperCase();
      }
    } else {
      document.body.classList.add('unauthenticated');
      clearAuth();
    }
  } catch {
    document.body.classList.add('unauthenticated');S
    clearAuth();
  }
}

window.handleLogout = () => {
  clearAuth();
  updateNavbar();
  alert('Logged out!');
};

// Parking - 40 slots per category (2W: A-E=200, 4W: A-C=120)
let currentVehicleType = '2W';
let selectedSlot = null;
let currentCategory = null;
let busySlots = [];

function updateSlotPreview(type, category, selected = null) {
  const previewGrid = document.getElementById('previewGrid');
  const previewSection = document.getElementById('slotPreviewSection');
  const noPreviewMessage = document.getElementById('noPreviewMessage');
  
  if (!previewGrid || !category) return;
  
  currentCategory = category;
  
  // Generate read-only preview slots
  previewGrid.innerHTML = '';
  for (let i = 1; i <= 40; i++) {
    const slotNum = `${type}-${category}${String(i).padStart(2, '0')}`;
    const slot = document.createElement('div');
    slot.className = 'parking-slot slot-available';
    if (selected && slotNum === selected) {
      slot.classList.add('slot-selected');
    }
    slot.dataset.slot = slotNum;
    slot.style.pointerEvents = 'none';
    slot.style.cursor = 'default';
    const slotId = slotNum;
    slot.innerHTML = `
      <div style="font-size: 1.6rem; line-height: 1;"><strong>${i}</strong></div>
      <div style="font-size: 0.8rem; opacity: 0.9; margin-top: 4px; white-space: nowrap;">${slotId}</div>
    `;
    previewGrid.appendChild(slot);
  }
  
  // Show preview if slot selected or category loaded
  if (selected) {
    previewSection.classList.remove('d-none');
    noPreviewMessage.classList.add('d-none');
  } else {
    previewSection.classList.add('d-none');
    noPreviewMessage.classList.remove('d-none');
  }
}


window.loadTwoWheelerSlots = function() {
  currentVehicleType = '2W';
  document.getElementById('slotsGrid').innerHTML = `
    <button id="backBtn" class="btn btn-outline-secondary mb-3 d-none" onclick="showAllCategories()">← Back to Categories</button>
    <ul class="nav nav-tabs mb-4" id="categoryTabs">
      <li class="nav-item"><button class="nav-link active" data-category="A" onclick="switchCategory('categorySlotsGrid', '2W', 'A')">A (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="B" onclick="switchCategory('categorySlotsGrid', '2W', 'B')">B (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="C" onclick="switchCategory('categorySlotsGrid', '2W', 'C')">C (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="D" onclick="switchCategory('categorySlotsGrid', '2W', 'D')">D (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="E" onclick="switchCategory('categorySlotsGrid', '2W', 'E')">E (40 slots)</button></li>
    </ul>
    <div id="categorySlotsGrid" class="slot-category-grid"></div>
  `;
  document.getElementById('slotsGridArea').style.display = 'block';
  document.getElementById('noSlotMessageGrid').classList.add('d-none');
  document.getElementById('dateSection').style.display = 'flex';
  document.getElementById('dateSection').style.justifyContent = 'center';
  busySlots = [];
  if (document.getElementById('categorySlotsGrid')) {
    generateCategorySlots('categorySlotsGrid', '2W', 'A');
  }
  switchCategory('categorySlotsGrid', '2W', 'A');
};



window.loadFourWheelerSlots = function() {
  currentVehicleType = '4W';
  document.getElementById('slotsGrid').innerHTML = `
    <button id="backBtn" class="btn btn-outline-secondary mb-3 d-none" onclick="showAllCategories()">← Back to Categories</button>
    <ul class="nav nav-tabs mb-4" id="categoryTabs">
      <li class="nav-item"><button class="nav-link active" data-category="A" onclick="switchCategory('categorySlotsGrid', '4W', 'A')">A (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="B" onclick="switchCategory('categorySlotsGrid', '4W', 'B')">B (40 slots)</button></li>
      <li class="nav-item"><button class="nav-link" data-category="C" onclick="switchCategory('categorySlotsGrid', '4W', 'C')">C (40 slots)</button></li>
    </ul>
    <div id="categorySlotsGrid" class="slot-category-grid"></div>
  `;
  document.getElementById('slotsGridArea').style.display = 'block';
  document.getElementById('noSlotMessageGrid').classList.add('d-none');
  document.getElementById('dateSection').style.display = 'flex';
  document.getElementById('dateSection').style.justifyContent = 'center';
  busySlots = [];
  if (document.getElementById('categorySlotsGrid')) {
    generateCategorySlots('categorySlotsGrid', '4W', 'A');
  }
  switchCategory('categorySlotsGrid', '4W', 'A');
};

window.switchCategory = function(containerId, type, category) {
  const btn = event.target;
  document.querySelectorAll('.nav-link[data-category]').forEach(tab => {
    tab.style.display = 'none';
    tab.classList.remove('active');
  });
  btn.style.display = 'inline-block';
  btn.classList.add('active');
  document.getElementById('backBtn').classList.remove('d-none');
  generateCategorySlots(containerId, type, category);
};

window.showAllCategories = function() {
  document.getElementById('backBtn').classList.add('d-none');
  document.querySelectorAll('.nav-link[data-category]').forEach(tab => {
    tab.style.display = 'inline-block';
  });
};

function generateCategorySlots(containerId, type, category) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  for (let i = 1; i <= 40; i++) {
    const slotNum = `${type}-${category}${String(i).padStart(2, '0')}`;
    const slot = document.createElement('div');
    slot.className = 'parking-slot slot-available';
    if (busySlots.includes(slotNum)) {
      slot.className = 'parking-slot slot-booked';
      slot.style.pointerEvents = 'none';
      slot.style.cursor = 'not-allowed';
    }
    slot.dataset.slot = slotNum;
    const slotId = `${type}-${category}${String(i).padStart(2, '0')}`;
    slot.innerHTML = `
      <div style="font-size: 1.2rem; line-height: 1;"><strong>${i}</strong></div>
      <div style="font-size: 0.7rem; opacity: 0.8; margin-top: 2px; white-space: nowrap; overflow: hidden;">${slotId}</div>
    `;
    slot.onclick = function() {
      if (this.classList.contains('slot-booked')) return;
      document.querySelectorAll('.parking-slot').forEach(s => s.classList.remove('slot-selected'));
      this.classList.add('slot-selected');
      selectedSlot = slotNum;
      document.getElementById('noSlotMessage').style.display = 'none';
      document.getElementById('bookingFormArea').style.display = 'block';
      document.getElementById('slotSelectionInfo').textContent = `Slot: ${slotNum}`;
      document.getElementById('formVehicleType').value = currentVehicleType;
      document.getElementById('formSlotNumber').value = slotNum;
      
      // Sync date inputs to form
      const dateCheckIn = document.getElementById('dateCheckIn').value;
      const dateCheckOut = document.getElementById('dateCheckOut').value;
      if (dateCheckIn) document.getElementById('formCheckIn').value = dateCheckIn;
      if (dateCheckOut) document.getElementById('formCheckOut').value = dateCheckOut;
      document.getElementById('slotSelectionInfo').textContent += ` | ${dateCheckIn} to ${dateCheckOut}`;
      
      // Update preview section
      updateSlotPreview(type, category, slotNum);
    };
    container.appendChild(slot);
  }
  
  // Initial preview update
  updateSlotPreview(type, category);
}

// Availability check
async function fetchAvailability() {
  const checkIn = document.getElementById('dateCheckIn').value;
  const checkOut = document.getElementById('dateCheckOut').value;
  if (!checkIn || !checkOut || !currentVehicleType) {
    alert('Please select vehicle type, check-in, and check-out time');
    return;
  }
  try {
    const token = localStorage.getItem('token');
    const url = new URL(`${BASE_URL}/api/bookings/check-availability`);
    url.searchParams.append('vehicleType', currentVehicleType);
    url.searchParams.append('checkIn', checkIn);
    url.searchParams.append('checkOut', checkOut);
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const result = await res.json();
    if (res.ok) {
      busySlots = result.busySlots;
      document.getElementById('availabilityStatus').style.display = 'block';
      // Regenerate current category grid if loaded
      if (currentCategory) {
        generateCategorySlots('categorySlotsGrid', currentVehicleType, currentCategory);
      }
      alert(`Found ${busySlots.length} busy slots. Grid updated!`);
    } else {
      alert(result.msg || 'Availability check failed');
    }
  } catch (err) {
    alert('Error checking availability');
  }
}

// ========== PARKING RECEIPT FEATURE ==========

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
  const bookingForm = document.getElementById('parkingBookingForm');
  const checkAvailabilityBtn = document.getElementById('checkAvailabilityBtn');
  
  if (bookingForm) {
    bookingForm.addEventListener('submit', handleBookingSubmit);
  }
  if (checkAvailabilityBtn) {
    checkAvailabilityBtn.addEventListener('click', fetchAvailability);
  }
  
  // Auth forms
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // Initial navbar update
  updateNavbar();
});


// Handle booking form submit
async function handleBookingSubmit(e) {
  e.preventDefault();
  
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  
  // Validate login
  const token = localStorage.getItem('token');
  if (!token) {
    alert('Please login first');
    return;
  }
  
  try {
    const res = await fetch(`${BASE_URL}/api/bookings/book-slot`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    
    const result = await res.json();
    
    if (res.ok) {
      alert('Booking successful! Generating receipt...');
      
// Use booking data from POST response (no fetch needed)
      generateReceiptPDF({
        _id: result.bookingId,
        charge: result.charge,
        mobile: data.mobile,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType,
        slotNumber: data.slotNumber,
        checkIn: data.checkIn,
        checkOut: data.checkOut,
        name: data.name
      });

      
      // Reset form
      e.target.reset();
      document.getElementById('bookingFormArea').style.display = 'none';
      document.getElementById('noSlotMessage').style.display = 'block';
      document.querySelectorAll('.parking-slot').forEach(s => s.classList.remove('slot-selected'));
      
    } else {
      alert(result.msg || 'Booking failed');
    }
  } catch (err) {
    alert('Booking error: ' + err.message);
  }
}

// Generate downloadable PDF receipt
function generateReceiptPDF(booking) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  
  const user = getUser();
  
  let yPos = 20;
  
  // Logo
  try {
    doc.addImage('logo of.jpg', 'JPG', 20, yPos, 30, 30);
  } catch (e) {
    doc.text('EZParking Logo', 20, yPos + 15);
  }
  
  // Header
  yPos += 40;
  doc.setFontSize(24);
  doc.setFont(undefined, 'bold');
  doc.text('EZParking', 80, yPos);
  doc.setFontSize(16);
  doc.setFont(undefined, 'normal');
  doc.text('Parking Slot Booking Receipt', 80, yPos + 8);
  
  // Receipt ID & Date
  yPos += 20;
  doc.setFontSize(12);
  doc.text(`Receipt ID: ${booking._id}`, 20, yPos);
  doc.text(`Date: ${new Date().toLocaleDateString('en-IN')}`, 150, yPos, { align: 'right' });
  
  // Details Table
  yPos += 15;
  doc.setFontSize(11);
  doc.text('Booking Details:', 20, yPos);
  yPos += 8;
  
  doc.text(`Username: ${user?.username || 'N/A'}`, 20, yPos); yPos += 6;
  doc.text(`Email: ${user?.email || 'N/A'}`, 20, yPos); yPos += 6;
  doc.text(`Mobile: ${booking.mobile}`, 20, yPos); yPos += 6;
  doc.text(`Vehicle: ${booking.vehicleNumber} (${booking.vehicleType})`, 20, yPos); yPos += 6;
  doc.text(`Slot No: ${booking.slotNumber}`, 20, yPos); yPos += 6;
  doc.text(`Entry Time: ${new Date(booking.checkIn).toLocaleString('en-IN')}`, 20, yPos); yPos += 6;
  doc.text(`Exit Time: ${new Date(booking.checkOut).toLocaleString('en-IN')}`, 20, yPos); yPos += 6;
  
  // Charge
  const hours = Math.ceil((new Date(booking.checkOut) - new Date(booking.checkIn)) / (1000 * 60 * 60));
  const charge = hours * 20;
  yPos += 10;
  doc.setFont(undefined, 'bold');
  doc.setFontSize(14);
  doc.text(`Parking Charge: ₹${charge} (₹20 per hour)`, 20, yPos);
  
  // Notes
  yPos += 25;
  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text('Important Notes:', 20, yPos); yPos += 6;
  doc.text('• Please pay the parking charge at entry time.', 20, yPos); yPos += 6;
  doc.text('• If you are not coming, please cancel the slot.', 20, yPos); yPos += 6;
  doc.text('• Show this receipt at entry gate.', 20, yPos);
  
  // Footer
  yPos += 20;
  doc.setFontSize(10);
  doc.text('Thank you for choosing EZParking!', 105, yPos, { align: 'center' });
  
  // Download
  doc.save(`EZParking_Receipt_${booking._id}.pdf`);
  alert('Receipt downloaded successfully!');
}


