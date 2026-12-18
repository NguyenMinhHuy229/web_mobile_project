// Xu ly trang bang diem theo ma hoc sinh (/student/:code) va binh luan cong khai
document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('code') || window.location.pathname.split('/').pop();

  let pageData = null;
  let semester = 'HK1';

  // Ve bang diem 8 mon theo hoc ky
  function renderGrades() {
    const list = pageData.grades[semester];
    let html = '';

    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      html += '<tr>';
      html += '<td><strong>' + safeText(g.subject_name) + '</strong></td>';
      html += '<td>' + g.tx_score.toFixed(1) + '</td>';
      html += '<td>' + g.midterm_score.toFixed(1) + '</td>';
      html += '<td>' + g.final_score.toFixed(1) + '</td>';
      html += '<td><strong>' + g.avg_score.toFixed(2) + '</strong></td>';
      html += '</tr>';
    }

    document.getElementById('grade-tbody').innerHTML = html || '<tr><td colspan="5">Chưa có điểm.</td></tr>';
    const sum = pageData.summary[semester];
    document.getElementById('grade-summary').textContent =
      sum.avg !== null ? 'ĐTB ' + semester + ': ' + sum.avg + ' — Xếp loại: ' + sum.rank : sum.rank;
  }

  // Ve danh sach binh luan cong khai
  function renderComments(comments) {
    document.getElementById('comment-count').textContent = comments.length;
    if (comments.length === 0) {
      document.getElementById('comment-list').innerHTML = '<p class="small">Chưa có bình luận nào.</p>';
      return;
    }

    let html = '';
    for (let i = 0; i < comments.length; i++) {
      const c = comments[i];
      html += '<div class="comment-item">';
      html += '<div><strong>' + safeText(c.author_name) + '</strong> <span class="stars">' + '★'.repeat(c.rating) + '</span></div>';
      html += '<div class="small">' + safeText(c.author_email) + '</div>';
      html += '<p>' + safeText(c.content) + '</p>';
      html += '</div>';
    }
    document.getElementById('comment-list').innerHTML = html;
  }

  // Tai du lieu tu API /api/students/:code
  async function loadPage() {
    const res = await fetch('/api/students/' + code);
    const data = await res.json();
    if (!data.ok) {
      document.getElementById('student-info').textContent = data.message;
      return;
    }

    pageData = data;
    const st = data.student;
    document.getElementById('student-heading').textContent = 'Bảng Điểm Học Sinh — Mã ' + st.student_code;
    document.getElementById('student-info').textContent =
      'Họ tên: ' + st.full_name + ' — Lớp: ' + st.class_name + ' — Năm học: ' + st.school_year;

    renderGrades();
    renderComments(data.comments);
  }

  // Hien/an form binh luan tuy theo vai tro user hay admin
  const meData = await (await fetch('/api/me')).json();
  const user = meData.user;
  if (user && user.role === 'user') {
    document.getElementById('comment-form-wrap').style.display = 'block';
    document.getElementById('c-name').value = user.full_name;
  } else if (user && user.role === 'admin') {
    document.getElementById('admin-controls').style.display = 'flex';
    document.getElementById('admin-note').style.display = 'block';

    const stData = await (await fetch('/api/admin/students')).json();
    const switcher = document.getElementById('student-switcher');
    let html = '';
    for (let i = 0; i < stData.students.length; i++) {
      const s = stData.students[i];
      const sel = s.student_code === code ? ' selected' : '';
      html += '<option value="' + s.student_code + '"' + sel + '>' + s.student_code + ' — ' + safeText(s.full_name) + '</option>';
    }
    switcher.innerHTML = html;
    switcher.addEventListener('change', () => {
      window.location.href = '/student/' + switcher.value;
    });
  }

  // Nut chuyen HK1 / HK2
  const btns = document.querySelectorAll('.sem-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', () => {
      for (let j = 0; j < btns.length; j++) {
        btns[j].classList.remove('active');
        btns[j].classList.add('btn-light');
      }
      btns[i].classList.add('active');
      btns[i].classList.remove('btn-light');
      semester = btns[i].dataset.sem;
      if (pageData) renderGrades();
    });
  }

  // Gui binh luan & danh gia (chi hoc sinh)
  document.getElementById('comment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/api/students/' + code + '/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author_name: document.getElementById('c-name').value.trim(),
        author_email: document.getElementById('c-email').value.trim(),
        rating: Number(document.getElementById('c-rating').value),
        content: document.getElementById('c-content').value.trim(),
      }),
    });
    const data = await res.json();
    showMsg('comment-msg', data.message, !data.ok);
    if (data.ok) {
      document.getElementById('c-content').value = '';
      await loadPage();
    }
  });

  await loadPage();
});
