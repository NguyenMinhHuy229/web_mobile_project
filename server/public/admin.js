// =====================================================================
// XU LY TRANG QUAN TRI (/admin)
// =====================================================================

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('admin-page');
  if (!root) return;

  const { escapeHtml, showToast, apiFetch } = window.App;
  let studentsCache = [];

  // Chuyen doi giua 5 tab quan tri
  function switchTab(tabId) {
    document.querySelectorAll('#admin-tabs .pill-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    document.querySelectorAll('.admin-panel').forEach((p) => {
      p.classList.toggle('active', p.id === tabId);
    });
  }

  document.querySelectorAll('#admin-tabs .pill-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // 1. Tai 4 con so thong ke (gom tong view toan Website)
  async function loadOverview() {
    const data = await apiFetch('/api/admin/overview');
    document.getElementById('stat-views').textContent = String(data.total_views);
    document.getElementById('stat-students').textContent = String(data.total_students);
    document.getElementById('stat-comments').textContent = String(data.total_comments);
    document.getElementById('stat-contacts').textContent = String(data.total_contacts);
  }

  // 2. Tai danh sach hoc sinh
  async function loadStudents() {
    const data = await apiFetch('/api/admin/students');
    studentsCache = data.students || [];

    const tbody = document.getElementById('admin-students-tbody');
    if (studentsCache.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4">Chưa có học sinh nào.</td></tr>';
    } else {
      tbody.innerHTML = studentsCache
        .map(
          (s) => `<tr>
            <td><strong>${escapeHtml(s.student_code)}</strong></td>
            <td>${escapeHtml(s.full_name)}</td>
            <td>${escapeHtml(s.class_name)}</td>
            <td>
              <div class="action-row">
                <a class="btn btn-primary btn-sm" href="/student/${encodeURIComponent(s.student_code)}">Xem trang</a>
                <button type="button" class="btn btn-secondary btn-sm" data-edit="${escapeHtml(s.student_code)}">Sửa</button>
                <button type="button" class="btn btn-accent btn-sm" data-grade="${escapeHtml(s.student_code)}">Điểm</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-student="${escapeHtml(s.student_code)}">Xóa</button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    // Do du lieu vao dropdown chon hoc sinh o tab Nhap diem
    const grSelect = document.getElementById('gr-student');
    const prev = grSelect.value;
    grSelect.innerHTML = studentsCache
      .map(
        (s) =>
          `<option value="${escapeHtml(s.student_code)}">${escapeHtml(s.student_code)} — ${escapeHtml(s.full_name)} (${escapeHtml(s.class_name)})</option>`
      )
      .join('');
    if (prev && studentsCache.some((s) => s.student_code === prev)) {
      grSelect.value = prev;
    }

    if (grSelect.value) {
      await loadSelectedStudentGrades();
    }
  }

  function resetStudentForm() {
    document.getElementById('st-edit-mode').value = 'create';
    document.getElementById('student-form-title').textContent = 'Thêm Học Sinh Mới';
    document.getElementById('st-submit-btn').textContent = 'Thêm Học Sinh';
    document.getElementById('st-cancel-btn').style.display = 'none';
    document.getElementById('st-code').disabled = false;
    document.getElementById('st-pass-wrap').style.display = 'flex';
    document.getElementById('student-form').reset();
    document.getElementById('st-year').value = '2026-2027';
  }

  document.getElementById('st-cancel-btn').addEventListener('click', resetStudentForm);

  document.getElementById('student-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = document.getElementById('st-edit-mode').value;
    const code = document.getElementById('st-code').value.trim().toUpperCase();
    const payload = {
      student_code: code,
      full_name: document.getElementById('st-name').value.trim(),
      class_name: document.getElementById('st-class').value.trim(),
      school_year: document.getElementById('st-year').value.trim() || '2026-2027',
      teacher_note: document.getElementById('st-note').value.trim(),
    };

    try {
      if (mode === 'edit') {
        const res = await apiFetch(`/api/admin/students/${encodeURIComponent(code)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(res.message);
      } else {
        const pwd = document.getElementById('st-password').value.trim();
        if (pwd) payload.password = pwd;
        const res = await apiFetch('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(res.message);
      }
      resetStudentForm();
      await Promise.all([loadOverview(), loadStudents()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Xu ly nut Sua / Diem / Xoa trong bang danh sach hoc sinh
  document.getElementById('admin-students-tbody').addEventListener('click', async (e) => {
    const editCode = e.target.dataset.edit;
    if (editCode) {
      const st = studentsCache.find((s) => s.student_code === editCode);
      if (!st) return;
      document.getElementById('st-edit-mode').value = 'edit';
      document.getElementById('student-form-title').textContent = `Cập Nhật Hồ Sơ ${st.student_code}`;
      document.getElementById('st-submit-btn').textContent = 'Lưu Thay Đổi';
      document.getElementById('st-cancel-btn').style.display = 'inline-flex';
      document.getElementById('st-code').value = st.student_code;
      document.getElementById('st-code').disabled = true;
      document.getElementById('st-pass-wrap').style.display = 'none';
      document.getElementById('st-name').value = st.full_name;
      document.getElementById('st-class').value = st.class_name;
      document.getElementById('st-year').value = st.school_year;
      document.getElementById('st-note').value = st.teacher_note || '';
      return;
    }

    const gradeCode = e.target.dataset.grade;
    if (gradeCode) {
      document.getElementById('gr-student').value = gradeCode;
      switchTab('grades-section');
      await loadSelectedStudentGrades();
      return;
    }

    const delCode = e.target.dataset.delStudent;
    if (delCode) {
      if (!confirm(`Xóa học sinh ${delCode}? Tài khoản, bảng điểm và bình luận của học sinh này cũng sẽ bị xóa.`)) {
        return;
      }
      try {
        const res = await apiFetch(`/api/admin/students/${encodeURIComponent(delCode)}`, { method: 'DELETE' });
        showToast(res.message);
        await Promise.all([loadOverview(), loadStudents(), loadComments()]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  // 3. Nhap / sua / xoa diem
  async function loadSelectedStudentGrades() {
    const code = document.getElementById('gr-student').value;
    const sem = document.getElementById('gr-semester').value;
    const tbody = document.getElementById('admin-grades-tbody');
    if (!code) {
      tbody.innerHTML = '<tr><td colspan="6">Chưa có học sinh.</td></tr>';
      return;
    }

    try {
      const data = await apiFetch(`/api/students/${encodeURIComponent(code)}`);
      const list = data.grades[sem] || [];
      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6">Chưa có điểm ${escapeHtml(sem)} cho ${escapeHtml(code)}.</td></tr>`;
        return;
      }

      tbody.innerHTML = list
        .map(
          (g) => `<tr>
            <td><strong>${escapeHtml(g.subject_name)}</strong></td>
            <td>${g.tx_score.toFixed(2)}</td>
            <td>${g.midterm_score.toFixed(2)}</td>
            <td>${g.final_score.toFixed(2)}</td>
            <td><strong>${g.avg_score.toFixed(2)}</strong></td>
            <td>
              <div class="action-row">
                <button type="button" class="btn btn-secondary btn-sm"
                  data-fill-sub="${escapeHtml(g.subject_name)}"
                  data-fill-tx="${g.tx_score}"
                  data-fill-mid="${g.midterm_score}"
                  data-fill-fin="${g.final_score}">Sửa</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-grade="${g.id}">Xóa</button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  document.getElementById('gr-student').addEventListener('change', loadSelectedStudentGrades);
  document.getElementById('gr-semester').addEventListener('change', loadSelectedStudentGrades);

  document.getElementById('grade-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      student_code: document.getElementById('gr-student').value,
      semester: document.getElementById('gr-semester').value,
      subject_name: document.getElementById('gr-subject').value,
      tx_score: Number(document.getElementById('gr-tx').value),
      midterm_score: Number(document.getElementById('gr-mid').value),
      final_score: Number(document.getElementById('gr-final').value),
    };
    try {
      const res = await apiFetch('/api/admin/grades', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast(res.message);
      await loadSelectedStudentGrades();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('admin-grades-tbody').addEventListener('click', async (e) => {
    if (e.target.dataset.fillSub) {
      document.getElementById('gr-subject').value = e.target.dataset.fillSub;
      document.getElementById('gr-tx').value = e.target.dataset.fillTx;
      document.getElementById('gr-mid').value = e.target.dataset.fillMid;
      document.getElementById('gr-final').value = e.target.dataset.fillFin;
      return;
    }
    const delId = e.target.dataset.delGrade;
    if (delId) {
      if (!confirm('Xóa dòng điểm này?')) return;
      try {
        const res = await apiFetch(`/api/admin/grades/${encodeURIComponent(delId)}`, { method: 'DELETE' });
        showToast(res.message);
        await loadSelectedStudentGrades();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  // 4. Cap nhat noi dung cac trang
  async function loadSiteInfo() {
    const data = await apiFetch('/api/info');
    document.getElementById('info-home').value = data.info.home_intro || '';
    document.getElementById('info-about').value = data.info.about_intro || '';
    document.getElementById('info-contact').value = data.info.contact_info || '';
  }

  document.getElementById('content-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/info', {
        method: 'PUT',
        body: JSON.stringify({
          home_intro: document.getElementById('info-home').value.trim(),
          about_intro: document.getElementById('info-about').value.trim(),
          contact_info: document.getElementById('info-contact').value.trim(),
        }),
      });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 5. Danh sach & xoa binh luan
  async function loadComments() {
    const data = await apiFetch('/api/admin/comments');
    const tbody = document.getElementById('admin-comments-tbody');
    if (!data.comments || data.comments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7">Chưa có bình luận nào.</td></tr>';
      return;
    }
    tbody.innerHTML = data.comments
      .map(
        (c) => `<tr>
          <td><a href="/student/${encodeURIComponent(c.student_code)}"><strong>${escapeHtml(c.student_code)}</strong></a></td>
          <td>${escapeHtml(c.author_name)}</td>
          <td>${escapeHtml(c.author_email)}</td>
          <td><span class="stars">${'★'.repeat(c.rating)}</span> (${c.rating}/5)</td>
          <td>${escapeHtml(c.content)}</td>
          <td>${escapeHtml(new Date(c.created_at).toLocaleString('vi-VN'))}</td>
          <td><button type="button" class="btn btn-danger btn-sm" data-del-comment="${c.id}">Xóa</button></td>
        </tr>`
      )
      .join('');
  }

  document.getElementById('admin-comments-tbody').addEventListener('click', async (e) => {
    const id = e.target.dataset.delComment;
    if (!id) return;
    if (!confirm('Xác nhận xóa bình luận này?')) return;
    try {
      const res = await apiFetch(`/api/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast(res.message);
      await Promise.all([loadOverview(), loadComments()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 6. Danh sach & xoa y kien lien he
  async function loadContacts() {
    const data = await apiFetch('/api/admin/contacts');
    const tbody = document.getElementById('admin-contacts-tbody');
    if (!data.contacts || data.contacts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">Chưa có tin nhắn liên hệ nào.</td></tr>';
      return;
    }
    tbody.innerHTML = data.contacts
      .map(
        (ct) => `<tr>
          <td><strong>${escapeHtml(ct.sender_name)}</strong></td>
          <td>${escapeHtml(ct.email)}</td>
          <td>${escapeHtml(ct.message)}</td>
          <td>${escapeHtml(new Date(ct.created_at).toLocaleString('vi-VN'))}</td>
          <td><button type="button" class="btn btn-danger btn-sm" data-del-contact="${ct.id}">Xóa</button></td>
        </tr>`
      )
      .join('');
  }

  document.getElementById('admin-contacts-tbody').addEventListener('click', async (e) => {
    const id = e.target.dataset.delContact;
    if (!id) return;
    if (!confirm('Xác nhận xóa tin nhắn liên hệ này?')) return;
    try {
      const res = await apiFetch(`/api/admin/contacts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      showToast(res.message);
      await Promise.all([loadOverview(), loadContacts()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Tai toan bo du lieu ban dau
  try {
    await Promise.all([loadOverview(), loadStudents(), loadSiteInfo(), loadComments(), loadContacts()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
});
