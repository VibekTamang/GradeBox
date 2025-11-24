// js/auth.js - COMPLETE FILE WITH SPECIAL CHARACTER VALIDATION & LOGGING

// Initialize EmailJS (only if config exists)
if (typeof EMAILJS_CONFIG !== 'undefined') {
    (function () {
        emailjs.init({
            publicKey: EMAILJS_CONFIG.publicKey,
        });
    })();
}

function notify(msg, color = '#0f0') {
    const notif = document.getElementById('notifications');
    notif.textContent = msg;
    notif.style.color = color;
    notif.style.display = 'block';
    setTimeout(() => { notif.style.display = 'none'; }, 4000);
}

function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || {
        students: {},
        teachers: {}
    };
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

function getPendingVerifications() {
    return JSON.parse(localStorage.getItem('pendingVerifications')) || {};
}

function savePendingVerifications(pending) {
    localStorage.setItem('pendingVerifications', JSON.stringify(pending));
}

function getSpecialCharAttempts() {
    return JSON.parse(localStorage.getItem('specialCharAttempts')) || [];
}

function saveSpecialCharAttempt(attempt) {
    const attempts = getSpecialCharAttempts();
    attempts.push({
        ...attempt,
        time: new Date().toISOString()
    });
    localStorage.setItem('specialCharAttempts', JSON.stringify(attempts));
}

// Returns true if special chars detected
function containsSpecialChars(str) {
    const regex = /[^a-zA-Z0-9@.]/;
    return regex.test(str);
}

function validateStudentId(id) {
    const regex = /^12\d{6}$/;
    if (!regex.test(id)) return false;
    const year = id.substring(2, 4);
    return parseInt(year) >= 20 && parseInt(year) <= 30;
}

function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// ===== INITIALIZE DEFAULT TEST ACCOUNTS =====
function initializeTestAccounts() {
    const users = getUsers();

    // Default Student Account
    if (!users.students['12220099']) {
        users.students['12220099'] = {
            name: 'Test Student',
            email: '12220099.gcit@rub.edu.bt',
            password: 'student123',
            marks: {
                'Mathematics': 85,
                'English': 90,
                'Physics': 78,
                'Computer Science': 92,
                'Chemistry': 88
            }
        };
        console.log('✅ Default student account created');
        console.log('   ID: 12220099');
        console.log('   Password: student123');
    }

    // Default Teacher Account
    if (!users.teachers['teacher@rub.edu.bt']) {
        users.teachers['teacher@rub.edu.bt'] = {
            name: 'Test Teacher',
            email: 'teacher@rub.edu.bt',
            password: 'teacher123'
        };
        console.log('✅ Default teacher account created');
        console.log('   Email: teacher@rub.edu.bt');
        console.log('   Password: teacher123');
    }

    saveUsers(users);
}

// Initialize test accounts on page load
initializeTestAccounts();

// Email sending function
async function sendVerificationEmail(email, code, name) {
    try {
        const templateParams = {
            to_email: email,
            user_name: name,
            verification_code: code,
            to_name: name
        };

        const response = await emailjs.send(
            EMAILJS_CONFIG.serviceId,
            EMAILJS_CONFIG.templateId,
            templateParams
        );

        console.log('Email sent successfully!', response);
        return true;
    } catch (error) {
        console.error('Failed to send email:', error);
        return false;
    }
}

// ========== REGISTER PAGE ==========
if (document.getElementById('register-btn')) {
    const registerRole = document.getElementById('register-role');
    const studentFields = document.getElementById('student-fields');
    const teacherFields = document.getElementById('teacher-fields');
    const studentIdInput = document.getElementById('student-id');
    const studentEmailInput = document.getElementById('student-email');
    const teacherEmailInput = document.getElementById('teacher-email');
    const registerName = document.getElementById('register-name');
    const registerPassword = document.getElementById('register-password');
    const confirmPassword = document.getElementById('confirm-password');
    const registerBtn = document.getElementById('register-btn');

    registerRole.onchange = () => {
        if (registerRole.value === 'student') {
            studentFields.style.display = 'block';
            teacherFields.style.display = 'none';
        } else {
            studentFields.style.display = 'none';
            teacherFields.style.display = 'block';
        }
    };

    studentIdInput.oninput = () => {
        const id = studentIdInput.value.trim();
        if (id.length === 8) {
            studentEmailInput.value = `${id}.gcit@rub.edu.bt`;
        } else {
            studentEmailInput.value = '';
        }
    };

    registerBtn.onclick = async () => {
        const role = registerRole.value;
        const name = registerName.value.trim();
        const password = registerPassword.value.trim();
        const confirmPass = confirmPassword.value.trim();

        if (!name || !password || !confirmPass) {
            notify('Fill all fields', '#f00'); return;
        }

        // === SPECIAL CHARACTER CHECK for name, password, etc. ===
        let isSpecialCharDetected = false;
        let specialCharFields = [];
        let attemptedValue = '';
        if (role === 'student') {
            const studentId = studentIdInput.value.trim();
            if (containsSpecialChars(studentId)) {
                isSpecialCharDetected = true;
                attemptedValue = studentId;
                specialCharFields.push('studentId');
            }
        } else {
            const teacherEmail = teacherEmailInput.value.trim();
            if (containsSpecialChars(teacherEmail)) {
                isSpecialCharDetected = true;
                attemptedValue = teacherEmail;
                specialCharFields.push('teacherEmail');
            }
        }
        if (containsSpecialChars(name)) {
            isSpecialCharDetected = true; specialCharFields.push('name'); attemptedValue = name;
        }
        if (containsSpecialChars(password)) {
            isSpecialCharDetected = true; specialCharFields.push('password'); attemptedValue = password;
        }
        if (containsSpecialChars(confirmPass)) {
            isSpecialCharDetected = true; specialCharFields.push('confirmPassword'); attemptedValue = confirmPass;
        }
        if (isSpecialCharDetected) {
            notify('Special characters not allowed in any field', '#f00');
            saveSpecialCharAttempt({
                action: 'register',
                role: role,
                fields: specialCharFields,
                value: attemptedValue
            });
            return;
        }
        // === END SPECIAL CHARACTER CHECK ===

        if (password.length < 8) {
            notify('Password must be at least 8 characters', '#f00'); return;
        }

        if (password !== confirmPass) {
            notify('Passwords do not match', '#f00'); return;
        }

        let email, userId;

        if (role === 'student') {
            const studentId = studentIdInput.value.trim();

            if (!validateStudentId(studentId)) {
                notify('Invalid Student ID format', '#f00'); return;
            }

            email = `${studentId}.gcit@rub.edu.bt`;
            userId = studentId;

            const users = getUsers();
            if (users.students[studentId]) {
                notify('Student ID already registered', '#f00'); return;
            }
        } else {
            email = teacherEmailInput.value.trim();

            if (!email.endsWith('@rub.edu.bt')) {
                notify('Teacher email must end with @rub.edu.bt', '#f00'); return;
            }

            userId = email;

            const users = getUsers();
            if (users.teachers[email]) {
                notify('Teacher email already registered', '#f00'); return;
            }
        }

        const verificationCode = generateVerificationCode();
        const expiryTime = Date.now() + 10 * 60 * 1000;

        const pending = getPendingVerifications();
        pending[email] = {
            code: verificationCode,
            role: role,
            userId: userId,
            name: name,
            password: password,
            email: email,
            expiry: expiryTime
        };
        savePendingVerifications(pending);

        notify('Sending verification email...');
        registerBtn.disabled = true;
        registerBtn.textContent = 'Sending...';

        const sent = await sendVerificationEmail(email, verificationCode, name);

        if (sent) {
            sessionStorage.setItem('verifyEmail', email);
            notify('Verification code sent to your email!');
            setTimeout(() => {
                window.location.href = 'verify-email.html';
            }, 2000);
        } else {
            notify('Failed to send email. Check your internet connection.', '#f00');
            registerBtn.disabled = false;
            registerBtn.textContent = 'Send Verification Email';
        }
    };
}

// ========== VERIFY EMAIL PAGE ==========
if (document.getElementById('verify-btn')) {
    const verificationCodeInput = document.getElementById('verification-code');
    const verifyBtn = document.getElementById('verify-btn');
    const resendBtn = document.getElementById('resend-btn');

    const email = sessionStorage.getItem('verifyEmail');

    if (!email) {
        notify('Session expired. Please register again.', '#f00');
        setTimeout(() => window.location.href = 'register.html', 2000);
    }

    verifyBtn.onclick = () => {
        const code = verificationCodeInput.value.trim();
        // === SPECIAL CHARACTER CHECK for verificationCode ===
        if (containsSpecialChars(code)) {
            notify('Special characters not allowed in verification code', '#f00');
            saveSpecialCharAttempt({
                action: 'verify',
                fields: ['verificationCode'],
                value: code
            });
            return;
        }
        // === END SPECIAL CHARACTER CHECK ===

        const pending = getPendingVerifications();

        if (!pending[email]) {
            notify('Verification session expired', '#f00');
            setTimeout(() => window.location.href = 'register.html', 2000);
            return;
        }

        const verification = pending[email];

        if (Date.now() > verification.expiry) {
            notify('Verification code expired. Please register again.', '#f00');
            delete pending[email];
            savePendingVerifications(pending);
            return;
        }

        if (code === verification.code) {
            const users = getUsers();

            if (verification.role === 'student') {
                users.students[verification.userId] = {
                    name: verification.name,
                    email: verification.email,
                    password: verification.password,
                    marks: {}
                };
            } else {
                users.teachers[verification.userId] = {
                    name: verification.name,
                    email: verification.email,
                    password: verification.password
                };
            }

            saveUsers(users);
            delete pending[email];
            savePendingVerifications(pending);
            sessionStorage.removeItem('verifyEmail');

            notify('Account created successfully!');
            setTimeout(() => window.location.href = 'login.html', 2000);
        } else {
            notify('Invalid verification code', '#f00');
        }
    };

    resendBtn.onclick = async () => {
        const pending = getPendingVerifications();
        if (pending[email]) {
            const newCode = generateVerificationCode();
            pending[email].code = newCode;
            pending[email].expiry = Date.now() + 10 * 60 * 1000;
            savePendingVerifications(pending);

            resendBtn.disabled = true;
            resendBtn.textContent = 'Sending...';

            const sent = await sendVerificationEmail(email, newCode, pending[email].name);

            if (sent) {
                notify('New verification code sent!');
            } else {
                notify('Failed to resend. Try again.', '#f00');
            }

            resendBtn.disabled = false;
            resendBtn.textContent = 'Resend Code';
        }
    };
}

// ========== LOGIN PAGE WITH ADMIN, STUDENT & TEACHER ==========
if (document.getElementById('login-btn')) {
    const scanQrBtn = document.getElementById('scan-qr-btn');
    const qrVideo = document.getElementById('qr-video');
    const qrCanvas = document.getElementById('qr-canvas');
    const loginUsername = document.getElementById('login-username');
    const loginPassword = document.getElementById('login-password');
    const loginBtn = document.getElementById('login-btn');

    let stream = null;
    let scanning = false;

    // Display test accounts info
    console.log('=== TEST ACCOUNTS ===');
    console.log('Admin: admin / admin');
    console.log('Student: 12220099 / student123');
    console.log('Teacher: [teacher@rub.edu.bt](mailto:teacher@rub.edu.bt) / teacher123');

    scanQrBtn.onclick = async () => {
        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
                audio: false
            });

            qrVideo.srcObject = stream;
            qrVideo.style.display = 'block';
            qrVideo.play();
            scanning = true;
            scanQrBtn.textContent = 'Scanning... (Show QR to camera)';

            requestAnimationFrame(scanFrame);

        } catch (err) {
            notify('Camera access denied', '#f00');
            console.error('Camera error:', err);
        }
    };

    function scanFrame() {
        if (!scanning || qrVideo.readyState !== qrVideo.HAVE_ENOUGH_DATA) {
            if (scanning) requestAnimationFrame(scanFrame);
            return;
        }

        const canvas = qrCanvas;
        const context = canvas.getContext('2d');

        canvas.height = qrVideo.videoHeight;
        canvas.width = qrVideo.videoWidth;

        context.drawImage(qrVideo, 0, 0, canvas.width, canvas.height);
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);

        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code) {
            // === SPECIAL CHARACTER CHECK for QR code value ===
            if (containsSpecialChars(code.data)) {
                notify('Student ID in QR contains special characters', '#f00');
                saveSpecialCharAttempt({
                    action: 'QRLogin',
                    fields: ['studentId'],
                    value: code.data
                });
                stopScanning();
                return;
            }
            // === END SPECIAL CHARACTER CHECK ===

            const users = getUsers();
            if (users.students[code.data]) {
                stopScanning();
                sessionStorage.setItem('currentUser', code.data);
                sessionStorage.setItem('currentRole', 'student');
                window.location.href = 'student-dashboard.html';
            } else {
                notify('Invalid Student ID in QR', '#f00');
                stopScanning();
            }
        } else {
            requestAnimationFrame(scanFrame);
        }
    }

    function stopScanning() {
        scanning = false;
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        qrVideo.style.display = 'none';
        scanQrBtn.textContent = 'Scan QR Code (Student)';
    }

    loginBtn.onclick = () => {
        const username = loginUsername.value.trim();
        const password = loginPassword.value.trim();

        if (!username || !password) {
            notify('Enter username and password', '#f00');
            return;
        }

        // === SPECIAL CHARACTER CHECK for login ===
        let isSpecialCharDetected = false;
        let specialCharFields = [];
        let attemptedValue = '';
        if (containsSpecialChars(username)) {
            isSpecialCharDetected = true;
            specialCharFields.push('username');
            attemptedValue = username;
        }
        if (containsSpecialChars(password)) {
            isSpecialCharDetected = true;
            specialCharFields.push('password');
            attemptedValue = password;
        }
        if (isSpecialCharDetected) {
            notify('Special characters not allowed in login fields', '#f00');
            saveSpecialCharAttempt({
                action: 'login',
                fields: specialCharFields,
                value: attemptedValue
            });
            return;
        }
        // === END SPECIAL CHARACTER CHECK ===

        // CHECK FOR ADMIN
        if (username === 'admin' && password === 'admin') {
            sessionStorage.setItem('currentUser', 'admin');
            sessionStorage.setItem('currentRole', 'admin');
            notify('Admin login successful!');
            setTimeout(() => {
                window.location.href = 'admin-dashboard.html';
            }, 1000);
            return;
        }

        const users = getUsers();

        console.log('Trying to login with:', username);

        // CHECK IF STUDENT ID
        if (validateStudentId(username)) {
            if (users.students && users.students[username]) {
                if (users.students[username].password === password) {
                    sessionStorage.setItem('currentUser', username);
                    sessionStorage.setItem('currentRole', 'student');
                    notify('Login successful!');
                    setTimeout(() => {
                        window.location.href = 'student-dashboard.html';
                    }, 1000);
                } else {
                    notify('Incorrect password', '#f00');
                }
            } else {
                notify('Student ID not found', '#f00');
            }
        }
        // CHECK IF TEACHER EMAIL
        else if (username.includes('@rub.edu.bt')) {
            if (users.teachers && users.teachers[username]) {
                if (users.teachers[username].password === password) {
                    sessionStorage.setItem('currentUser', username);
                    sessionStorage.setItem('currentRole', 'teacher');
                    notify('Login successful!');
                    setTimeout(() => {
                        window.location.href = 'teacher-dashboard.html';
                    }, 1000);
                } else {
                    notify('Incorrect password', '#f00');
                }
            } else {
                notify('Teacher email not found', '#f00');
            }
        }
        else {
            notify('Enter valid Student ID, Teacher Email, or Admin', '#f00');
        }
    };
}

// Session idle timeout - logout after 3 mins of inactivity
(function () {
    let idleTimer;

    function resetIdleTimer() {
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            // Clear session items related to login
            sessionStorage.removeItem('currentUser');
            sessionStorage.removeItem('currentRole');
            // Optional: notify user of logout
            alert('You have been logged out due to inactivity.');
            // Redirect to login page
            window.location.href = 'login.html';
        }, 3 * 60 * 1000); // 3 minutes
    }

    // Reset timer on these events
    ['mousemove', 'keydown', 'click', 'scroll'].forEach(event => {
        window.addEventListener(event, resetIdleTimer);
    });

    // Start the timer when this script runs
    resetIdleTimer();
})();