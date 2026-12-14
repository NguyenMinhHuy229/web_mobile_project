// Xu ly trang bang diem theo ma (/student/:code) & binh luan cong khai
document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('student-page');
  if (!root) return;

  const { escapeHtml, setMessage, apiFetch } = window.App;
  const code = root.dataset.code;
  const role = root.dataset.role;
  let pageData = null;
  let semester = 'HK1';

  function renderGrades() {
    const list = pageData.grades[semester] || [];
    const tbody = document.getElementById('grade-tbody');
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5">Chưa có điểm học kỳ này.</td></tr>';
    } else {
      tbody.innerHTML = list
        .map(
          (g) => `<tr>
            <td><strong>${escapeHtml(g.subject_name)}</strong></td>
            <td>${g.tx_score.toFixed(1)}</td>
            <td>${g.midterm_score.toFixed(1)}</td>
            <td>${g.final_score.toFixed(1)}</td>
            <td><strong>${g.avg_score.toFixed(2)}</strong></td>
          </tr>`
        )
        .join('');
    }
    const sum = pageData.summary[semester];
    document.getElementById('grade-summary').textContent =
      sum.avg !== null ? `ĐTB ${semester}: ${sum.avg} — Xếp loại: ${sum.rank}` : sum.rank;
  }

  function renderComments(comments) {
    document.getElementById('comment-count').textContent = String(comments.length);
    const box = document.getElementById('comment-list');
    if (!comments.length) {
      box.innerHTML = '<p class="small">Chưa có bình luận nào.</p>';
      return;
    }
    box.innerHTML = comments
      .map(
        (c) => `<div class="comment-item">
          <div><strong>${escapeHtml(c.author_name)}</strong> <span class="stars">${'★'.repeat(c.rating)}${'☆'.repeat(5 - c.rating)}</span></div>
          <div class="small">${escapeHtml(c.author_email)}</div>
          <p>${escapeHtml(c.content)}</p>
        </div>`
      )
      .join('');
  }

  async function loadPage() {
    try {
      pageData = await apiFetch(`/api/students/${encodeURIComponent(code)}`);
      const st = pageData.student;
      document.getElementById('student-info').textContent =
        `Họ tên: ${st.full_name} — Lớp: ${st.class_name} — Năm học: ${st.school_year}`;
      renderGrades();
      renderComments(pageData.comments || []);
    } catch (err) {
      document.getElementById('student-info').textContent = err.message;
    }
  }

  // Chuyen giua HK1 va HK2
  document.querySelectorAll('.sem-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sem-btn').forEach((b) => {
        b.classList.remove('active');
        b.classList.add('btn-light');
      });
      btn.classList.add('active');
      btn.classList.remove('btn-light');
      semester = btn.dataset.sem;
      if (pageData) renderGrades();
    });
  });

  // Neu la admin: nap danh sach ma HS vao select de chuyen nhanh giua cac ma
  const switcher = document.getElementById('student-switcher');
  if (role === 'admin' && switcher) {
    const res = await apiFetch('/api/admin/students');
    switcher.innerHTML = res.students
      .map(
        (s) =>
          `<option value="${escapeHtml(s.student_code)}" ${s.student_code === code ? 'selected' : ''}>${escapeHtml(s.student_code)} — ${escapeHtml(s.full_name)}</option>`
      )
      .join('');
    switcher.addEventListener('change', () => {
      window.location.href = `/student/${encodeURIComponent(switcher.value)}`;
    });
  }

  // Gui binh luan & danh gia (chi co o tai khoan hoc sinh)
  const form = document.getElementById('comment-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(code)}/comments`, {
          method: 'POST',
          body: JSON.stringify({
            author_name: document.getElementById('c-name').value.trim(),
            author_email: document.getElementById('c-email').value.trim(),
            rating: Number(document.getElementById('c-rating').value),
            content: document.getElementById('c-content').value.trim(),
          }),
        });
        setMessage('comment-msg', res.message);
        document.getElementById('c-content').value = '';
        await loadPage();
      } catch (err) {
        setMessage('comment-msg', err.message, true);
      }
    });
  }

  await loadPage();
});
