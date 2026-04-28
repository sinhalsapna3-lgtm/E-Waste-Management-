window.onload = function() {
    const role = localStorage.getItem("role");
    const token = localStorage.getItem("token");

    if (role !== "admin" || !token) {
        alert("Access Denied!");
        window.location.href = "index.html";
        return;
    }

    // ✅ Correct functions call
    loadDashboard();
    loadPickups();
    loadDevices();
    loadUsers();
    loadReports();
    loadCenters();
};

const API_URL = "http://localhost:8000/api";

// ================= API =================
const makeRequest = async (url, method = 'GET', data = null) => {
    let token = localStorage.getItem('token');

    try {
    const res = await fetch(API_URL + url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: data ? JSON.stringify(data) : null
    });
    if (!res.ok) {
            throw new Error("API Error");
        }

        return await res.json();

    } catch (err) {
        console.error("API ERROR:", err);
        alert("Server error, please try again");
    }
};
// ================= DASHBOARD =================
async function loadDashboard() {
    const data = await makeRequest('/admin/dashboard');
    if (!data) return;

    document.getElementById('totalUsers').innerText = data.totalUsers;
    document.getElementById('totalPickups').innerText = data.totalPickups;
    document.getElementById('completedPickups').innerText = data.completedPickups;
    document.getElementById('devicesForSale').innerText = data.devicesForSale;
}

// ================= PICKUPS =================
async function loadPickups() {
    const data = await makeRequest('/admin/pickups');

    if (!data || !data.pickups) {
        document.getElementById('pickupTable').innerHTML =
            "<tr><td colspan='4'>No data found</td></tr>";
        return;
    }

    const table = document.getElementById('pickupTable');
    table.innerHTML = '';

    data.pickups.forEach(p => {
        table.innerHTML += `
            <tr>
                <td>${p.name}</td>
                <td>${p.deviceType}</td>
                <td>${p.status}</td>
                <td>
                    <button onclick="updatePickup('${p._id}')">Complete</button>
                </td>
            </tr>
        `;
    });
}

// ================= UPDATE PICKUP =================
async function updatePickup(id) {
    if (!confirm("Are you sure to mark completed?")) return;

    await makeRequest(`/admin/pickups/${id}`, 'PUT', { status: 'completed' });
    loadPickups();
    loadDashboard();
}

// ================= DEVICES =================
async function loadDevices() {
    const data = await makeRequest('/admin/devices');

    console.log("DEVICES DATA:", data); // 🔥 debug

    const table = document.getElementById('deviceTable');
    table.innerHTML = '';

    if (!data.devices || data.devices.length === 0) {
        table.innerHTML = "<tr><td colspan='2'>No devices found</td></tr>";
        return;
    }

    data.devices.forEach(d => {
        table.innerHTML += `
            <tr>
                <td>${d.deviceType || 'N/A'}</td>
                <td>${d.status || 'N/A'}</td>
                <td>
                    <button onclick="updateDevice('${d._id}')">Sold</button>
                </td>
            </tr>
        `;
    });
}

// ================= UPDATE DEVICE =================
async function updateDevice(id) {
    if (!confirm("Mark this as sold?")) return;
    
    await makeRequest(`/admin/devices/${id}`, 'PUT', { status: 'sold' });
    loadDevices();
    loadDashboard();
}

// ================= USERS =================
async function loadUsers() {
    const data = await makeRequest('/admin/users');

    const table = document.getElementById('userTable');
    if (!table) return;

    table.innerHTML = '';

    data.users.forEach(u => {
        table.innerHTML += `
            <tr>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${u.phone || '-'}</td>
                <td>${u.address || '-'}</td>
            </tr>
        `;
    });
}

// ================= REPORTS =================
async function loadReports() {
    const data = await makeRequest('/admin/reports');

    const container = document.getElementById('reportsContainer');
    if (!container) return;

    container.innerHTML = `
        <p>Total Users: ${data.totalUsers}</p>
        <p>Total Pickups: ${data.totalPickups}</p>
        <p>Completed Pickups: ${data.completedPickups}</p>
        <p>Devices Available: ${data.devicesAvailable}</p>
    `;
}

// ================= RECYCLING CENTERS =================
async function loadCenters() {
    const data = await makeRequest('/admin/centers');

    const table = document.getElementById('centerTable');
    if (!table) return;

    table.innerHTML = '';

    data.centers.forEach(c => {
        table.innerHTML += `
            <tr>
                <td>${c.name}</td>
                <td>${c.location}</td>
                <td>${c.contact}</td>
            </tr>
        `;
    });
}

// ================= LOGOUT =================
function adminLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    window.location.href = "index.html";
}

window.showAdminSection = function (section) {

    document.querySelectorAll('.admin-section').forEach((sec) => {
        sec.classList.remove('active');
    });

    const target = document.getElementById(`${section}-section`);
    if (target) target.classList.add('active');

    if (section === 'pickups') loadPickups();
    if (section === 'devices') loadDevices();
    if (section === 'users') loadUsers();
    if (section === 'reports') loadReports();
    if (section === 'centers') loadCenters();
}