// js/teacher.js - COMPLETE FIXED VERSION WITH ALL NEW FEATURES

function notify(msg, color = '#0f0') {
    const notif = document.getElementById('notifications');
    notif.textContent = msg;
    notif.style.color = color;
    notif.style.display = 'block';
    setTimeout(() => { notif.style.display = 'none'; }, 3000);
}

const currentUser = sessionStorage.getItem('currentUser');
const currentRole = sessionStorage.getItem('currentRole');

if (!currentUser || currentRole !== 'teacher') {
    window.location.href = 'login.html';
}

function getUsers() {
    return JSON.parse(localStorage.getItem('users')) || { students: {}, teachers: {} };
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

function getModules() {
    return JSON.parse(localStorage.getItem('modules')) || {};
}

function saveModules(modules) {
    localStorage.setItem('modules', JSON.stringify(modules));
}

function getClasses() {
    return JSON.parse(localStorage.getItem('classes')) || {};
}

function saveClasses(classes) {
    localStorage.setItem('classes', JSON.stringify(classes));
}

const users = getUsers();
const teacherData = users.teachers[currentUser];
document.getElementById('teacher-name').textContent = teacherData.name;

let selectedModuleId = null;
let selectedStudentId = null;

// ========== EMAIL NOTIFICATION ==========

async function sendGradeNotificationEmail(studentEmail, studentName, moduleName, finalGrade) {
    if (typeof EMAILJS_CONFIG === 'undefined') {
        console.log('EmailJS not configured');
        return false;
    }

    try {
        const templateParams = {
            to_email: studentEmail,
            to_name: studentName,
            user_name: studentName,
            module_name: moduleName,
            final_grade: finalGrade,
            message: `Your final marks for ${moduleName} have been uploaded. Your final grade is ${finalGrade}%. You can view the detailed breakdown on your dashboard.`
        };

        await emailjs.send(
            EMAILJS_CONFIG.serviceId,
            EMAILJS_CONFIG.templateId,
            templateParams
        );

        console.log('Grade notification sent to:', studentEmail);
        return true;
    } catch (error) {
        console.error('Failed to send email:', error);
        return false;
    }
}

// ========== TAB SWITCHING ==========

window.switchTab = function (tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');

    if (tabName === 'overview') {
        loadOverview();
    } else if (tabName === 'requests') {
        displayRechecks();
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
    const modules = getModules();
    const classes = getClasses();
    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];

    let modulesCount = 0;
    let classesCount = 0;
    let studentsCount = 0;

    for (let id in modules) {
        if (modules[id].teacher === currentUser) modulesCount++;
    }

    for (let id in classes) {
        if (classes[id].teacher === currentUser) {
            classesCount++;
            studentsCount += classes[id].students.length;
        }
    }

    document.getElementById('modules-count').textContent = modulesCount;
    document.getElementById('classes-count').textContent = classesCount;
    document.getElementById('students-count').textContent = studentsCount;
    document.getElementById('requests-count').textContent = rechecks.length;

    const activity = document.getElementById('recent-activity');
    if (rechecks.length === 0) {
        activity.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">No recent activity</p>';
    } else {
        let html = '';
        rechecks.slice(0, 5).forEach(req => {
            html += `<div style="padding:10px; margin:5px 0; background:#0a0a0a; border-left:3px solid #4a9eff; border-radius:4px;">
        <strong>${req.studentName}</strong> requested recheck for ${req.subject}
        <br><small style="color:#888;">${req.timestamp}</small>
      </div>`;
        });
        activity.innerHTML = html;
    }
}

loadOverview();

// ========== CLASS MANAGEMENT ==========

function loadClassSelectors() {
    const classes = getClasses();
    const selectors = [
        document.getElementById('class-selector'),
        document.getElementById('module-class'),
        document.getElementById('select-class-marks')
    ];

    selectors.forEach(selector => {
        if (!selector) return;
        const currentValue = selector.value;
        selector.innerHTML = selector.id === 'class-selector' ?
            '<option value="">Select a class to manage</option>' :
            selector.id === 'module-class' ?
                '<option value="">Assign to Class (Optional)</option>' :
                '<option value="">All Students</option>';

        for (let classId in classes) {
            const cls = classes[classId];
            if (cls.teacher === currentUser) {
                const option = document.createElement('option');
                option.value = classId;
                option.textContent = `Year ${cls.year} - ${cls.specialization} - Section ${cls.section}`;
                selector.appendChild(option);
            }
        }
        selector.value = currentValue;
    });
}

loadClassSelectors();

document.getElementById('create-class-btn').onclick = () => {
    const year = document.getElementById('class-year').value;
    const specialization = document.getElementById('class-specialization').value;
    const section = document.getElementById('class-section').value.trim().toUpperCase();

    if (!year || !specialization || !section) {
        notify('Select year, specialization and enter section', '#f00');
        return;
    }

    const classes = getClasses();
    const className = `Year ${year} - ${specialization} - Section ${section}`;
    const classId = `${currentUser}_Y${year}_${specialization}_${section}_${Date.now()}`;

    classes[classId] = {
        name: className,
        year: year,
        specialization: specialization,
        section: section,
        teacher: currentUser,
        students: []
    };

    saveClasses(classes);
    notify('Class created successfully!');

    document.getElementById('class-year').value = '';
    document.getElementById('class-specialization').value = '';
    document.getElementById('class-section').value = '';

    loadClassSelectors();
    loadOverview();
};

document.getElementById('class-selector').onchange = (e) => {
    const classId = e.target.value;

    if (!classId) {
        document.getElementById('class-details').style.display = 'none';
        return;
    }

    const classes = getClasses();
    const cls = classes[classId];

    document.getElementById('class-display-name').textContent = cls.name;
    document.getElementById('class-student-count').textContent = `${cls.students.length} students`;
    displayClassStudents(classId);
    document.getElementById('class-details').style.display = 'block';
};

function displayClassStudents(classId) {
    const classes = getClasses();
    const cls = classes[classId];
    const container = document.getElementById('class-students-list');
    const users = getUsers();

    if (cls.students.length === 0) {
        container.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">No students in this class</p>';
        return;
    }

    let html = '';
    cls.students.forEach(studentId => {
        const student = users.students[studentId];
        if (student) {
            html += `<div class="class-student-item">
        <span>${student.name} (${studentId})</span>
        <button onclick="removeStudentFromClass('${classId}', '${studentId}')">Remove</button>
      </div>`;
        }
    });

    container.innerHTML = html;
}

document.getElementById('add-student-btn').onclick = () => {
    const classId = document.getElementById('class-selector').value;
    const studentId = document.getElementById('add-student-id').value.trim();

    if (!classId) {
        notify('Select a class first', '#f00');
        return;
    }

    if (!studentId) {
        notify('Enter student ID', '#f00');
        return;
    }

    const users = getUsers();
    if (!users.students[studentId]) {
        notify('Student ID not found', '#f00');
        return;
    }

    const classes = getClasses();
    if (classes[classId].students.includes(studentId)) {
        notify('Student already in this class', '#f00');
        return;
    }

    classes[classId].students.push(studentId);
    saveClasses(classes);

    notify('Student added to class!');
    document.getElementById('add-student-id').value = '';
    document.getElementById('class-student-count').textContent = `${classes[classId].students.length} students`;
    displayClassStudents(classId);
    loadOverview();
};

window.removeStudentFromClass = function (classId, studentId) {
    if (!confirm('Remove this student from class?')) return;

    const classes = getClasses();
    classes[classId].students = classes[classId].students.filter(id => id !== studentId);
    saveClasses(classes);

    notify('Student removed from class');
    document.getElementById('class-student-count').textContent = `${classes[classId].students.length} students`;
    displayClassStudents(classId);
    loadOverview();
};

// ========== MODULE CONFIGURATION ==========

function setupCalculations() {
    for (let i = 1; i <= 4; i++) {
        const countInput = document.getElementById(`ca${i}-count`);
        const marksInput = document.getElementById(`ca${i}-marks`);
        const percentageInput = document.getElementById(`ca${i}-percentage`);
        const totalSpan = document.getElementById(`ca${i}-total`);
        const weightDisplay = document.getElementById(`ca${i}-weight-display`);

        const calculate = () => {
            const count = parseInt(countInput.value) || 0;
            const marks = parseInt(marksInput.value) || 0;
            const percentage = percentageInput.value || '0';

            totalSpan.textContent = count * marks;
            weightDisplay.textContent = percentage + '%';
            calculateTotalPercentage();
        };

        countInput.oninput = calculate;
        marksInput.oninput = calculate;
        percentageInput.oninput = calculate;
    }
}

function calculateTotalPercentage() {
    let total = 0;
    for (let i = 1; i <= 4; i++) {
        const percentage = parseInt(document.getElementById(`ca${i}-percentage`).value) || 0;
        total += percentage;
    }

    const display = document.getElementById('total-percentage');
    display.textContent = total + '%';

    if (total === 100) {
        display.classList.add('valid');
        display.classList.remove('invalid');
    } else {
        display.classList.add('invalid');
        display.classList.remove('valid');
    }
}

setupCalculations();

document.getElementById('save-module-btn').onclick = () => {
    const moduleName = document.getElementById('module-name').value.trim();
    const classId = document.getElementById('module-class').value;

    if (!moduleName) {
        notify('Enter module name', '#f00');
        return;
    }

    const totalPercentage = parseInt(document.getElementById('total-percentage').textContent);

    if (totalPercentage !== 100) {
        notify('Total percentage must equal 100%', '#f00');
        return;
    }

    const moduleConfig = {
        name: moduleName,
        teacher: currentUser,
        classId: classId || null,
        cas: []
    };

    for (let i = 1; i <= 4; i++) {
        const type = document.getElementById(`ca${i}-type`).value;
        const count = parseInt(document.getElementById(`ca${i}-count`).value) || 0;
        const marks = parseInt(document.getElementById(`ca${i}-marks`).value) || 0;
        const percentage = parseInt(document.getElementById(`ca${i}-percentage`).value) || 0;

        if (type && count > 0 && marks > 0 && percentage > 0) {
            moduleConfig.cas.push({
                caNumber: i,
                type: type,
                count: count,
                marksPerAssessment: marks,
                totalMarks: count * marks,
                percentage: percentage
            });
        }
    }

    if (moduleConfig.cas.length === 0) {
        notify('Configure at least one CA component', '#f00');
        return;
    }

    const modules = getModules();
    const moduleId = `${currentUser}_${moduleName.replace(/\s+/g, '_')}_${Date.now()}`;
    modules[moduleId] = moduleConfig;
    saveModules(modules);

    notify('Module configuration saved!');
    loadModuleSelector();
    loadOverview();

    document.getElementById('module-name').value = '';
    document.getElementById('module-class').value = '';
    for (let i = 1; i <= 4; i++) {
        document.getElementById(`ca${i}-type`).value = '';
        document.getElementById(`ca${i}-count`).value = '';
        document.getElementById(`ca${i}-marks`).value = '';
        document.getElementById(`ca${i}-percentage`).value = '';
        document.getElementById(`ca${i}-total`).textContent = '0';
        document.getElementById(`ca${i}-weight-display`).textContent = '0%';
    }
    calculateTotalPercentage();
};

// ========== MARKS MANAGEMENT ==========

function loadModuleSelector() {
    const modules = getModules();
    const selector = document.getElementById('select-module');

    selector.innerHTML = '<option value="">Choose a module</option>';

    for (let moduleId in modules) {
        const mod = modules[moduleId];
        if (mod.teacher === currentUser) {
            const option = document.createElement('option');
            option.value = moduleId;
            option.textContent = mod.name;
            selector.appendChild(option);
        }
    }
}

loadModuleSelector();

document.getElementById('select-module').onchange = (e) => {
    selectedModuleId = e.target.value;

    if (!selectedModuleId) {
        document.getElementById('students-marks-table').innerHTML = '';
        document.getElementById('select-class-marks').style.display = 'none';
        return;
    }

    const modules = getModules();
    const selectedModule = modules[selectedModuleId];

    if (selectedModule.classId) {
        document.getElementById('select-class-marks').style.display = 'none';
        displayStudentsTable(selectedModuleId, selectedModule.classId);
    } else {
        document.getElementById('select-class-marks').style.display = 'block';
        document.getElementById('select-class-marks').value = '';
        document.getElementById('students-marks-table').innerHTML = '<div class="card"><p style="color:#888; text-align:center; padding:20px;">Select a class to view students</p></div>';
    }
};

document.getElementById('select-class-marks').onchange = (e) => {
    const classId = e.target.value;
    if (selectedModuleId) {
        displayStudentsTable(selectedModuleId, classId);
    }
};

function displayStudentsTable(moduleId, classId) {
    const modules = getModules();
    const selectedModule = modules[moduleId];
    const classes = getClasses();
    const cls = classId ? classes[classId] : null;
    const users = getUsers();

    let students = [];

    if (cls) {
        students = cls.students.map(id => ({ id, data: users.students[id] })).filter(s => s.data);
    } else {
        for (let id in users.students) {
            students.push({ id, data: users.students[id] });
        }
    }

    if (students.length === 0) {
        document.getElementById('students-marks-table').innerHTML = '<div class="card"><p style="color:#888; text-align:center; padding:20px;">No students found</p></div>';
        return;
    }

    let html = '<div class="card"><table class="students-table"><thead><tr>';
    html += '<th>Student ID</th><th>Name</th><th>Final Grade</th><th>Actions</th>';
    html += '</tr></thead><tbody>';

    students.forEach(student => {
        const studentMarks = student.data.moduleMarks && student.data.moduleMarks[moduleId];
        const finalGrade = studentMarks ? studentMarks.finalGrade : '-';

        let gradeClass = '';
        if (finalGrade !== '-') {
            const grade = parseFloat(finalGrade);
            if (grade >= 80) gradeClass = 'grade-excellent';
            else if (grade >= 60) gradeClass = 'grade-good';
            else if (grade >= 40) gradeClass = 'grade-average';
            else gradeClass = 'grade-poor';
        }

        html += `<tr>
      <td>${student.id}</td>
      <td>${student.data.name}</td>
      <td><span class="grade-badge ${gradeClass}">${finalGrade}${finalGrade !== '-' ? '%' : ''}</span></td>
      <td>
        <button onclick="openMarksModal('${moduleId}', '${student.id}')">
          ${studentMarks ? 'Edit' : 'Add'} Marks
        </button>
        ${studentMarks ? `<button onclick="viewMarksDetails('${moduleId}', '${student.id}')" style="background:#0a0a0a;">View</button>` : ''}
      </td>
    </tr>`;
    });

    html += '</tbody></table></div>';
    document.getElementById('students-marks-table').innerHTML = html;
}

window.openMarksModal = function (moduleId, studentId) {
    selectedModuleId = moduleId;
    selectedStudentId = studentId;

    const users = getUsers();
    const modules = getModules();
    const student = users.students[studentId];
    const moduleData = modules[moduleId];

    document.getElementById('modal-student-name').textContent = `${student.name} (${studentId})`;

    const existingMarks = student.moduleMarks && student.moduleMarks[moduleId];

    let html = '';

    moduleData.cas.forEach(ca => {
        const existingCA = existingMarks ? existingMarks.cas.find(c => c.caNumber === ca.caNumber) : null;

        html += `<div class="marks-input-group">
      <h4>CA${ca.caNumber}: ${ca.type} (${ca.percentage}%)</h4>`;

        for (let i = 1; i <= ca.count; i++) {
            const existingAssessment = existingCA ? existingCA.assessments[i - 1] : null;
            const existingValue = existingAssessment ? existingAssessment.marks : '';

            html += `<div class="assessment-input">
        <label>${ca.type} ${i} (max: ${ca.marksPerAssessment}):</label>
        <input type="number" 
               class="modal-mark-input"
               data-ca="${ca.caNumber}"
               data-assessment="${i}"
               min="0" 
               max="${ca.marksPerAssessment}" 
               value="${existingValue}"
               placeholder="0-${ca.marksPerAssessment}" />
      </div>`;
        }

        html += '</div>';
    });

    document.getElementById('modal-marks-inputs').innerHTML = html;

    document.querySelectorAll('.modal-mark-input').forEach(input => {
        input.oninput = calculateModalFinalGrade;
    });

    calculateModalFinalGrade();
    document.getElementById('marks-modal').style.display = 'flex';
};

function calculateModalFinalGrade() {
    const modules = getModules();
    const moduleData = modules[selectedModuleId];

    let finalGrade = 0;

    moduleData.cas.forEach(ca => {
        let caTotal = 0;

        for (let i = 1; i <= ca.count; i++) {
            const input = document.querySelector(`.modal-mark-input[data-ca="${ca.caNumber}"][data-assessment="${i}"]`);
            const mark = parseFloat(input.value) || 0;
            caTotal += mark;
        }

        const caPercentage = (caTotal / ca.totalMarks) * 100;
        const contributionToFinal = (caPercentage * ca.percentage) / 100;
        finalGrade += contributionToFinal;
    });

    document.getElementById('modal-final-grade').textContent = finalGrade.toFixed(2) + '%';
}

// Check if all marks are entered for a module
function areAllMarksEntered(moduleData, studentMarks) {
    if (!studentMarks || !studentMarks.cas) return false;

    // Check if all CA components have marks
    for (let ca of moduleData.cas) {
        const studentCA = studentMarks.cas.find(c => c.caNumber === ca.caNumber);
        if (!studentCA) return false;

        // Check if all assessments have marks
        for (let assessment of studentCA.assessments) {
            if (assessment.marks === 0 || assessment.marks === '') return false;
        }
    }

    return true;
}

document.getElementById('save-marks-btn').onclick = async () => {
    const modules = getModules();
    const users = getUsers();
    const moduleData = modules[selectedModuleId];

    const studentMarks = {
        moduleName: moduleData.name,
        cas: [],
        finalGrade: 0
    };

    let finalGrade = 0;

    moduleData.cas.forEach(ca => {
        const caMarks = {
            caNumber: ca.caNumber,
            type: ca.type,
            assessments: [],
            total: 0,
            percentage: ca.percentage,
            contributionToFinal: 0
        };

        let caTotal = 0;

        for (let i = 1; i <= ca.count; i++) {
            const input = document.querySelector(`.modal-mark-input[data-ca="${ca.caNumber}"][data-assessment="${i}"]`);
            const mark = parseFloat(input.value) || 0;

            if (mark > ca.marksPerAssessment) {
                notify(`CA${ca.caNumber} exceeds max marks`, '#f00');
                return;
            }

            caMarks.assessments.push({
                name: `${ca.type} ${i}`,
                marks: mark,
                maxMarks: ca.marksPerAssessment
            });

            caTotal += mark;
        }

        caMarks.total = caTotal;
        const caPercentage = (caTotal / ca.totalMarks) * 100;
        const contributionToFinal = (caPercentage * ca.percentage) / 100;
        caMarks.contributionToFinal = contributionToFinal;
        finalGrade += contributionToFinal;

        studentMarks.cas.push(caMarks);
    });

    studentMarks.finalGrade = finalGrade.toFixed(2);

    if (!users.students[selectedStudentId].moduleMarks) {
        users.students[selectedStudentId].moduleMarks = {};
    }

    users.students[selectedStudentId].moduleMarks[selectedModuleId] = studentMarks;
    saveUsers(users);

    // Check if all marks are entered and send email
    if (areAllMarksEntered(moduleData, studentMarks)) {
        const student = users.students[selectedStudentId];
        notify('Marks saved! Sending notification email...');

        const emailSent = await sendGradeNotificationEmail(
            student.email,
            student.name,
            moduleData.name,
            studentMarks.finalGrade
        );

        if (emailSent) {
            notify('Marks saved and email notification sent!');
        } else {
            notify('Marks saved successfully!');
        }
    } else {
        notify('Marks saved successfully!');
    }

    closeMarksModal();

    const refreshModule = modules[selectedModuleId];
    if (refreshModule.classId) {
        displayStudentsTable(selectedModuleId, refreshModule.classId);
    } else {
        const classId = document.getElementById('select-class-marks').value;
        displayStudentsTable(selectedModuleId, classId);
    }
};

window.closeMarksModal = function () {
    document.getElementById('marks-modal').style.display = 'none';
    selectedStudentId = null;
};

window.viewMarksDetails = function (moduleId, studentId) {
    const users = getUsers();
    const student = users.students[studentId];
    const studentMarks = student.moduleMarks[moduleId];

    let html = `<div class="card"><div style="padding:20px; background:#0a0a0a; margin:10px 0; border-radius:4px;">
    <h4>${student.name} - ${studentMarks.moduleName}</h4>`;

    studentMarks.cas.forEach(ca => {
        html += `<div style="margin:15px 0; padding:15px; background:#111; border-radius:4px;">
      <strong>CA${ca.caNumber}: ${ca.type}</strong> (${ca.percentage}%)<br>`;

        ca.assessments.forEach(assessment => {
            html += `<span style="color:#888;">${assessment.name}: ${assessment.marks}/${assessment.maxMarks}</span><br>`;
        });

        html += `<span style="color:#4a9eff;">Contribution: ${ca.contributionToFinal.toFixed(2)}%</span>
    </div>`;
    });

    html += `<div style="text-align:center; margin-top:20px; padding:15px; background:#111; border-radius:4px;">
    <strong style="font-size:1.2rem;">Final: <span style="color:#4a9eff;">${studentMarks.finalGrade}%</span></strong>
  </div></div>
  <button onclick="document.getElementById('select-module').dispatchEvent(new Event('change'))">Back to Students</button>
  </div>`;

    document.getElementById('students-marks-table').innerHTML = html;
};

// ========== RECHECK REQUESTS ==========

function displayRechecks() {
    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
    const container = document.getElementById('recheck-notifications');

    if (rechecks.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#888; padding:20px;">No recheck requests</p>';
        loadOverview();
        return;
    }

    let html = '';
    rechecks.forEach((req, idx) => {
        const fileType = req.proofFile.type.includes('pdf') ? 'PDF' : 'Image';
        const fileSize = (req.proofFile.size / 1024).toFixed(2);
        const hasReply = req.teacherReply && req.teacherReply.trim() !== '';

        html += `<div style="background:#0a0a0a; padding:20px; margin:15px 0; border-radius:8px; border-left:3px solid #4a9eff;">
      <div style="display:flex; justify-content:space-between; align-items:start; gap:20px; margin-bottom:15px;">
        <div style="flex:1;">
          <p style="margin:0 0 8px 0;"><strong style="font-size:1.1rem;">${req.studentName}</strong> <span style="color:#888;">(${req.studentId})</span></p>
          <p style="color:#4a9eff; font-size:0.95rem; margin:5px 0;">📚 Module: ${req.subject}</p>
          <p style="color:#888; font-size:0.9rem; margin:5px 0;">💭 Reason: ${req.reason}</p>
          <p style="color:#888; font-size:0.85rem; margin:5px 0;">🕒 ${req.timestamp}</p>
          <p style="color:#888; font-size:0.9rem; margin:8px 0 0 0;">📎 ${req.proofFile.name} <span style="color:#666;">(${fileSize} KB)</span></p>
        </div>
      </div>
      
      ${hasReply ? `<div style="background:#111; padding:15px; border-radius:6px; border-left:3px solid #0f0; margin:15px 0;">
        <p style="margin:0; color:#888; font-size:0.85rem;">Teacher's Reply:</p>
        <p style="margin:5px 0 0 0; color:#eee;">${req.teacherReply}</p>
      </div>` : ''}
      
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:15px;">
        <button onclick="viewProof(${idx})" style="flex:1; min-width:120px; padding:10px 15px;">View Proof</button>
        <button onclick="downloadProof(${idx})" style="flex:1; min-width:120px; padding:10px 15px; background:#0a0a0a;">Download</button>
        <button onclick="replyToRequest(${idx})" style="flex:1; min-width:120px; padding:10px 15px; background:#1a4d1a;">${hasReply ? 'Edit Reply' : 'Reply'}</button>
        <button onclick="deleteRequest(${idx})" style="flex:1; min-width:120px; padding:10px 15px; background:#8b0000;">Delete</button>
      </div>
    </div>`;
    });

    container.innerHTML = html;
    loadOverview();
}

displayRechecks();

// View proof in modal
window.viewProof = function (index) {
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
      <h3>Proof from ${req.studentName}</h3>
      <button onclick="this.closest('.modal').remove()" class="close-btn">×</button>
    </div>
    <div style="padding:20px; text-align:center; background:#0a0a0a; border-radius:8px; margin-bottom:15px;">
      ${content}
    </div>
    <div style="padding:15px; background:#0a0a0a; border-radius:8px;">
      <p style="margin:5px 0; color:#888;"><strong>Module:</strong> ${req.subject}</p>
      <p style="margin:5px 0; color:#888;"><strong>Reason:</strong> ${req.reason}</p>
      <p style="margin:5px 0; color:#888;"><strong>Submitted:</strong> ${req.timestamp}</p>
    </div>
  </div>`;

    document.body.appendChild(modal);

    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
};

// Download proof
window.downloadProof = function (index) {
    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
    const req = rechecks[index];

    const link = document.createElement('a');
    link.href = req.proofFile.data;
    link.download = req.proofFile.name;
    link.click();

    notify('File downloaded!');
};

// Reply to recheck request
window.replyToRequest = function (index) {
    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
    const req = rechecks[index];

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';

    modal.innerHTML = `<div class="modal-content" style="max-width:600px;">
    <div class="modal-header">
      <h3>Reply to ${req.studentName}</h3>
      <button onclick="this.closest('.modal').remove()" class="close-btn">×</button>
    </div>
    <div style="padding:20px;">
      <p style="color:#888; margin-bottom:15px;">Module: <strong style="color:#4a9eff;">${req.subject}</strong></p>
      <p style="color:#888; margin-bottom:15px;">Student's Reason: <em>${req.reason}</em></p>
      <textarea id="reply-message" placeholder="Type your reply message here..." rows="5" style="width:100%; padding:12px; background:#0a0a0a; border:1px solid #333; color:#eee; border-radius:6px; font-family:inherit; resize:vertical;">${req.teacherReply || ''}</textarea>
      <button onclick="saveReply(${index})" class="primary-btn large" style="margin-top:15px;">Send Reply</button>
    </div>
  </div>`;

    document.body.appendChild(modal);

    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
};

window.saveReply = function (index) {
    const message = document.getElementById('reply-message').value.trim();

    if (!message) {
        notify('Please enter a reply message', '#f00');
        return;
    }

    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
    rechecks[index].teacherReply = message;
    rechecks[index].replyTimestamp = new Date().toLocaleString();
    localStorage.setItem('rechecks', JSON.stringify(rechecks));

    document.querySelectorAll('.modal').forEach(m => m.remove());
    notify('Reply sent successfully!');
    displayRechecks();
};

// Delete recheck request
window.deleteRequest = function (index) {
    if (!confirm('Are you sure you want to delete this recheck request? This action cannot be undone.')) {
        return;
    }

    const rechecks = JSON.parse(localStorage.getItem('rechecks')) || [];
    const deletedReq = rechecks[index];

    rechecks.splice(index, 1);
    localStorage.setItem('rechecks', JSON.stringify(rechecks));

    notify('Recheck request deleted');
    displayRechecks();
};

// ========== LOGOUT ==========

document.getElementById('logout-btn').onclick = (e) => {
    e.preventDefault();
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.clear();
        window.location.href = 'login.html';
    }
};
