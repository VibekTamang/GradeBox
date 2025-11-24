// js/student.js - COMPLETE WITH RECHECK DELETE & EMAIL NOTIFICATIONS

function notify(msg, color = '#0f0') {
  const notif = document.getElementById('notifications');
  if (!notif) return;
  notif.textContent = msg;
  notif.style.color = color;
  notif.style.display = 'block';
  setTimeout(() => { notif.style.display = 'none'; }, 3000);
}

const currentUser = sessionStorage.getItem('currentUser');
const currentRole = sessionStorage.getItem('currentRole');

if (!currentUser || currentRole !== 'student') {
  window.location.href = 'login.html';
}

function getUsers() {
  return JSON.parse(localStorage.getItem('users')) || { students: {}, teachers: {} };
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

const users = getUsers();
const studentData = users.students[currentUser];

if (!studentData) {
  notify('Student data not found', '#f00');
  setTimeout(() => window.location.href = 'login.html', 2000);
} else {
  document.getElementById('student-name').textContent = studentData.name;
  document.getElementById('student-id').textContent = currentUser;
  loadOverview();
  displayMarks();
  loadModuleDropdown();
  displayMyRequests();
}

let selectedFile = null;

// ========== TAB SWITCHING ==========

window.switchTab = function (tabName) {
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  document.getElementById(`${tabName}-tab`).classList.add('active');

  if (tabName === 'overview') {
    loadOverview();
  } else if (tabName === 'recheck') {
    displayMyRequests();
  }
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    const tabName = btn.getAttribute('data-tab');
    switchTab(tabName);
  };
});

// ========== OVERVIEW TAB ==========

function loadOverview() {
  const moduleMarks = studentData.moduleMarks || {};
  const modulesCount = Object.keys(moduleMarks).length;

  let totalGrade = 0;
  for (let id in moduleMarks) {
    totalGrade += parseFloat(moduleMarks[id].finalGrade);
  }
  const averageGrade = modulesCount > 0 ? (totalGrade / modulesCount).toFixed(2) : 0;

  const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
  const myRechecks = rechecks.filter(r => r.studentId === currentUser);

  document.getElementById('modules-count').textContent = modulesCount;
  document.getElementById('average-grade').textContent = averageGrade + '%';
  document.getElementById('recheck-count').textContent = myRechecks.length;

  // Quick summary
  const summary = document.getElementById('quick-summary');
  if (modulesCount === 0) {
    summary.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">No modules enrolled yet</p>';
  } else {
    let html = '';
    for (let id in moduleMarks) {
      const mod = moduleMarks[id];
      let gradeClass = '';
      const grade = parseFloat(mod.finalGrade);
      if (grade >= 80) gradeClass = 'grade-excellent';
      else if (grade >= 60) gradeClass = 'grade-good';
      else if (grade >= 40) gradeClass = 'grade-average';
      else gradeClass = 'grade-poor';

      html += `<div style="display:flex; justify-content:space-between; padding:12px; margin:8px 0; background:#0a0a0a; border-radius:6px;">
        <span>${mod.moduleName}</span>
        <span class="grade-badge ${gradeClass}">${mod.finalGrade}%</span>
      </div>`;
    }
    summary.innerHTML = html;
  }
}

// ========== MARKS TAB ==========

function displayMarks() {
  const container = document.getElementById('marks-container');

  if (!studentData.moduleMarks || Object.keys(studentData.moduleMarks).length === 0) {
    container.innerHTML = '<p style="color:#888; padding:20px; text-align:center;">No marks uploaded yet</p>';
    return;
  }

  let html = '';

  for (let moduleId in studentData.moduleMarks) {
    const moduleMarks = studentData.moduleMarks[moduleId];

    html += `<div class="module-card">
      <div class="module-header">
        <h4 style="margin:0; color:#4a9eff;">${moduleMarks.moduleName}</h4>
        <div class="grade-display">${moduleMarks.finalGrade}%</div>
      </div>`;

    moduleMarks.cas.forEach(ca => {
      html += `<div class="ca-breakdown">
        <strong>CA${ca.caNumber}: ${ca.type}</strong> (${ca.percentage}% weight)<br>`;

      ca.assessments.forEach(assessment => {
        html += `<span style="color:#888; font-size:0.9rem;">${assessment.name}: ${assessment.marks}/${assessment.maxMarks}</span><br>`;
      });

      html += `<span style="color:#4a9eff; font-size:0.9rem;">Contribution: ${ca.contributionToFinal.toFixed(2)}%</span>
      </div>`;
    });

    html += `</div>`;
  }

  container.innerHTML = html;
}

// ========== RECHECK TAB ==========

function loadModuleDropdown() {
  const moduleSelect = document.getElementById('module-select');
  moduleSelect.innerHTML = '<option value="">Select Module</option>';

  if (!studentData.moduleMarks || Object.keys(studentData.moduleMarks).length === 0) {
    return;
  }

  for (let moduleId in studentData.moduleMarks) {
    const moduleMarks = studentData.moduleMarks[moduleId];
    const option = document.createElement('option');
    option.value = moduleId;
    option.textContent = `${moduleMarks.moduleName} (${moduleMarks.finalGrade}%)`;
    moduleSelect.appendChild(option);
  }
}

// File upload handling
const proofFileInput = document.getElementById('proof-file');
if (proofFileInput) {
  proofFileInput.onchange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      selectedFile = null;
      document.getElementById('file-preview').style.display = 'none';
      return;
    }

    // Check file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      notify('File size must be less than 10MB', '#f00');
      proofFileInput.value = '';
      return;
    }

    // Check file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      notify('Only images and PDF files are allowed', '#f00');
      proofFileInput.value = '';
      return;
    }

    selectedFile = file;
    document.getElementById('file-name').textContent = file.name;

    // Show preview
    const preview = document.getElementById('file-preview');
    preview.style.display = 'block';

    if (file.type === 'application/pdf') {
      preview.innerHTML = `<div class="preview-item">
        <span class="preview-icon">📄</span>
        <div class="preview-info">
          <p>${file.name}</p>
          <small>${(file.size / 1024).toFixed(2)} KB</small>
        </div>
        <button class="remove-file-btn" onclick="removeFile()">Remove</button>
      </div>`;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.innerHTML = `<div class="preview-item">
          <img src="${e.target.result}" alt="Preview" style="max-width:200px; max-height:200px; border-radius:4px;">
          <div class="preview-info">
            <p>${file.name}</p>
            <small>${(file.size / 1024).toFixed(2)} KB</small>
          </div>
          <button class="remove-file-btn" onclick="removeFile()">Remove</button>
        </div>`;
      };
      reader.readAsDataURL(file);
    }
  };
}

window.removeFile = function () {
  selectedFile = null;
  document.getElementById('proof-file').value = '';
  document.getElementById('file-name').textContent = 'Upload Proof (Image/PDF, max 10MB)';
  document.getElementById('file-preview').style.display = 'none';
};

// Submit recheck request
const submitRecheckBtn = document.getElementById('submit-recheck');
if (submitRecheckBtn) {
  submitRecheckBtn.onclick = () => {
    const moduleSelect = document.getElementById('module-select');
    const moduleId = moduleSelect.value;
    const moduleName = moduleSelect.options[moduleSelect.selectedIndex].text.split(' (')[0];
    const reason = document.getElementById('recheck-reason').value.trim();

    if (!moduleId) {
      notify('Select a module', '#f00');
      return;
    }

    if (!selectedFile) {
      notify('Upload proof file', '#f00');
      return;
    }

    let rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];

    const alreadyRequested = rechecks.some(req =>
      req.studentId === currentUser && req.moduleId === moduleId
    );

    if (alreadyRequested) {
      notify('You already submitted a recheck request for this module', '#f00');
      return;
    }

    // Convert file to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      rechecks.push({
        studentId: currentUser,
        studentName: studentData.name,
        moduleId: moduleId,
        subject: moduleName,
        reason: reason || 'No reason provided',
        proofFile: {
          name: selectedFile.name,
          type: selectedFile.type,
          size: selectedFile.size,
          data: e.target.result
        },
        timestamp: new Date().toLocaleString(),
        teacherReply: '',
        replyTimestamp: ''
      });

      localStorage.setItem('rechecks', JSON.stringify(rechecks));

      notify('Recheck request submitted successfully!');

      // Reset form
      moduleSelect.value = '';
      document.getElementById('recheck-reason').value = '';
      removeFile();

      displayMyRequests();
      loadOverview();
    };
    reader.readAsDataURL(selectedFile);
  };
}

function displayMyRequests() {
  const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
  const myRechecks = rechecks.filter(r => r.studentId === currentUser);
  const container = document.getElementById('my-requests');

  if (myRechecks.length === 0) {
    container.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">No recheck requests submitted</p>';
    return;
  }

  let html = '';
  myRechecks.forEach((req, localIdx) => {
    // Find global index
    const globalIdx = rechecks.findIndex(r =>
      r.studentId === req.studentId &&
      r.moduleId === req.moduleId &&
      r.timestamp === req.timestamp
    );

    const hasReply = req.teacherReply && req.teacherReply.trim() !== '';
    const fileSize = (req.proofFile.size / 1024).toFixed(2);

    html += `<div class="request-card">
      <div class="request-header">
        <strong style="font-size:1.05rem;">${req.subject}</strong>
        <span class="request-status status-pending">Pending</span>
      </div>
      
      <div style="margin:10px 0;">
        <p style="color:#888; margin:5px 0; font-size:0.9rem;">💭 Your reason: ${req.reason}</p>
        <p style="color:#888; margin:5px 0; font-size:0.85rem;">🕒 Submitted: ${req.timestamp}</p>
        <p style="color:#888; margin:5px 0; font-size:0.85rem;">📎 File: ${req.proofFile.name} (${fileSize} KB)</p>
      </div>
      
      ${hasReply ? `<div style="background:#1a4d1a; padding:15px; border-radius:6px; border-left:3px solid #0f0; margin:15px 0;">
        <p style="margin:0 0 5px 0; color:#0f0; font-size:0.85rem; font-weight:500;">✅ Teacher's Reply:</p>
        <p style="margin:0; color:#eee;">${req.teacherReply}</p>
        <p style="margin:8px 0 0 0; color:#888; font-size:0.8rem;">Replied on: ${req.replyTimestamp}</p>
      </div>` : `<div style="background:#0a0a0a; padding:15px; border-radius:6px; margin:15px 0;">
        <p style="margin:0; color:#888; font-size:0.9rem;">⏳ Waiting for teacher's response...</p>
      </div>`}
      
      <div class="request-actions">
        <button onclick="viewMyProof(${globalIdx})" style="background:#0a0a0a;">View Proof</button>
        <button onclick="deleteMyRequest(${globalIdx})" style="background:#8b0000;">Delete Request</button>
      </div>
    </div>`;
  });

  container.innerHTML = html;
  loadOverview();
}

// View own proof
window.viewMyProof = function (index) {
  const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
  const req = rechecks[index];

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.style.display = 'flex';

  let content = '';
  if (req.proofFile.type === 'application/pdf') {
    content = `<iframe src="${req.proofFile.data}" style="width:100%; height:500px; border:none; border-radius:4px;"></iframe>`;
  } else {
    content = `<img src="${req.proofFile.data}" alt="Proof" style="max-width:100%; max-height:500px; border-radius:4px; display:block; margin:0 auto;">`;
  }

  modal.innerHTML = `<div class="modal-content" style="max-width:800px;">
    <div class="modal-header">
      <h3>Your Submitted Proof</h3>
      <button onclick="this.closest('.modal').remove()" class="close-btn">×</button>
    </div>
    <div style="padding:20px; text-align:center; background:#0a0a0a; border-radius:8px; margin-bottom:15px;">
      ${content}
    </div>
    <div style="padding:15px; background:#0a0a0a; border-radius:8px;">
      <p style="margin:5px 0; color:#888;"><strong>Module:</strong> ${req.subject}</p>
      <p style="margin:5px 0; color:#888;"><strong>Your Reason:</strong> ${req.reason}</p>
      <p style="margin:5px 0; color:#888;"><strong>Submitted:</strong> ${req.timestamp}</p>
    </div>
  </div>`;

  document.body.appendChild(modal);

  modal.onclick = (e) => {
    if (e.target === modal) modal.remove();
  };
};

// Delete own recheck request
window.deleteMyRequest = function (index) {
  if (!confirm('Are you sure you want to delete this recheck request? This action cannot be undone.')) {
    return;
  }

  const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
  rechecks.splice(index, 1);
  localStorage.setItem('rechecks', JSON.stringify(rechecks));

  notify('Recheck request deleted successfully!');
  displayMyRequests();
  loadOverview();
};

// Logout
const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  logoutBtn.onclick = (e) => {
    e.preventDefault();
    if (confirm('Are you sure you want to logout?')) {
      sessionStorage.clear();
      window.location.href = 'login.html';
    }
  };
}

console.log('Student dashboard loaded for:', currentUser);
