// =====================================================================
// FILE JS CHUNG: escapeHtml, Cookie + Popup 1 phut, Menu, Dang xuat, Lien he
// =====================================================================

const POPUP_COOKIE_NAME = 'hide_promo_popup';
const POPUP_DELAY_MS = 60000; // Dung 1 phut (60 giay) theo yeu cau de bai

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setCookie(name, value, days) {
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${days * 86400}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const item = part.trim();
    if (item.startsWith(prefix)) return decodeURIComponent(item.slice(prefix.length));
  }
  return '';
}

function setMessage(id, text, isError = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = `msg ${isError ? 'err' : 'ok'}`;
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({ ok: false, message: 'Phản hồi không hợp lệ.' }));
  if (!res.ok || data.ok === false) throw new Error(data.message || `Lỗi (${res.status})`);
  return data;
}

window.App = { escapeHtml, setCookie, getCookie, setMessage, apiFetch };

document.addEventListener('DOMContentLoaded', () => {
  // 1. Bat/tat menu tren man hinh nho (<800px)
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) menuBtn.addEventListener('click', () => nav.classList.toggle('open'));

  // 2. Dang xuat
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await apiFetch('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }

  // 3. Popup quang cao sau 1 phut o Trang chu + luu cookie khi dong
  const popup = document.getElementById('promo-popup');
  if (popup && getCookie(POPUP_COOKIE_NAME) !== 'true') {
    setTimeout(() => popup.classList.add('open'), POPUP_DELAY_MS);
    const closeBtn = document.getElementById('promo-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        popup.classList.remove('open');
        setCookie(POPUP_COOKIE_NAME, 'true', 7);
      });
    }
  }

  // 4. Form gui y kien lien he o trang /about
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiFetch('/api/contacts', {
          method: 'POST',
          body: JSON.stringify({
            sender_name: document.getElementById('contact-name').value.trim(),
            email: document.getElementById('contact-email').value.trim(),
            message: document.getElementById('contact-message').value.trim(),
          }),
        });
        setMessage('contact-msg', res.message);
        contactForm.reset();
      } catch (err) {
        setMessage('contact-msg', err.message, true);
      }
    });
  }
});
