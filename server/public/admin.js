// Xu ly trang quan tri (/admin): tong view, sua diem, sua noi dung, xoa binh luan
document.addEventListener('DOMContentLoaded', async function () {
  // 1. Tai tong view, danh sach hoc sinh va binh luan
  async function loadAdminData() {
    const res = await fetch('/api/admin/overview');
    const data = await res.json();

    document.getElementById('stat-views').textContent = data.total_views;

    let linkHtml = '';
    let optHtml = '';
    for (let i = 0; i < data.students.length; i++) {
      const s = data.students[i];
      linkHtml = linkHtml + '<a class="btn btn-sm btn-light" href="/student/' + s.student_code + '">' + s.student_code + ' (' + s.full_name + ')</a>';
      optHtml = optHtml + '<option value="' + s.student_code + '">' + s.student_code + ' — ' + s.full_name + '</option>';
    }
    document.getElementById('student-links').innerHTML = linkHtml;
    document.getElementById('g-student').innerHTML = optHtml;

    const tbody = document.getElementById('admin-comments-tbody');
    if (data.comments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6">Chưa có bình luận nào.</td></tr>';
      return;
    }

    let html = '';
    for (let i = 0; i < data.comments.length; i++) {
      const c = data.comments[i];
      html = html + '<tr>';
      html = html + '<td><a class="btn btn-sm" href="/student/' + c.student_code + '">' + c.student_code + '</a></td>';
      html = html + '<td>' + c.author_name + '</td>';
      html = html + '<td>' + c.author_email + '</td>';
      html = html + '<td><span class="stars">' + '★'.repeat(c.rating) + '</span> (' + c.rating + '/5)</td>';
      html = html + '<td>' + c.content + '</td>';
      html = html + '<td><button type="button" class="btn btn-sm btn-danger" data-del="' + c.id + '">Xóa</button></td>';
      html = html + '</tr>';
    }
    tbody.innerHTML = html;
  }

  // 2. Tai 8 mon hoc va noi dung cac trang hien tai
  async function loadInfo() {
    const res = await fetch('/api/info');
    const data = await res.json();

    document.getElementById('info-home').value = data.info.home_intro;
    document.getElementById('info-about').value = data.info.about_intro;
    document.getElementById('info-contact').value = data.info.contact_info;

    let subHtml = '';
    for (let i = 0; i < data.subjects.length; i++) {
      subHtml = subHtml + '<option value="' + data.subjects[i] + '">' + data.subjects[i] + '</option>';
    }
    document.getElementById('g-sub').innerHTML = subHtml;
  }

  // 3. Luu diem mon hoc
  document.getElementById('grade-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const res = await fetch('/api/admin/grades', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        student_code: document.getElementById('g-student').value,
        semester: document.getElementById('g-sem').value,
        subject_name: document.getElementById('g-sub').value,
        tx_score: Number(document.getElementById('g-tx').value),
        midterm_score: Number(document.getElementById('g-mid').value),
        final_score: Number(document.getElementById('g-fin').value),
      }),
    });
    const data = await res.json();
    showMsg('grade-msg', data.message, !data.ok);
  });

  // 4. Luu noi dung cac trang
  document.getElementById('info-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const res = await fetch('/api/admin/info', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        home_intro: document.getElementById('info-home').value.trim(),
        about_intro: document.getElementById('info-about').value.trim(),
        contact_info: document.getElementById('info-contact').value.trim(),
      }),
    });
    const data = await res.json();
    showMsg('info-msg', data.message, !data.ok);
  });

  // 5. Xoa binh luan khi bam nut Xoa
  document.getElementById('admin-comments-tbody').addEventListener('click', async function (e) {
    const id = e.target.getAttribute('data-del');
    if (!id) return;
    if (!confirm('Xóa bình luận này?')) return;

    const res = await fetch('/api/admin/comments/' + id, { method: 'DELETE' });
    const data = await res.json();
    showMsg('admin-comment-msg', data.message, !data.ok);
    await loadAdminData();
  });

  await loadInfo();
  await loadAdminData();
});
