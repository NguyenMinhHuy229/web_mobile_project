// =====================================================================
// XU LY TRANG BANG DIEM THEO MA HOC SINH (/student/:code) & BINH LUAN
// =====================================================================

document.addEventListener('DOMContentLoaded', async () => {
  const root = document.getElementById('student-page');
  if (!root) return;

  const studentCode = root.dataset.studentCode;
  const userRole = root.dataset.userRole;
  let currentData = null;
  let activeSemester = 'HK1';

  const { escapeHtml, showToast, apiFetch } = window.App;

  function renderGrades() {
    if (!currentData) return;
    const tbody = document.getElementById('grade-tbody');
    const thead = document.querySelector('#grade-table thead tr');

    if (activeSemester === 'ALL') {
      thead.innerHTML = '<th>Môn học</th><th>ĐTB HK1</th><th>ĐTB HK2</th><th>ĐTB Cả năm</th><th>Xếp loại</th>';
      const hk1Map = new Map(currentData.grades.HK1.map((g) => [g.subject_name, g.avg_score]));
      const hk2Map = new Map(currentData.grades.HK2.map((g) => [g.subject_name, g.avg_score]));
      const names = Array.from(new Set([...hk1Map.keys(), ...hk2Map.keys()]));

      if (names.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5">Chưa có dữ liệu điểm.</td></tr>';
        return;
      }

      tbody.innerHTML = names
        .map((name) => {
          const s1 = hk1Map.has(name) ? hk1Map.get(name) : null;
          const s2 = hk2Map.has(name) ? hk2Map.get(name) : null;
          let year = null;
          if (s1 !== null && s2 !== null) year = Number(((s1 + s2 * 2) / 3).toFixed(2));
          else year = s1 !== null ? s1 : s2;
          const rank = year >= 8 ? 'Tốt' : year >= 6.5 ? 'Khá' : year >= 5 ? 'Đạt' : 'Chưa đạt';
          return `<tr>
            <td><strong>${escapeHtml(name)}</strong></td>
            <td>${s1 !== null ? s1.toFixed(2) : '--'}</td>
            <td>${s2 !== null ? s2.toFixed(2) : '--'}</td>
            <td><strong>${year !== null ? year.toFixed(2) : '--'}</strong></td>
            <td>${escapeHtml(rank)}</td>
          </tr>`;
        })
        .join('');
      return;
    }

    thead.innerHTML = '<th>Môn học</th><th>Thường xuyên (×1)</th><th>Giữa kỳ (×2)</th><th>Cuối kỳ (×3)</th><th>ĐTB Môn</th>';
    const list = currentData.grades[activeSemester] || [];
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5">Chưa có điểm cho ${escapeHtml(activeSemester)}.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map(
        (g) => `<tr>
          <td><strong>${escapeHtml(g.subject_name)}</strong></td>
          <td>${Number(g.tx_score).toFixed(2)}</td>
          <td>${Number(g.midterm_score).toFixed(2)}</td>
          <td>${Number(g.final_score).toFixed(2)}</td>
          <td><strong>${Number(g.avg_score).toFixed(2)}</strong></td>
        </tr>`
      )
      .join('');
  }

  function renderComments(comments) {
    const listEl = document.getElementById('comment-list');
    const countEl = document.getElementById('comment-count');
    countEl.textContent = String(comments.length);

    if (comments.length === 0) {
      listEl.innerHTML = '<p class="text-muted">Chưa có bình luận nào cho bảng điểm này.</p>';
      return;
    }

    listEl.innerHTML = comments
      .map((c) => {
        const stars = '★'.repeat(c.rating) + '☆'.repeat(5 - c.rating);
        const dateStr = new Date(c.created_at).toLocaleString('vi-VN');
        return `<div class="comment-item">
          <div class="comment-head">
            <strong>${escapeHtml(c.author_name)}</strong>
            <span class="stars" aria-label="${c.rating} sao">${stars}</span>
          </div>
          <div class="comment-meta">${escapeHtml(c.author_email)} &bull; ${escapeHtml(dateStr)}</div>
          <p>${escapeHtml(c.content)}</p>
        </div>`;
      })
      .join('');
  }

  async function loadStudentData() {
    try {
      const data = await apiFetch(`/api/students/${encodeURIComponent(studentCode)}`);
      currentData = data;
      const st = data.student;
      document.getElementById('student-subtitle').textContent =
        `Họ và tên: ${st.full_name} — Lớp: ${st.class_name} — Năm học: ${st.school_year}`;
      document.getElementById('teacher-note').textContent =
        st.teacher_note || 'Chưa có nhận xét của giáo viên chủ nhiệm.';

      const { HK1, HK2, year } = data.summary;
      document.getElementById('sum-hk1').textContent = HK1.avg !== null ? `${HK1.avg} (${HK1.rank})` : HK1.rank;
      document.getElementById('sum-hk2').textContent = HK2.avg !== null ? `${HK2.avg} (${HK2.rank})` : HK2.rank;
      document.getElementById('sum-year').textContent = year.avg !== null ? `${year.avg} (${year.rank})` : year.rank;

      renderGrades();
      renderComments(data.comments || []);
    } catch (err) {
      showToast(err.message, 'error');
      document.getElementById('student-subtitle').textContent = err.message;
    }
  }

  // Chuyen tab HK1 / HK2 / Ca nam
  document.querySelectorAll('#semester-tabs .pill-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#semester-tabs .pill-tab').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeSemester = btn.dataset.sem;
      renderGrades();
    });
  });

  // Neu la admin: nap danh sach ma hoc sinh vao dropdown de chuyen nhanh giua cac ma
  const switcher = document.getElementById('admin-student-switcher');
  if (userRole === 'admin' && switcher) {
    try {
      const res = await apiFetch('/api/admin/students');
      switcher.innerHTML = res.students
        .map(
          (s) =>
            `<option value="${escapeHtml(s.student_code)}" ${s.student_code === studentCode ? 'selected' : ''}>
              ${escapeHtml(s.student_code)} — ${escapeHtml(s.full_name)} (${escapeHtml(s.class_name)})
            </option>`
        )
        .join('');
      switcher.addEventListener('change', () => {
        window.location.href = `/student/${encodeURIComponent(switcher.value)}`;
      });
    } catch {
      // Bo qua neu khong tai duoc danh sach
    }
  }

  // Gui binh luan & danh gia cong khai
  const commentForm = document.getElementById('comment-form');
  if (commentForm) {
    commentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        author_name: document.getElementById('comment-name').value.trim(),
        author_email: document.getElementById('comment-email').value.trim(),
        rating: Number(document.getElementById('comment-rating').value),
        content: document.getElementById('comment-content').value.trim(),
      };
      try {
        const res = await apiFetch(`/api/students/${encodeURIComponent(studentCode)}/comments`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(res.message || 'Đã gửi bình luận!');
        document.getElementById('comment-content').value = '';
        await loadStudentData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  await loadStudentData();
});
