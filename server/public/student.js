// Xu ly trang bang diem theo ma hoc sinh (/student/:code) va binh luan cong khai
document.addEventListener('DOMContentLoaded', async function () {
  // Lay ma hoc sinh o cuoi duong dan URL (vi du /student/HS001 -> "HS001")
  const parts = window.location.pathname.split('/');
  const code = parts[parts.length - 1];

  let pageData = null;
  let semester = 'HK1';

  // Ve bang diem 8 mon theo hoc ky dang chon
  function renderGrades() {
    const list = pageData.grades[semester];
    let html = '';

    for (let i = 0; i < list.length; i++) {
      const g = list[i];
      html = html + '<tr>';
      html = html + '<td><strong>' + g.subject_name + '</strong></td>';
      html = html + '<td>' + g.tx_score.toFixed(1) + '</td>';
      html = html + '<td>' + g.midterm_score.toFixed(1) + '</td>';
      html = html + '<td>' + g.final_score.toFixed(1) + '</td>';
      html = html + '<td><strong>' + g.avg_score.toFixed(2) + '</strong></td>';
      html = html + '</tr>';
    }

    if (html === '') {
      html = '<tr><td colspan="5">Chưa có điểm.</td></tr>';
    }
    document.getElementById('grade-tbody').innerHTML = html;

    const sum = pageData.summary[semester];
    if (sum.avg !== null) {
      document.getElementById('grade-summary').textContent =
        'ĐTB ' + semester + ': ' + sum.avg + ' — Xếp loại: ' + sum.rank;
    } else {
      document.getElementById('grade-summary').textContent = sum.rank;
    }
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
      html = html + '<div class="comment-item">';
      html = html + '<div><strong>' + c.author_name + '</strong> <span class="stars">' + '★'.repeat(c.rating) + '</span></div>';
      html = html + '<div class="small">' + c.author_email + '</div>';
      html = html + '<p>' + c.content + '</p>';
      html = html + '</div>';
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

  // Dien san ten nguoi gui va hien o doi ma HS neu la admin
  const meRes = await fetch('/api/me');
  const meData = await meRes.json();
  const user = meData.user;
  if (user) {
    document.getElementById('c-name').value = user.full_name;
  }
  if (user && user.role === 'admin') {
    document.getElementById('admin-controls').style.display = 'flex';
    const stRes = await fetch('/api/admin/overview');
    const stData = await stRes.json();
    const switcher = document.getElementById('student-switcher');

    let html = '';
    for (let i = 0; i < stData.students.length; i++) {
      const s = stData.students[i];
      let sel = '';
      if (s.student_code === code) {
        sel = ' selected';
      }
      html = html + '<option value="' + s.student_code + '"' + sel + '>' + s.student_code + ' — ' + s.full_name + '</option>';
    }
    switcher.innerHTML = html;
    switcher.addEventListener('change', function () {
      window.location.href = '/student/' + switcher.value;
    });
  }

  // Nut chuyen HK1 / HK2
  const btns = document.querySelectorAll('.sem-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () {
      for (let j = 0; j < btns.length; j++) {
        btns[j].classList.remove('active');
        btns[j].classList.add('btn-light');
      }
      btns[i].classList.add('active');
      btns[i].classList.remove('btn-light');
      semester = btns[i].getAttribute('data-sem');
      if (pageData) {
        renderGrades();
      }
    });
  }

  // Gui binh luan & danh gia
  document.getElementById('comment-form').addEventListener('submit', async function (e) {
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
