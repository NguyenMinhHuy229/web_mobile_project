// =====================================================================
// FILE JS DUNG CHUNG CHO CA 5 TRANG WEB
// Gom: escapeHtml (chong XSS), toast, cookie + popup 1 phut, menu, logout
// =====================================================================

const POPUP_COOKIE_NAME = 'hide_promo_popup';
const POPUP_DELAY_MS = 60000; // Dung 1 phut (60 giay) theo yeu cau rubric

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setCookie(name, value, days) {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const item = parts[i].trim();
    if (item.startsWith(prefix)) {
      return decodeURIComponent(item.slice(prefix.length));
    }
  }
  return '';
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({ ok: false, message: 'Phản hồi không hợp lệ.' }));
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || `Lỗi máy chủ (${res.status})`);
  }
  return data;
}

// Dua cac ham tien ich ra window.App cho cac file JS rieng dung chung
window.App = { escapeHtml, setCookie, getCookie, showToast, apiFetch };

document.addEventListener('DOMContentLoaded', () => {
  // 1. Nut mo/dong menu tren man hinh nho (<800px)
  const toggleBtn = document.getElementById('menu-toggle');
  const nav = document.getElementById('main-nav');
  if (toggleBtn && nav) {
    toggleBtn.addEventListener('click', () => nav.classList.toggle('open'));
  }

  // 2. Nut dang xuat tren thanh menu
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await apiFetch('/api/logout', { method: 'POST' });
        showToast('Đã đăng xuất thành công!');
        setTimeout(() => {
          window.location.href = '/';
        }, 400);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // 3. Popup quang cao tren Trang chu sau dung 1 phut (60000ms) + luu Cookie khi dong
  const promoPopup = document.getElementById('promo-popup');
  if (promoPopup && getCookie(POPUP_COOKIE_NAME) !== 'true') {
    setTimeout(() => {
      promoPopup.classList.add('open');
    }, POPUP_DELAY_MS);

    const closeAndRemember = () => {
      promoPopup.classList.remove('open');
      setCookie(POPUP_COOKIE_NAME, 'true', 7);
    };

    const btnX = document.getElementById('promo-close-x');
    const btnClose = document.getElementById('promo-close-btn');
    if (btnX) btnX.addEventListener('click', closeAndRemember);
    if (btnClose) btnClose.addEventListener('click', closeAndRemember);
  }

  // 4. Form gui y kien lien he tren trang /about
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        sender_name: document.getElementById('contact-name').value.trim(),
        email: document.getElementById('contact-email').value.trim(),
        message: document.getElementById('contact-message').value.trim(),
      };
      try {
        const res = await apiFetch('/api/contacts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(res.message || 'Đã gửi ý kiến liên hệ!');
        contactForm.reset();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }
});
