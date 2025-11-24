// js/admin.js - COMPLETE FILE
function notify(msg, color = '#0f0') {
    const notif = document.getElementById('notifications');
    notif.textContent = msg;
    notif.style.color = color;
    notif.style.display = 'block';
    setTimeout(() => { notif.style.display = 'none'; }, 3000);
}

// Check if admin is logged in
const currentUser = sessionStorage.getItem('currentUser');
const currentRole = sessionStorage.getItem('currentRole');

if (!currentUser || currentRole !== 'admin') {
    window.location.href = 'login.html';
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

let editingUser = null;
let editingRole = null;

// Load statistics
function loadStats() {
    const users = getUsers();
    document.getElementById('student-count').textContent = Object.keys(users.students).length;
    document.getElementById('teacher-count').textContent = Object.keys(users.teachers).length;
}

// Display students
function displayStudents(searchTerm = '') {
    const users = getUsers();
    const studentList = document.getElementById('student-list');
    const students = users.students;

    let html = '';

    for (let studentId in students) {
        const student = students[studentId];

        // Filter by search term
        if (searchTerm && !studentId.includes(searchTerm) && !student.name.toLowerCase().includes(searchTerm.toLowerCase())) {
            continue;
        }

        html += `
      <div class="user-card">
        <div class="user-info">
          <p>${student.name}</p>
          <p class="info-label">ID: ${studentId}</p>
          <p class="info-label">Email: ${student.email}</p>
          <p class="info-label">Password: ${student.password}</p>
          <p class="marks-count">Marks: ${Object.keys(student.marks).length} subjects</p>
        </div>
        <div class="user-actions">
          <button onclick="editUser('${studentId}', 'student')">Edit</button>
          <button class="delete-btn" onclick="deleteUser('${studentId}', 'student')">Delete</button>
        </div>
      </div>
    `;
    }

    if (html === '') {
        html = '<div class="empty-state">No students found</div>';
    }

    studentList.innerHTML = html;
}

// Display teachers
function displayTeachers(searchTerm = '') {
    const users = getUsers();
    const teacherList = document.getElementById('teacher-list');
    const teachers = users.teachers;

    let html = '';

    for (let email in teachers) {
        const teacher = teachers[email];

        // Filter by search term
        if (searchTerm && !email.includes(searchTerm) && !teacher.name.toLowerCase().includes(searchTerm.toLowerCase())) {
            continue;
        }

        html += `
      <div class="user-card">
        <div class="user-info">
          <p>${teacher.name}</p>
          <p class="info-label">Email: ${email}</p>
          <p class="info-label">Password: ${teacher.password}</p>
        </div>
        <div class="user-actions">
          <button onclick="editUser('${email}', 'teacher')">Edit</button>
          <button class="delete-btn" onclick="deleteUser('${email}', 'teacher')">Delete</button>
        </div>
      </div>
    `;
    }

    if (html === '') {
        html = '<div class="empty-state">No teachers found</div>';
    }

    teacherList.innerHTML = html;
}

// Edit user
window.editUser = function (userId, role) {
    const users = getUsers();
    editingUser = userId;
    editingRole = role;

    const user = role === 'student' ? users.students[userId] : users.teachers[userId];

    document.getElementById('edit-name').value = user.name;
    document.getElementById('edit-email').value = user.email;
    document.getElementById('edit-password').value = user.password;

    document.getElementById('edit-modal').style.display = 'flex';
};

// Save edited user
document.getElementById('save-edit-btn').onclick = () => {
    const users = getUsers();
    const name = document.getElementById('edit-name').value.trim();
    const password = document.getElementById('edit-password').value.trim();

    if (!name) {
        notify('Name cannot be empty', '#f00');
        return;
    }

    if (editingRole === 'student') {
        users.students[editingUser].name = name;
        if (password) {
            users.students[editingUser].password = password;
        }
    } else {
        users.teachers[editingUser].name = name;
        if (password) {
            users.teachers[editingUser].password = password;
        }
    }

    saveUsers(users);
    document.getElementById('edit-modal').style.display = 'none';
    notify('User updated successfully');
    loadStats();
    displayStudents();
    displayTeachers();
};

// Cancel edit
document.getElementById('cancel-edit-btn').onclick = () => {
    document.getElementById('edit-modal').style.display = 'none';
};

// Delete user
window.deleteUser = function (userId, role) {
    if (!confirm(`Are you sure you want to delete this ${role}?`)) {
        return;
    }

    const users = getUsers();

    if (role === 'student') {
        delete users.students[userId];
    } else {
        delete users.teachers[userId];
    }

    saveUsers(users);
    notify(`${role.charAt(0).toUpperCase() + role.slice(1)} deleted successfully`);
    loadStats();
    displayStudents();
    displayTeachers();
};

// Search functionality
document.getElementById('search-student').oninput = (e) => {
    displayStudents(e.target.value);
};

document.getElementById('search-teacher').oninput = (e) => {
    displayTeachers(e.target.value);
};

// Logout
document.getElementById('logout-btn').onclick = () => {
    sessionStorage.clear();
    window.location.href = 'login.html';
};

// Close modal on outside click
document.getElementById('edit-modal').onclick = (e) => {
    if (e.target.id === 'edit-modal') {
        document.getElementById('edit-modal').style.display = 'none';
    }
};

// Initialize
loadStats();
displayStudents();
displayTeachers();
