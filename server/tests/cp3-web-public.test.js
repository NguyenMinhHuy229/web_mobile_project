const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const { app } = require('../server');
const { pool } = require('../db');

let server;
let baseUrl;

async function getTotalViews() {
  const [[row]] = await pool.query("SELECT info_value FROM site_info WHERE info_key = 'total_views'");
  return Number(row ? row.info_value : 0);
}

test.before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('Home page (/) and About page (/about) render with pure custom assets and no external UI libs', async () => {
  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /THPT Chu Văn An/);
  assert.match(homeHtml, /id="promo-popup"/);
  assert.match(homeHtml, /href="\/style\.css"/);
  assert.match(homeHtml, /src="\/common\.js"/);
  assert.doesNotMatch(homeHtml, /bootstrap|tailwind|jquery|fontawesome/i);

  const aboutRes = await fetch(`${baseUrl}/about`);
  assert.equal(aboutRes.status, 200);
  const aboutHtml = await aboutRes.text();
  assert.match(aboutHtml, /id="contact-form"/);
  assert.match(aboutHtml, /name="sender_name"/);
  assert.match(aboutHtml, /name="email"/);
  assert.match(aboutHtml, /name="message"/);
});

test('Review Focus #5: total_views increments ONLY on HTML page visits, NOT on /api/* or static assets', async () => {
  const v0 = await getTotalViews();

  await fetch(`${baseUrl}/`);
  const v1 = await getTotalViews();
  assert.equal(v1, v0 + 1);

  await fetch(`${baseUrl}/about`);
  const v2 = await getTotalViews();
  assert.equal(v2, v1 + 1);

  // Static files & API calls must NOT increment total_views
  const cssRes = await fetch(`${baseUrl}/style.css`);
  assert.equal(cssRes.status, 200);
  const jsRes = await fetch(`${baseUrl}/common.js`);
  assert.equal(jsRes.status, 200);
  await fetch(`${baseUrl}/api/info`);

  const v3 = await getTotalViews();
  assert.equal(v3, v2);
});

test('CSS defines explicit 1200px and 800px responsive breakpoints and JS defines 60s popup cookie', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'public', 'style.css'), 'utf8');
  assert.match(css, /@media\s*\(\s*max-width:\s*1200px\s*\)/);
  assert.match(css, /@media\s*\(\s*max-width:\s*800px\s*\)/);

  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'common.js'), 'utf8');
  assert.match(js, /POPUP_DELAY_MS\s*=\s*60000/);
  assert.match(js, /hide_promo_popup/);
});
