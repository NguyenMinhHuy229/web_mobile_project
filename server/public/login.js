// Xu ly form dang nhap (/login)
document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('login-form');
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: document.getElementById('username').value.trim(),
        password: document.getElementById('password').value,
      }),
    });
    const data = await res.json();

    if (!data.ok) {
      showMsg('login-msg', data.message, true);
      return;
    }

    if (data.user.role === 'admin') {
      window.location.href = '/admin';
    } else {
      window.location.href = '/student/' + data.user.student_code;
    }
  });
});
