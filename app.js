// Wait for DOM to load
document.addEventListener('DOMContentLoaded', function() {
    // Fade‑in animation for cards
    animateCards();

    // Attach form handlers (if forms exist on the page)
    attachFormHandlers();

    // Initialize map if element exists
    if (document.getElementById('map')) {
        initMap();
    }

    // Load dashboard data if on admin or user dashboard
    if (document.getElementById('reports-tbody')) {
        loadAdminDashboard();
    }
    if (document.getElementById('welcome-header')) {
        loadUserDashboard();
    }

    updateDashboardLink();
});

// ---------- Animations ----------
function animateCards() {
    const cards = document.querySelectorAll('.card, .info-section, .begin-card, .action-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
            card.style.transition = 'opacity 0.5s, transform 0.5s';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

// Update dashboard link visibility and href based on login role
function updateDashboardLink() {
    const role = sessionStorage.getItem('role');
    const dashboardLink = document.getElementById('dashboardLink');
    const dashboardAnchor = document.getElementById('dashboardAnchor');
    if (!dashboardLink || !dashboardAnchor) return;

    if (role === 'user') {
        dashboardAnchor.href = 'user_dashboard.html';
        dashboardLink.style.display = 'block';
    } else if (role === 'admin') {
        dashboardAnchor.href = 'admin_dashboard.html';
        dashboardLink.style.display = 'block';
    } else {
        dashboardLink.style.display = 'none';
    }
}

// Handle dashboard button click in waste.html
const dashboardButton = document.getElementById('dashboardButton');
if (dashboardButton) {
    dashboardButton.addEventListener('click', function() {
        const role = sessionStorage.getItem('role');
        if (role === 'user') {
            window.location.href = 'user_dashboard.html';
        } else if (role === 'admin') {
            window.location.href = 'admin_dashboard.html';
        } else {
            window.location.href = 'Begin.html'; // redirect to login choice
        }
    });
}

// Tab switching for user login/register
window.switchAuthTab = function(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    if (tab === 'login') {
        document.getElementById('loginform').classList.add('active');
        document.querySelector('.auth-tab:first-child').classList.add('active');
    } else {
        document.getElementById('registerform').classList.add('active');
        document.querySelector('.auth-tab:last-child').classList.add('active');
    }
};

// FAQ toggle
document.querySelectorAll('.faq-question').forEach(q => {
    q.addEventListener('click', function() {
        const answer = this.nextElementSibling;
        answer.style.display = answer.style.display === 'block' ? 'none' : 'block';
    });
});
// ---------- Form Handling (AJAX) ----------
function attachFormHandlers() {
    //report form(report.html)
    const reportForm = document.getElementById('reportForm');
    if (reportForm) reportForm.addEventListener('submit', handleReportSubmit);
    //volunteer form
    const volunteerForm = document.getElementById('volunteerForm');
    if (volunteerForm) volunteerForm.addEventListener('submit', handleVolunteerSubmit);
    //donate form
    const donateForm = document.getElementById('donateForm');
    if (donateForm) donateForm.addEventListener('submit', handleDonateSubmit);
    //recycle form
    const recycleForm = document.getElementById('recycleForm');
    if (recycleForm) {
        recycleForm.addEventListener('submit', handleRecycleSubmit);
        setupRecycleCalculator();
    }
    //Suggestion form
    const suggestionForm = document.getElementById('suggestionForm');
    if (suggestionForm) suggestionForm.addEventListener('submit', handleSuggestionSubmit);
    //Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    //Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
    //admin login admin
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) adminLoginForm.addEventListener('submit', handleAdminLogin);
}

// Helper to show messages
function showMessage(elementId, message, isSuccess) {
    const msgDiv = document.getElementById(elementId);
    if (!msgDiv) return;
    msgDiv.className = `message ${isSuccess ? 'success' : 'error'}`;
    msgDiv.style.display = 'block';
    msgDiv.textContent = message;
}

// Report submission
async function handleReportSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // If map click provided lat/lon, include them
    if (window.selectedLat && window.selectedLon) {
        data.lat = window.selectedLat;
        data.lon = window.selectedLon;
    }

    try {
        const response = await fetch('/api/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.success) form.reset();
    } catch (err) {
        alert('Error submitting report. Please try again.');
    }
}

// Volunteer submission
async function handleVolunteerSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    try {
        const response = await fetch('/api/volunteer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.success) form.reset();
    } catch (err) {
        alert('Error submitting. Please try again.');
    }
}

// Donate submission
async function handleDonateSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    try {
        const response = await fetch('/api/donate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.success) form.reset();
    } catch (err) {
        alert('Error submitting donation.');
    }
}

// Recycle submission + calculator
function setupRecycleCalculator() {
    const wasteRates = { plastic: 50, paper: 25, glass: 30, metal: 100, organic: 5 };
    const wasteTypeSelect = document.getElementById('wasteType');
    const nmassInput = document.getElementById('nmass');
    const valueDisplay = document.getElementById('valueDisplay');
    const calculatedValueSpan = document.getElementById('calculatedValue');
    const rateDisplaySpan = document.getElementById('rateDisplay');
    const form = document.getElementById('recycleForm');

    function calculateValue() {
        const wasteType = wasteTypeSelect.value;
        const quantity = parseFloat(nmassInput.value);
        if (wasteType && quantity > 0) {
            const rate = wasteRates[wasteType];
            const totalValue = rate * quantity;
            calculatedValueSpan.textContent = totalValue.toFixed(2);
            rateDisplaySpan.textContent = rate;
            valueDisplay.style.display = 'block';
            // Add hidden input
            let valueInput = document.getElementById('valueInput');
            if (!valueInput) {
                valueInput = document.createElement('input');
                valueInput.type = 'hidden';
                valueInput.name = 'value';
                valueInput.id = 'valueInput';
                form.appendChild(valueInput);
            }
            valueInput.value = totalValue.toFixed(2);
        } else {
            valueDisplay.style.display = 'none';
        }
    }

    wasteTypeSelect.addEventListener('change', calculateValue);
    nmassInput.addEventListener('input', calculateValue);
}

async function handleRecycleSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    try {
        const response = await fetch('/api/recycle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.success) form.reset();
    } catch (err) {
        alert('Error submitting recycling request.');
    }
}

// Suggestion submission
async function handleSuggestionSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    try {
        const response = await fetch('/api/suggestion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.success) form.reset();
    } catch (err) {
        alert('Error sending suggestion.');
    }
}

// Login handler
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();
    const messageDiv = document.getElementById('login-message');
    const loadingDiv = document.getElementById('login-loading');

    if (!email || !password) {
        showMessage('login-message', 'Please fill in all fields', false);
        return;
    }

    loadingDiv.classList.add('active');
    messageDiv.style.display = 'none';

    try {
        const response = await fetch('/api/user/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        loadingDiv.classList.remove('active');
        if (data.success) {
            sessionStorage.setItem('role', 'user');
            sessionStorage.setItem('user_id', data.user_id);
            sessionStorage.setItem('user_name', data.name);
            sessionStorage.setItem('user_email', email);
            sessionStorage.setItem('user_neighborhood', data.neighborhood);
            showMessage('login-message', 'Login successful! Redirecting...', true);
            setTimeout(() => { window.location.href = 'user_dashboard.html'; }, 1500);
        } else {
            showMessage('login-message', data.message || 'Invalid credentials', false);
        }
    } catch (err) {
        loadingDiv.classList.remove('active');
        showMessage('login-message', 'Server error. Try again.', false);
    }
}

// Register handler
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const neighborhood = document.getElementById('reg-neighborhood').value;
    const password = document.getElementById('reg-password').value.trim();
    const confirm = document.getElementById('reg-confirm').value.trim();
    const messageDiv = document.getElementById('register-message');
    const loadingDiv = document.getElementById('register-loading');

    // Validations
    if (!name || !email || !phone || !neighborhood || !password || !confirm) {
        showMessage('register-message', 'Please fill in all fields', false);
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage('register-message', 'Invalid email', false);
        return;
    }
    if (!/^\d{9,}$/.test(phone.replace(/\D/g, ''))) {
        showMessage('register-message', 'Invalid phone number', false);
        return;
    }
    if (password.length < 6) {
        showMessage('register-message', 'Password must be at least 6 characters', false);
        return;
    }
    if (password !== confirm) {
        showMessage('register-message', 'Passwords do not match', false);
        return;
    }

    loadingDiv.classList.add('active');
    messageDiv.style.display = 'none';

    try {
        const response = await fetch('/api/user/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, neighborhood, password })
        });
        const data = await response.json();
        loadingDiv.classList.remove('active');
        if (data.success) {
            showMessage('register-message', 'Registration successful! Redirecting...', true);
            setTimeout(() => {
                document.querySelectorAll('.auth-tab')[0].click(); // switch to login tab
            }, 2000);
        } else {
            showMessage('register-message', data.message || 'Registration failed', false);
        }
    } catch (err) {
        loadingDiv.classList.remove('active');
        showMessage('register-message', 'Server error. Try again.', false);
    }
}

// ---------- Map Functions ----------
function initMap() {
    // Center on Douala
    const map = L.map('map').setView([4.0511, 9.7679], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Define neighborhoods in the order of the collection route
    const waypoints = [
        L.latLng(4.0650, 9.7110), // Bonaberi
        L.latLng(4.0511, 9.7679), // Akwa
        L.latLng(4.0389, 9.7592), // Bonapriso
        L.latLng(4.0684, 9.7525), // Deido
        L.latLng(4.0050, 9.7850), // Logbessou
        L.latLng(3.9708, 9.8132)  // Yassa
    ];

    // Add markers for each neighborhood
    const neighborhoods = [
        { name: 'Bonaberi', coords: [4.0650, 9.7110], color: '#3498db' },
        { name: 'Akwa', coords: [4.0511, 9.7679], color: '#e74c3c' },
        { name: 'Bonapriso', coords: [4.0389, 9.7592], color: '#27ae60' },
        { name: 'Deido', coords: [4.0684, 9.7525], color: '#9b59b6' },
        { name: 'Logbessou', coords: [4.0050, 9.7850], color: '#1abc9c' },
        { name: 'Yassa', coords: [3.9708, 9.8132], color: '#f39c12' }
    ];

    neighborhoods.forEach(n => {
        L.marker(n.coords).addTo(map)
            .bindPopup(`<b>${n.name}</b><br>Collection day varies`);
    });

    // Create the routing control but hide its UI
    L.Routing.control({
        waypoints: waypoints,
        // Disable all interactive features
        routeWhileDragging: false,
        addWaypoints: false,
        draggableWaypoints: false,
        fitSelectedRoutes: true,
        showAlternatives: false,
        // Hide the instructions panel
        show: false,
        // Style the route line
        lineOptions: {
            styles: [{ color: '#2c3e50', weight: 5, opacity: 0.7 }]
        },
        // Use OSRM demo service
        router: L.Routing.osrmv1({
            serviceUrl: 'https://router.project-osrm.org/route/v1'
        })
    }).addTo(map);

    // Add click handler to report location (unchanged)
    map.on('click', function(e) {
        const { lat, lng } = e.latlng;
        window.selectedLat = lat;
        window.selectedLon = lng;
        L.marker([lat, lng], { icon: L.divIcon({ className: 'click-marker', html: '📍', iconSize: [20, 20] }) })
            .addTo(map)
            .bindPopup('Selected location for report. Submit the form to confirm.')
            .openPopup();
    });

    // Load existing reports and add markers (unchanged)
    fetch('/api/reports/map')
        .then(res => res.json())
        .then(reports => {
            reports.forEach(r => {
                if (r.lat && r.lon) {
                    const markerColor = r.status === 1 ? 'green' : 'red';
                    L.marker([r.lat, r.lon], {
                        icon: L.divIcon({ className: `report-marker-${markerColor}`, html: '⚠️', iconSize: [20, 20] })
                    }).addTo(map)
                      .bindPopup(`<b>${r.nhood}</b><br>${r.desc}<br>Status: ${r.status === 1 ? 'Resolved' : 'Pending'}`);
                }
            });
        });
}
// ---------- Admin Dashboard ----------
async function loadAdminDashboard() {
    let users = [], reports = [], volunteers = [], donations = [];
    let recycling = [], schedules = [], submissions = [];

    try {
        users = await fetch('/api/users').then(r => r.json());
        console.log('Users data:', users);
    } catch (err) {
        console.error('Error fetching users:', err);
    }

    try {
        reports = await fetch('/api/reports').then(r => r.json());
    } catch (err) {
        console.error('Error fetching reports:', err);
    }

    try {
        volunteers = await fetch('/api/volunteers').then(r => r.json());
    } catch (err) {
        console.error('Error fetching volunteers:', err);
    }

    try {
        donations = await fetch('/api/donations').then(r => r.json());
    } catch (err) {
        console.error('Error fetching donations:', err);
    }

    try {
        recycling = await fetch('/api/recycling').then(r => r.json());
    } catch (err) {
        console.error('Error fetching recycling:', err);
    }

    try {
        schedules = await fetch('/api/schedules').then(r => r.json());
    } catch (err) {
        console.error('Error fetching schedules:', err);
    }

    try {
        submissions = await fetch('/api/suggestion').then(r => r.json());
    } catch (err) {
        console.error('Error fetching submissions:', err);
    }

    // Update tables with whatever data we got (empty arrays if fetch failed)
    updateUsersTable(users);
    updateReportsTable(reports);
    updateVolunteersTable(volunteers);
    updateDonationsTable(donations);
    updateRecyclingTable(recycling);
    updateSchedulesTable(schedules);
    updateSubmisionTable(submissions);
    updateStats(reports, volunteers, donations, recycling, submissions);
}

function updateUsersTable(users) {

    const tbody = document.getElementById('users-tbody');
    if (!tbody) return;
    if (!users || users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No users registered</td></tr>';
        return;
    }
    let html = '';
    users.forEach(user => {
        html += `<tr>
            <td>${user.id}</td>
            <td>${user.Name || ''}</td>
            <td>${user.Email || ''}</td>
            <td>${user.Phone || ''}</td>
            <td>${user.Neighborhood || ''}</td>
            <td>${user.date || 'N/A'}</td>
        </tr>`;
    });
    tbody.innerHTML = html;
}
function updateReportsTable(reports) {
    const tbody = document.getElementById('reports-tbody');
    if (!tbody) return;
    if (!reports || reports.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No reports found</td></tr>';
        return;
    }
    let html = '';
    reports.forEach(r => {
        const statusClass = r.status == 1 ? 'status-resolved' : 'status-pending';
        const statusText = r.status == 1 ? 'Resolved' : 'Pending';
        html += `<tr>
            <td>${r.id}</td>
            <td>${r.neighborhood}</td>
            <td>${r.description}</td>
            <td>${r.Lat ? r.Lat.toFixed(4) + ', ' + r.Lon.toFixed(4) : 'No location'}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>${r.date || 'N/A'}</td>
            <td>
                ${r.status == 0 ? `<button class="action-btn resolve-btn" onclick="resolveReport(${r.id})">✓ Resolve</button>` : ''}
                <button class="action-btn delete-btn" onclick="deleteReport(${r.id})">✗ Delete</button>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
}
function updateSubmisionTable(submissions) {
  const tbody = document.getElementById('submision-table');
  if (!tbody) return;
  if (!submissions || submissions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7">No submissions found</td></tr>';
    return;
  }
  let html = '';
  submissions.forEach(s => {
    html += `<tr>
      <td>${s.id || ''}</td>
      <td>${s.name || ''}</td>
      <td>${s.email || ''}</td>
      <td>${s.category || ''}</td>
      <td>${s.subject || ''}</td>
      <td>${s.message || ''}</td>
      <td>${s.date || 'N/A'}</td>
    </tr>`;
  });
  tbody.innerHTML = html;
}

function updateVolunteersTable(volunteers) {
    const tbody = document.getElementById('volunteers-tbody');
    if (!tbody) return;
    if (!volunteers || volunteers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">No volunteers found</td></tr>';
        return;
    }
    let html = '';
    volunteers.forEach(v => {
        html += `<tr><td>${v.name}</td><td>${v.phone}</td><td>${v.date || 'N/A'}</td></tr>`;
    });
    tbody.innerHTML = html;
}

function updateDonationsTable(donations) {
    const tbody = document.getElementById('donations-tbody');
    if (!tbody) return;
    if (!donations || donations.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">No donations found</td></tr>';
        return;
    }
    let html = '';
    let total = 0;
    donations.forEach(d => {
        total += parseFloat(d.amount) || 0;
        html += `<tr><td>${d.name}</td><td>${parseFloat(d.amount).toLocaleString()} FCFA</td><td>${d.date || 'N/A'}</td></tr>`;
    });
    tbody.innerHTML = html;
    document.getElementById('total-donations').textContent = total.toLocaleString() + ' FCFA';
}

function updateRecyclingTable(records) {
    const tbody = document.getElementById('recycling-tbody');
    if (!tbody) return;
    if (!records || records.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7">No recycling records found</td></tr>';
        return;
    }
    let html = '';
    let totalKg = 0;
    records.forEach(r => {
        totalKg += parseFloat(r.quantity) || 0;
        html += `<tr>
            <td>${r.name}</td><td>${r.phone}</td><td>${r.location}</td>
            <td>${r.waste_type}</td><td>${parseFloat(r.quantity).toFixed(1)} kg</td>
            <td>${parseFloat(r.value).toLocaleString()} FCFA</td><td>${r.date || 'N/A'}</td>
        </tr>`;
    });
    tbody.innerHTML = html;
    document.getElementById('total-recycled').textContent = totalKg.toFixed(1) + ' kg';
}


function updateSchedulesTable(schedules) {
    const tbody = document.getElementById('schedules-tbody');
    if (!tbody) return;
    if (!schedules || schedules.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3">No schedules found</td></tr>';
        return;
    }
    let html = '';
    schedules.forEach(s => {
        html += `<tr><td>${s.neighborhood}</td><td>${s.pickup_day}</td><td>${s.time}</td></tr>`;
    });
    tbody.innerHTML = html;
}

function updateStats(reports, volunteers, donations, recycling,submision) {
    if (reports) {
        const total = reports.length;
        const pending = reports.filter(r => r.status == 0).length;
        const resolved = reports.filter(r => r.status == 1).length;
        document.getElementById('total-reports').textContent = total;
        document.getElementById('pending-reports').textContent = pending;
        document.getElementById('resolved-reports').textContent = resolved;
    }
    if (volunteers) {
        document.getElementById('total-volunteers').textContent = volunteers.length;
    }
    if(submision){
        document.getElementById('total-submistions').textContent = submision.length;
    }
    // donations total already set in updateDonationsTable
    // recycling total already set in updateRecyclingTable
}

// Admin actions
window.resolveReport = async function(id) {
    if (!confirm('Mark this report as resolved?')) return;
    const response = await fetch('/api/reports/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    const result = await response.json();
    if (result.success) {
        alert('Report resolved');
        loadAdminDashboard();
    } else {
        alert('Error resolving report');
    }
};

window.deleteReport = async function(id) {
    if (!confirm('Delete this report?')) return;
    const response = await fetch('/api/reports/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    const result = await response.json();
    if (result.success) {
        alert('Report deleted');
        loadAdminDashboard();
    } else {
        alert('Error deleting report');
    }
};

// Tab switching for admin dashboard
window.showTab = function(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tabName + '-tab').classList.add('active');
    event.target.classList.add('active');
};

// ---------- User Dashboard ----------
async function loadUserDashboard() {
    const userId = sessionStorage.getItem('user_id');
    if (!userId) {
        window.location.href = 'user_login.html';
        return;
    }
    const userName = sessionStorage.getItem('user_name');
    const userNeighborhood = sessionStorage.getItem('user_neighborhood');
    document.getElementById('user-name').textContent = userName || 'User';
    document.getElementById('user-neighborhood').textContent = userNeighborhood || 'Unknown';

    // Load schedule
    if (userNeighborhood) {
        const scheduleRes = await fetch(`/api/schedule?neighborhood=${encodeURIComponent(userNeighborhood)}`);
        const schedule = await scheduleRes.json();
        const scheduleDiv = document.getElementById('schedule-info');
        if (schedule && schedule.pickup_day) {
            scheduleDiv.innerHTML = `
                <p><strong>Pickup Day:</strong> ${schedule.pickup_day}</p>
                <p><strong>Time:</strong> ${schedule.time}</p>
                <p><strong>Next Collection:</strong> ${getNextCollectionDate(schedule.pickup_day)}</p>
            `;
        } else {
            scheduleDiv.innerHTML = '<p>No schedule found for your neighborhood.</p>';
        }
    }

    // Load neighborhood reports
    const reportsRes = await fetch(`/api/reports/neighborhood?neighborhood=${encodeURIComponent(userNeighborhood)}`);
    const reports = await reportsRes.json();
    const tbody = document.getElementById('neighborhood-reports');
    if (reports && reports.length > 0) {
        let html = '';
        reports.forEach(r => {
            const statusText = r.status == 1 ? '✅ Resolved' : '⏳ Pending';
            const statusColor = r.status == 1 ? '#27ae60' : '#e74c3c';
            html += `<tr>
                <td style="padding: 10px;">${r.description}</td>
                <td style="padding: 10px;"><span style="color: ${statusColor};">${statusText}</span></td>
                <td style="padding: 10px;">${r.date || 'N/A'}</td>
            </tr>`;
        });
        tbody.innerHTML = html;
    } else {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No reports in your neighborhood</td></tr>';
    }

    // Load user activity counts (simplified – you might have separate endpoints for counts)
    // For demo, we'll set dummy values
    document.getElementById('report-count').textContent = reports ? reports.length : '0';
    document.getElementById('recycle-count').textContent = '0'; // could be fetched from a user-specific endpoint
    document.getElementById('volunteer-count').textContent = '0';
}

function getNextCollectionDate(pickupDay) {
    const days = { Monday:1, Tuesday:2, Wednesday:3, Thursday:4, Friday:5, Saturday:6, Sunday:7 };
    const today = new Date();
    const todayDay = today.getDay() || 7;
    const targetDay = days[pickupDay] || 1;
    let daysUntil = targetDay - todayDay;
    if (daysUntil <= 0) daysUntil += 7;
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + daysUntil);
    return nextDate.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

const adminLoginForm = document.getElementById('adminLoginForm');
if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', handleAdminLogin);
}

async function handleAdminLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();
        if (data.success) {
            sessionStorage.setItem('role', 'admin');
            window.location.href = 'admin_dashboard.html';
        } else {
            document.getElementById('errorMsg').textContent = data.message;
        }
    } catch (err) {
        document.getElementById('errorMsg').textContent = 'Server error';
    }
}
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        sessionStorage.clear();
        window.location.href = 'Begin.html';
    });
}