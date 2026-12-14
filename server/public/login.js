// Xu ly form dang nhap (/login)
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await window.App.apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({
          username: document.getElementById('username').value.trim(),
          password: document.getElementById('password').value,
        }),
      });
      if (res.user.role === 'admin') {
        window.location.href = '/admin';
      } else {
        window.location.href = `/student/${encodeURIComponent(res.user.student_code)}`;
      }
    } catch (err) {
      window.App.setMessage('login-msg', err.message, true);
    }
  });
});
