// Xu ly trang bang diem theo ma hoc sinh (/student/:code) & binh luan cong khai
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('student-page');
  if (!root) return;

  const escapeHtml = window.App.escapeHtml;
  const setMessage = window.App.setMessage;
  const apiFetch = window.App.apiFetch;

  // Lay ma hoc sinh tu URL (/student/HS001 hoac /student.html?code=HS001)
  function getStudentCodeFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('code')) return params.get('code').trim();
    const parts = window.location.pathname.split('/');
    return decodeURIComponent(parts[parts.length - 1] || '').trim();
  }

  const code = getStudentCodeFromUrl();
  let pageData = null;
  let semester = 'HK1';

  // Ve bang diem 8 mon theo hoc ky dang chon
  function renderGrades() {
    const list = pageData.grades[semester] || [];
    const tbody = document.getElementById('grade-tbody');

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5">Chưa có điểm học kỳ này.</td></tr>';
    } else {
      let html = '';
      for (let i = 0; i < list.length; i++) {
        const g = list[i];
        html += '<tr>';
        html += '<td><strong>' + escapeHtml(g.subject_name) + '</strong></td>';
        html += '<td>' + g.tx_score.toFixed(1) + '</td>';
        html += '<td>' + g.midterm_score.toFixed(1) + '</td>';
        html += '<td>' + g.final_score.toFixed(1) + '</td>';
        html += '<td><strong>' + g.avg_score.toFixed(2) + '</strong></td>';
        html += '</tr>';
      }
      tbody.innerHTML = html;
    }

    const sum = pageData.summary[semester];
    const sumEl = document.getElementById('grade-summary');
    if (sum.avg !== null) {
      sumEl.textContent = 'ĐTB ' + semester + ': ' + sum.avg + ' — Xếp loại: ' + sum.rank;
    } else {
      sumEl.textContent = sum.rank;
    }
  }

  // Ve danh sach binh luan cong khai
  function renderComments(comments) {
    document.getElementById('comment-count').textContent = String(comments.length);
    const box = document.getElementById('comment-list');

    if (comments.length === 0) {
      box.innerHTML = '<p class="small">Chưa có bình luận nào.</p>';
      return;
    }

    let html = '';
    for (let i = 0; i < comments.length; i++) {
      const c = comments[i];
      const stars = '★'.repeat(c.rating) + '☆'.repeat(5 - c.rating);
      html += '<div class="comment-item">';
      html += '<div><strong>' + escapeHtml(c.author_name) + '</strong> <span class="stars">' + stars + '</span></div>';
      html += '<div class="small">' + escapeHtml(c.author_email) + '</div>';
      html += '<p>' + escapeHtml(c.content) + '</p>';
      html += '</div>';
    }
    box.innerHTML = html;
  }

  // Tai du lieu bang diem + binh luan cua ma hoc sinh
  async function loadPage() {
    try {
      pageData = await apiFetch('/api/students/' + encodeURIComponent(code));
      const st = pageData.student;
      document.getElementById('student-heading').textContent = 'Bảng Điểm Học Sinh — Mã ' + st.student_code;
      document.getElementById('student-info').textContent =
        'Họ tên: ' + st.full_name + ' — Lớp: ' + st.class_name + ' — Năm học: ' + st.school_year;
      renderGrades();
      renderComments(pageData.comments || []);
    } catch (err) {
      document.getElementById('student-info').textContent = err.message;
    }
  }

  // Kiem tra vai tro dang nhap de hien/an form binh luan va hop chon ma HS
  const meRes = await apiFetch('/api/me');
  const user = meRes.user;
  if (user && user.role === 'user') {
    document.getElementById('comment-form-wrap').style.display = 'block';
    document.getElementById('c-name').value = user.full_name;
  } else if (user && user.role === 'admin') {
    document.getElementById('admin-controls').style.display = 'flex';
    document.getElementById('admin-note').style.display = 'block';

    // Nap danh sach ma HS cho admin chon nhanh
    const stRes = await apiFetch('/api/admin/students');
    const switcher = document.getElementById('student-switcher');
    let optHtml = '';
    for (let i = 0; i < stRes.students.length; i++) {
      const s = stRes.students[i];
      const selected = s.student_code === code ? ' selected' : '';
      optHtml += '<option value="' + escapeHtml(s.student_code) + '"' + selected + '>' + escapeHtml(s.student_code) + ' — ' + escapeHtml(s.full_name) + '</option>';
    }
    switcher.innerHTML = optHtml;
    switcher.addEventListener('change', () => {
      window.location.href = '/student/' + encodeURIComponent(switcher.value);
    });
  }

  // Nut chuyen giua HK1 va HK2
  const semBtns = document.querySelectorAll('.sem-btn');
  for (let i = 0; i < semBtns.length; i++) {
    semBtns[i].addEventListener('click', () => {
      for (let j = 0; j < semBtns.length; j++) {
        semBtns[j].classList.remove('active');
        semBtns[j].classList.add('btn-light');
      }
      semBtns[i].classList.add('active');
      semBtns[i].classList.remove('btn-light');
      semester = semBtns[i].dataset.sem;
      if (pageData) renderGrades();
    });
  }

  // Gui binh luan & danh gia (chi hoc sinh)
  const form = document.getElementById('comment-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        author_name: document.getElementById('c-name').value.trim(),
        author_email: document.getElementById('c-email').value.trim(),
        rating: Number(document.getElementById('c-rating').value),
        content: document.getElementById('c-content').value.trim(),
      };
      try {
        const res = await apiFetch('/api/students/' + encodeURIComponent(code) + '/comments', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        setMessage('comment-msg', res.message, false);
        document.getElementById('c-content').value = '';
        await loadPage();
      } catch (err) {
        setMessage('comment-msg', err.message, true);
      }
    });
  }

  await loadPage();
});
