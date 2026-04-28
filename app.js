function checkAdmin(email, password) {
    return email === "admin@gmail.com" && password === "admin123";
}
function logout() {
    localStorage.clear();

    document.getElementById("adminMenu").style.display = "none";
    document.getElementById("userMenu").style.display = "none";
    document.getElementById("logoutMenu").style.display = "none";
    document.getElementById("loginMenu").style.display = "block";

    alert("Logged out successfully");

    showSection("home");
    
}
const API_URL = (() => {
    if (window.API_URL) return window.API_URL;

    const { protocol, hostname, origin, port } = window.location;
    const isBackendOrigin = protocol.startsWith('http') && port === '8000';

    return isBackendOrigin ? `${origin}/api` : `${protocol}//${hostname}:8000/api`;
})();

let currentUser = null;
function isValidPhone(phone) {
    return /^[6-9][0-9]{9}$/.test(phone);
}
let token = localStorage.getItem('token');

// ================= API HEADERS =================
const headers = () => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
});

const getErrorMessage = async (response, fallbackMessage) => {
    try {
        const data = await response.json();
        return data.message || fallbackMessage;
    } catch (error) {
        return fallbackMessage;
    }
};

// ================= REGISTER =================
document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const phone = document.getElementById('registerPhone').value;

if (!isValidPhone(phone)) {
    alert("Please enter valid 10-digit phone number");
    return;
}

    const userData = {
        name: document.getElementById('registerName').value,
        email: document.getElementById('registerEmail').value,
        phone: document.getElementById('registerPhone').value,
        address: document.getElementById('registerAddress').value,
        password: document.getElementById('registerPassword').value
    };

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(userData)
        });

        if (!response.ok) {
            const message = await getErrorMessage(response, 'Registration failed');
            throw new Error(message);
        }

        const data = await response.json();

        if (data.success) {
            alert('Registration successful! Please login.');
            switchAuthTab('login');
            document.getElementById('registerForm').reset();
        } else {
            alert(data.message || 'Registration failed');
        }
    } catch (error) {
        console.error(error);
        alert(`Registration failed: ${error.message || 'Backend is not reachable on port 8000.'}`);
    }
});

// ================= LOGIN =================
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    // ✅ ADMIN LOGIN
    if (checkAdmin(email, password)) {
    localStorage.setItem("role", "admin");
    localStorage.setItem("token", "admin-token");

    alert("Admin Login Successful");

    document.getElementById("loginMenu").style.display = "none";
    document.getElementById("adminMenu").style.display = "block";
    document.getElementById("logoutMenu").style.display = "block";

    window.location.href = "admin.html";
    return;
}
    // ✅ USER LOGIN (API)
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ email, password })
        });

        if (!response.ok) {
            const message = await getErrorMessage(response, 'Invalid credentials');
            throw new Error(message);
        }

        const data = await response.json();

        if (data.success) {
            currentUser = data.user;
            token = data.token;

            localStorage.setItem('token', token);
            localStorage.setItem('userId', data.user._id);
            localStorage.setItem('role', 'user');

            alert('Login successful!');

            // ✅ UI UPDATE
            document.getElementById("loginMenu").style.display = "none";
            document.getElementById("userMenu").style.display = "block";
            document.getElementById("logoutMenu").style.display = "block";

            document.getElementById("username").innerText = data.user.name;

            showSection('home');
            loadPickupHistory();
        } else {
            alert(data.message || 'Login failed');
        }

    } catch (error) {
        console.error(error);
        alert(`Login failed: ${error.message}`);
    }
});
document.getElementById('forgetForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value;

    try {
        const res = await fetch(`${API_URL}/auth/forgot-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email })
        });

        const data = await res.json();

        if (data.success) {
            alert('Reset link sent to your email');
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error(err);
        alert('Error sending reset link');
    }
});

// ================= PICKUP SUBMIT =================
document.getElementById('pickupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!token) {
        alert('Please login first');
        return;
    }

    const pickupData = {
        name: document.getElementById('pickupName').value,
        email: document.getElementById('pickupEmail').value,
        phone: document.getElementById('pickupPhone').value,
        address: document.getElementById('pickupAddress').value,
        deviceType: document.getElementById('deviceType').value,
        quantity: document.getElementById('quantity').value,
        pickupDate: document.getElementById('pickupDate').value
    };

    try {
        const res = await fetch(`${API_URL}/pickups`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(pickupData)
        });

        if (!res.ok) {
            const message = await getErrorMessage(res, 'Pickup scheduling failed');
            throw new Error(message);
        }

        const data = await res.json();

        if (data.success) {
            alert('Pickup scheduled successfully!');
            document.getElementById('pickupForm').reset();
            loadPickupHistory();
        } else {
            alert(data.message || 'Pickup scheduling failed');
        }
    } catch (err) {
        console.error(err);
        alert(`Pickup scheduling failed: ${err.message || 'Server error'}`);
    }
});

// ================= LOAD PICKUP HISTORY =================
async function loadPickupHistory() {
if (!token) return;

    try {
        const res = await fetch(`${API_URL}/pickups`, {
            headers: headers()
        });

        const data = await res.json();

        if (data.success) {
            const list = document.getElementById('pickupList');
            const history = document.getElementById('pickupHistory');

            if (!list || !history) return;

            list.innerHTML = '';

            if (data.pickups.length === 0) {
                list.innerHTML = '<p>No pickups found</p>';
            } else {
                data.pickups.forEach((p) => {
                    list.innerHTML += `
                        <div class="pickup-item">
                            <strong>Device:</strong> ${p.deviceType}<br>
                            <strong>Qty:</strong> ${p.quantity}<br>
                            <strong>Date:</strong> ${new Date(p.pickupDate).toLocaleDateString()}<br>
                            <strong>Status:</strong> ${p.status}
                        </div>
                    `;
                });
            }

            history.style.display = 'block';
        }
    } catch (err) {
        console.error(err);
    }
};

// ================= UI FUNCTIONS =================
function switchAuthTab(tab) {
    const forms = document.querySelectorAll('.auth-form');
    const btns = document.querySelectorAll('.tab-btn');

    forms.forEach((form) => form.classList.remove('active'));
    btns.forEach((btn) => btn.classList.remove('active'));

    document.getElementById(`${tab}Form`).classList.add('active');
}

function showSection(sectionName) {
    const sections = document.querySelectorAll('.section');
    sections.forEach((s) => s.classList.remove('active'));

    document.getElementById(`${sectionName}-section`).classList.add('active');
}

function updateUIAfterLogin() {
    if (currentUser) {
        const link = document.querySelector('a[href="#auth"]');
        if (link) {
            link.innerHTML = `<i class="fas fa-user"></i> ${currentUser.name}`;
        }
    }
}

// ================= INITIAL LOAD =================
document.addEventListener('DOMContentLoaded', () => {

    // 📱 Phone validation
    const phoneInput = document.getElementById('registerPhone');
    if (phoneInput) {
        phoneInput.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 10);
        });
    }

    // 🔐 Login state check
    const role = localStorage.getItem("role");

    if (role === "admin") {
        document.getElementById("adminMenu").style.display = "block";
        document.getElementById("logoutMenu").style.display = "block";
        document.getElementById("loginMenu").style.display = "none";
    }

    if (role === "user") {
        document.getElementById("userMenu").style.display = "block";
        document.getElementById("logoutMenu").style.display = "block";
        document.getElementById("loginMenu").style.display = "none";
    }

    // 👤 Auto login (API)
    if (token) {
        fetch(`${API_URL}/auth/me`, { headers: headers() })
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    currentUser = data.data;
                    updateUIAfterLogin();
                    loadPickupHistory();
                }
            })
            .catch((error) => console.error(error));
    }

    // 🏠 Default section
    showSection('home');
});

