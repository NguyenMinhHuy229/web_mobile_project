// Xu ly trang quan tri (/admin): tong view, sua diem, sua noi dung, xoa binh luan
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('admin-page');
  if (!root) return;

  const escapeHtml = window.App.escapeHtml;
  const setMessage = window.App.setMessage;
  const apiFetch = window.App.apiFetch;

  // 1. Tai tong luot xem, danh sach hoc sinh va danh sach binh luan
  async function loadAdminData() {
    const data = await apiFetch('/api/admin/overview');
    document.getElementById('stat-views').textContent = String(data.total_views);

    // Cac nut mo nhanh trang bang diem theo ma hoc sinh
    let linkHtml = '';
    let selectHtml = '';
    for (let i = 0; i < data.students.length; i++) {
      const s = data.students[i];
      const safeCode = escapeHtml(s.student_code);
      const safeName = escapeHtml(s.full_name);
      linkHtml += '<a class="btn btn-sm btn-light" href="/student/' + encodeURIComponent(s.student_code) + '">' + safeCode + ' (' + safeName + ')</a>';
      selectHtml += '<option value="' + safeCode + '">' + safeCode + ' — ' + safeName + ' (' + escapeHtml(s.class_name) + ')</option>';
    }
    document.getElementById('student-links').innerHTML = linkHtml;

    const studentSelect = document.getElementById('g-student');
    const prevValue = studentSelect.value;
    studentSelect.innerHTML = selectHtml;
    if (prevValue) studentSelect.value = prevValue;

    // Bang danh sach binh luan (cot Ma HS la nut bam sang trang bang diem)
    const tbody = document.getElementById('admin-comments-tbody');
    if (data.comments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">Chưa có bình luận nào.</td></tr>';
      return;
    }

    let rowsHtml = '';
    for (let i = 0; i < data.comments.length; i++) {
      const c = data.comments[i];
      const stars = '★'.repeat(c.rating);
      rowsHtml += '<tr>';
      rowsHtml += '<td><a class="btn btn-sm" href="/student/' + encodeURIComponent(c.student_code) + '">' + escapeHtml(c.student_code) + '</a></td>';
      rowsHtml += '<td>' + escapeHtml(c.author_name) + '</td>';
      rowsHtml += '<td>' + escapeHtml(c.author_email) + '</td>';
      rowsHtml += '<td><span class="stars">' + stars + '</span> (' + c.rating + '/5)</td>';
      rowsHtml += '<td>' + escapeHtml(c.content) + '</td>';
      rowsHtml += '<td><button type="button" class="btn btn-sm btn-danger" data-del="' + c.id + '">Xóa</button></td>';
      rowsHtml += '</tr>';
    }
    tbody.innerHTML = rowsHtml;
  }

  // 2. Tai 8 mon hoc co dinh va noi dung cac trang hien tai
  async function loadInfoAndSubjects() {
    const res = await apiFetch('/api/info');
    document.getElementById('info-home').value = res.info.home_intro || '';
    document.getElementById('info-about').value = res.info.about_intro || '';
    document.getElementById('info-contact').value = res.info.contact_info || '';

    let subHtml = '';
    for (let i = 0; i < res.subjects.length; i++) {
      const sub = escapeHtml(res.subjects[i]);
      subHtml += '<option value="' + sub + '">' + sub + '</option>';
    }
    document.getElementById('g-sub').innerHTML = subHtml;
  }

  // 3. Luu diem mon hoc
  document.getElementById('grade-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      student_code: document.getElementById('g-student').value,
      semester: document.getElementById('g-sem').value,
      subject_name: document.getElementById('g-sub').value,
      tx_score: Number(document.getElementById('g-tx').value),
      midterm_score: Number(document.getElementById('g-mid').value),
      final_score: Number(document.getElementById('g-fin').value),
    };
    try {
      const res = await apiFetch('/api/admin/grades', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setMessage('grade-msg', res.message, false);
    } catch (err) {
      setMessage('grade-msg', err.message, true);
    }
  });

  // 4. Luu noi dung cac trang
  document.getElementById('info-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      home_intro: document.getElementById('info-home').value.trim(),
      about_intro: document.getElementById('info-about').value.trim(),
      contact_info: document.getElementById('info-contact').value.trim(),
    };
    try {
      const res = await apiFetch('/api/admin/info', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      setMessage('info-msg', res.message, false);
    } catch (err) {
      setMessage('info-msg', err.message, true);
    }
  });

  // 5. Xoa binh luan
  document.getElementById('admin-comments-tbody').addEventListener('click', async (e) => {
    const id = e.target.dataset.del;
    if (!id) return;
    if (!confirm('Xóa bình luận này?')) return;
    try {
      const res = await apiFetch('/api/admin/comments/' + encodeURIComponent(id), {
        method: 'DELETE',
      });
      setMessage('admin-comment-msg', res.message, false);
      await loadAdminData();
    } catch (err) {
      setMessage('admin-comment-msg', err.message, true);
    }
  });

  await loadInfoAndSubjects();
  await loadAdminData();
});
