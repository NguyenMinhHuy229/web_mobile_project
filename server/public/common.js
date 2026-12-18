// =====================================================================
// FILE JS DUNG CHUNG CHO CA 5 TRANG HTML
// Gom: escapeHtml, Cookie + Popup 1 phut, ve thanh Menu, Dang xuat, Lien he
// =====================================================================

const POPUP_COOKIE_NAME = 'hide_promo_popup';
const POPUP_DELAY_MS = 60000; // Dung 1 phut (60 giay) theo yeu cau de bai

// Chong XSS: doi ky tu HTML dac biet thanh chu thuong truoc khi chen vao trang
function escapeHtml(text) {
  let s = String(text || '');
  s = s.replace(/&/g, '&amp;');
  s = s.replace(/</g, '&lt;');
  s = s.replace(/>/g, '&gt;');
  s = s.replace(/"/g, '&quot;');
  s = s.replace(/'/g, '&#39;');
  return s;
}

// Luu cookie (Slide 50 bai 05)
function setCookie(name, value, days) {
  const maxAge = days * 86400;
  document.cookie = name + '=' + encodeURIComponent(value) + '; max-age=' + maxAge + '; path=/; SameSite=Lax';
}

// Doc cookie theo ten
function getCookie(name) {
  const prefix = name + '=';
  const list = document.cookie.split(';');
  for (let i = 0; i < list.length; i++) {
    const item = list[i].trim();
    if (item.startsWith(prefix)) {
      return decodeURIComponent(item.slice(prefix.length));
    }
  }
  return '';
}

// Hien thi dong thong bao ngay duoi form
function setMessage(elementId, text, isError) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = text;
  if (isError) {
    el.className = 'msg err';
  } else {
    el.className = 'msg ok';
  }
}

// Ham goi REST API bang Fetch API (Slide 74 bai 05)
async function apiFetch(url, options) {
  const opts = options || {};
  const res = await fetch(url, {
    credentials: 'same-origin',
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: opts.body,
  });
  const data = await res.json();
  if (!res.ok || data.ok === false) {
    throw new Error(data.message || 'Có lỗi xảy ra.');
  }
  return data;
}

// Ve thanh menu tren cung tuy theo da dang nhap hay chua
function renderNav(user) {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  const page = nav.dataset.page || '';
  let html = '';

  html += '<a href="/" class="' + (page === 'home' ? 'active' : '') + '">Trang chủ</a>';

  if (user && user.role === 'user') {
    html += '<a href="/student/' + encodeURIComponent(user.student_code) + '" class="' + (page === 'student' ? 'active' : '') + '">Bảng điểm</a>';
  }
  if (user && user.role === 'admin') {
    html += '<a href="/admin" class="' + (page === 'admin' ? 'active' : '') + '">Quản trị</a>';
    html += '<a href="/student/HS001" class="' + (page === 'student' ? 'active' : '') + '">Xem bảng điểm</a>';
  }

  html += '<a href="/about" class="' + (page === 'about' ? 'active' : '') + '">Giới thiệu &amp; Liên hệ</a>';

  if (user) {
    html += '<button type="button" id="logout-btn" class="btn-logout">Đăng xuất (' + escapeHtml(user.username) + ')</button>';
  } else {
    html += '<a href="/login" class="btn-login">Đăng nhập</a>';
  }

  nav.innerHTML = html;

  // Gan su kien cho nut Dang xuat
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await apiFetch('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }
}

window.App = { escapeHtml, setCookie, getCookie, setMessage, apiFetch };

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Bat/tat menu tren man hinh nho (<800px)
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      nav.classList.toggle('open');
    });
  }

  // 2. Kiem tra phien dang nhap va ve thanh menu
  try {
    const me = await apiFetch('/api/me');
    const user = me.user;
    renderNav(user);

    // Doi nut chinh o Trang chu neu da dang nhap
    const heroBtn = document.getElementById('hero-main-btn');
    if (heroBtn && user) {
      if (user.role === 'admin') {
        heroBtn.href = '/admin';
        heroBtn.textContent = 'Vào Trang Quản Trị';
      } else {
        heroBtn.href = '/student/' + encodeURIComponent(user.student_code);
        heroBtn.textContent = 'Xem Bảng Điểm Của Tôi';
      }
    }
  } catch (err) {
    renderNav(null);
  }

  // 3. Tai noi dung gioi thieu cho Trang chu va Trang Gioi thieu tu database
  const homeIntro = document.getElementById('home-intro');
  const aboutIntro = document.getElementById('about-intro');
  if (homeIntro || aboutIntro) {
    try {
      const res = await apiFetch('/api/info');
      if (homeIntro) homeIntro.textContent = res.info.home_intro;
      const homeSub = document.getElementById('home-subjects');
      if (homeSub && res.subjects) homeSub.textContent = res.subjects.join(', ') + '.';
      if (aboutIntro) aboutIntro.textContent = res.info.about_intro;
      const contactInfo = document.getElementById('contact-info');
      if (contactInfo) contactInfo.textContent = res.info.contact_info;
    } catch (err) {
      // Giu nguyen chu mac dinh neu chua tai duoc
    }
  }

  // 4. Popup quang cao sau 1 phut o Trang chu + luu cookie khi dong
  const popup = document.getElementById('promo-popup');
  if (popup && getCookie(POPUP_COOKIE_NAME) !== 'true') {
    setTimeout(() => {
      popup.classList.add('open');
    }, POPUP_DELAY_MS);

    const closeBtn = document.getElementById('promo-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        popup.classList.remove('open');
        setCookie(POPUP_COOKIE_NAME, 'true', 7);
      });
    }
  }

  // 5. Gui form lien he o trang /about
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = {
        sender_name: document.getElementById('contact-name').value.trim(),
        email: document.getElementById('contact-email').value.trim(),
        message: document.getElementById('contact-message').value.trim(),
      };
      try {
        const res = await apiFetch('/api/contacts', {
          method: 'POST',
          body: JSON.stringify(body),
        });
        setMessage('contact-msg', res.message, false);
        contactForm.reset();
      } catch (err) {
        setMessage('contact-msg', err.message, true);
      }
    });
  }
});
