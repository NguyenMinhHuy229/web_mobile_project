// =====================================================================
// XU LY TRANG DANG NHAP (/login)
// =====================================================================

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    try {
      const res = await window.App.apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      window.App.showToast(`Xin chào ${res.user.full_name}!`);
      setTimeout(() => {
        if (res.user.role === 'admin') {
          window.location.href = '/admin';
        } else {
          window.location.href = `/student/${encodeURIComponent(res.user.student_code)}`;
        }
      }, 350);
    } catch (err) {
      window.App.showToast(err.message, 'error');
    }
  });
});
