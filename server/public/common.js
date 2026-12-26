// JS dung chung cho 5 trang HTML: menu, dang xuat, popup 1 phut + cookie, lien he

const POPUP_DELAY_MS = 60000; // 1 phut = 60000 ms

// Hien thong bao xanh hoac do duoi form
function showMsg(id, text, isError) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  if (isError) {
    el.className = 'msg err';
  } else {
    el.className = 'msg ok';
  }
}

// Ve thanh menu phia tren tuy theo tai khoan da dang nhap hay chua
function renderNav(user) {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  let html = '<a href="/">Trang chủ</a>';

  if (user && user.role === 'user') {
    html = html + '<a href="/student/' + user.student_code + '">Bảng điểm</a>';
  }
  if (user && user.role === 'admin') {
    html = html + '<a href="/admin">Quản trị</a>';
    html = html + '<a href="/student/HS001">Xem bảng điểm</a>';
  }

  html = html + '<a href="/about">Giới thiệu &amp; Liên hệ</a>';

  if (user) {
    html = html + '<button type="button" id="logout-btn" class="btn-logout">Đăng xuất (' + user.username + ')</button>';
  } else {
    html = html + '<a href="/login" class="btn-login">Đăng nhập</a>';
  }

  nav.innerHTML = html;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async function () {
      await fetch('/api/logout', { method: 'POST' });
      window.location.href = '/';
    });
  }
}

document.addEventListener('DOMContentLoaded', async function () {
  // 1. Bat/tat menu khi man hinh nho hon 800px
  const menuBtn = document.getElementById('menu-btn');
  const nav = document.getElementById('main-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      if (nav.classList.contains('open')) {
        nav.classList.remove('open');
      } else {
        nav.classList.add('open');
      }
    });
  }

  // 2. Hoi server xem ai dang dang nhap roi ve thanh menu
  const meRes = await fetch('/api/me');
  const meData = await meRes.json();
  const user = meData.user;
  renderNav(user);

  // Doi nut chinh tren Trang chu neu da dang nhap
  const heroBtn = document.getElementById('hero-main-btn');
  if (heroBtn && user) {
    if (user.role === 'admin') {
      heroBtn.href = '/admin';
      heroBtn.textContent = 'Vào Trang Quản Trị';
    } else {
      heroBtn.href = '/student/' + user.student_code;
      heroBtn.textContent = 'Xem Bảng Điểm Của Tôi';
    }
  }

  // 3. Tai chu gioi thieu va thong tin lien he tu database
  const homeIntro = document.getElementById('home-intro');
  const aboutIntro = document.getElementById('about-intro');
  if (homeIntro || aboutIntro) {
    const infoRes = await fetch('/api/info');
    const infoData = await infoRes.json();
    if (homeIntro) {
      homeIntro.textContent = infoData.info.home_intro;
    }
    if (aboutIntro) {
      aboutIntro.textContent = infoData.info.about_intro;
    }
    const contactInfo = document.getElementById('contact-info');
    if (contactInfo) {
      contactInfo.textContent = infoData.info.contact_info;
    }
  }

  // 4. Popup quang cao sau 1 phut o Trang chu + luu cookie khi bam Dong
  const popup = document.getElementById('promo-popup');
  if (popup && !document.cookie.includes('hide_promo_popup=true')) {
    setTimeout(function () {
      popup.classList.add('open');
    }, POPUP_DELAY_MS);

    const closeBtn = document.getElementById('promo-close');
    closeBtn.addEventListener('click', function () {
      popup.classList.remove('open');
      document.cookie = 'hide_promo_popup=true; max-age=604800; path=/';
    });
  }

  // 5. Gui form lien he o trang /about
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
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
      if (data.ok) {
        contactForm.reset();
      }
    });
  }
});
