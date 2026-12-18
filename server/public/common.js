// JS dung chung cho 5 trang HTML: menu, dang xuat, popup 1 phut + cookie (Slide 50), lien he

const POPUP_DELAY_MS = 60000; // 1 phut = 60000 ms

// Chong XSS: doi ky tu HTML thanh chu thuong
function safeText(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

// Hien thong bao duoi form
function showMsg(id, text, isError) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = isError ? 'msg err' : 'msg ok';
}

// Ve thanh menu theo trang thai dang nhap
function renderNav(user) {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  let html = '<a href="/">Trang chủ</a>';
  if (user && user.role === 'user') {
    html += '<a href="/student/' + user.student_code + '">Bảng điểm</a>';
  }
  if (user && user.role === 'admin') {
    html += '<a href="/admin">Quản trị</a>';
    html += '<a href="/student/HS001">Xem bảng điểm</a>';
  }
  html += '<a href="/about">Giới thiệu &amp; Liên hệ</a>';

  if (user) {
    html += '<button type="button" id="logout-btn" class="btn-logout">Đăng xuất (' + safeText(user.username) + ')</button>';
  } else {
    html += '<a href="/login" class="btn-login">Đăng nhập</a>';
  }
  nav.innerHTML = html;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Bat/tat menu tren man hinh nho (<800px)
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => nav.classList.toggle('open'));
  }

  // 2. Kiem tra phien dang nhap va ve thanh menu
  const meRes = await fetch('/api/me');
  const meData = await meRes.json();
  const user = meData.user;
  renderNav(user);

  const heroBtn = document.getElementById('hero-main-btn');
  if (heroBtn && user) {
    heroBtn.href = user.role === 'admin' ? '/admin' : '/student/' + user.student_code;
    heroBtn.textContent = user.role === 'admin' ? 'Vào Trang Quản Trị' : 'Xem Bảng Điểm Của Tôi';
  }

  // 3. Tai chu gioi thieu cho Trang chu & Trang Gioi thieu tu database
  const homeIntro = document.getElementById('home-intro');
  const aboutIntro = document.getElementById('about-intro');
  if (homeIntro || aboutIntro) {
    const infoRes = await fetch('/api/info');
    const infoData = await infoRes.json();
    if (homeIntro) homeIntro.textContent = infoData.info.home_intro;
    if (aboutIntro) aboutIntro.textContent = infoData.info.about_intro;
    const contactInfo = document.getElementById('contact-info');
    if (contactInfo) contactInfo.textContent = infoData.info.contact_info;
  }

  // 4. Popup quang cao sau 1 phut o Trang chu + luu cookie khi bam Dong (Slide 50 bai 05)
  const popup = document.getElementById('promo-popup');
  if (popup && !document.cookie.includes('hide_promo_popup=true')) {
    setTimeout(() => popup.classList.add('open'), POPUP_DELAY_MS);
    const closeBtn = document.getElementById('promo-close');
    closeBtn.addEventListener('click', () => {
      popup.classList.remove('open');
      document.cookie = 'hide_promo_popup=true; max-age=604800; path=/';
    });
  }

  // 5. Gui form lien he o trang /about
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_name: document.getElementById('contact-name').value.trim(),
          email: document.getElementById('contact-email').value.trim(),
          message: document.getElementById('contact-message').value.trim(),
        }),
      });
      const data = await res.json();
      showMsg('contact-msg', data.message, !data.ok);
      if (data.ok) contactForm.reset();
    });
  }
});
