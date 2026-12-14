// Xu ly trang quan tri (/admin): tong view, sua diem, sua noi dung, xoa binh luan
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('admin-page');
  if (!root) return;

  const { escapeHtml, setMessage, apiFetch } = window.App;

  async function loadAdminData() {
    const data = await apiFetch('/api/admin/overview');
    document.getElementById('stat-views').textContent = String(data.total_views);

    // 3 nut mo nhanh trang bang diem theo tung ma hoc sinh
    document.getElementById('student-links').innerHTML = data.students
      .map(
        (s) =>
          `<a class="btn btn-sm btn-light" href="/student/${encodeURIComponent(s.student_code)}">${escapeHtml(s.student_code)} (${escapeHtml(s.full_name)})</a>`
      )
      .join('');

    // Dropdown chon hoc sinh khi nhap diem
    const select = document.getElementById('g-student');
    const prev = select.value;
    select.innerHTML = data.students
      .map(
        (s) =>
          `<option value="${escapeHtml(s.student_code)}">${escapeHtml(s.student_code)} — ${escapeHtml(s.full_name)} (${escapeHtml(s.class_name)})</option>`
      )
      .join('');
    if (prev) select.value = prev;

    // Bang binh luan (cot Ma HS la nut bam chuyen sang trang bang diem cua hoc sinh do)
    const tbody = document.getElementById('admin-comments-tbody');
    if (!data.comments.length) {
      tbody.innerHTML = '<tr><td colspan="6">Chưa có bình luận nào.</td></tr>';
      return;
    }
    tbody.innerHTML = data.comments
      .map(
        (c) => `<tr>
          <td><a class="btn btn-sm" href="/student/${encodeURIComponent(c.student_code)}">${escapeHtml(c.student_code)}</a></td>
          <td>${escapeHtml(c.author_name)}</td>
          <td>${escapeHtml(c.author_email)}</td>
          <td><span class="stars">${'★'.repeat(c.rating)}</span> (${c.rating}/5)</td>
          <td>${escapeHtml(c.content)}</td>
          <td><button type="button" class="btn btn-sm btn-danger" data-del="${c.id}">Xóa</button></td>
        </tr>`
      )
      .join('');
  }

  async function loadSiteInfo() {
    const res = await apiFetch('/api/info');
    document.getElementById('info-home').value = res.info.home_intro || '';
    document.getElementById('info-about').value = res.info.about_intro || '';
    document.getElementById('info-contact').value = res.info.contact_info || '';
  }

  // Luu diem mon hoc
  document.getElementById('grade-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/grades', {
        method: 'POST',
        body: JSON.stringify({
          student_code: document.getElementById('g-student').value,
          semester: document.getElementById('g-sem').value,
          subject_name: document.getElementById('g-sub').value,
          tx_score: Number(document.getElementById('g-tx').value),
          midterm_score: Number(document.getElementById('g-mid').value),
          final_score: Number(document.getElementById('g-fin').value),
        }),
      });
      setMessage('grade-msg', res.message);
    } catch (err) {
      setMessage('grade-msg', err.message, true);
    }
  });

  // Luu noi dung cac trang
  document.getElementById('info-form').addEventListener('submit', async (e) => {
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
      setMessage('info-msg', res.message);
    } catch (err) {
      setMessage('info-msg', err.message, true);
    }
  });

  // Xoa binh luan
  document.getElementById('admin-comments-tbody').addEventListener('click', async (e) => {
    const id = e.target.dataset.del;
    if (!id || !confirm('Xóa bình luận này?')) return;
    try {
      const res = await apiFetch(`/api/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setMessage('admin-comment-msg', res.message);
      await loadAdminData();
    } catch (err) {
      setMessage('admin-comment-msg', err.message, true);
    }
  });

  await Promise.all([loadAdminData(), loadSiteInfo()]);
});
