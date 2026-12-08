// Demo "system under test": a tiny insurance-quote web app + REST API.
// Zero dependencies (Node http module) so the framework runs anywhere.
// All data is synthetic and held in memory.
const http = require('http');
const crypto = require('crypto');

const PORT = Number(process.env.SUT_PORT || 3100);
const USERS = { 'demo.agent@example.test': 'Demo#Pass123' }; // synthetic test user
const tokens = new Set();
let quotes = [];
let nextId = 1;

const RATES = { auto: 1.0, home: 1.4, renters: 0.35 };

function premium({ product, coverage, age }) {
  const base = (coverage / 1000) * 12 * RATES[product];
  const ageFactor = age < 25 ? 1.35 : age > 65 ? 1.2 : 1.0;
  return Math.round(base * ageFactor * 100) / 100;
}

function validate(body) {
  const errors = [];
  if (!body || typeof body !== 'object') return ['Body must be a JSON object'];
  if (!RATES[body.product]) errors.push('product must be one of auto, home, renters');
  if (!Number.isInteger(body.coverage) || body.coverage < 5000 || body.coverage > 1000000)
    errors.push('coverage must be an integer between 5000 and 1000000');
  if (!Number.isInteger(body.age) || body.age < 18 || body.age > 100)
    errors.push('age must be an integer between 18 and 100');
  if (typeof body.customerName !== 'string' || body.customerName.trim().length < 2)
    errors.push('customerName is required');
  return errors;
}

function send(res, status, data, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type === 'application/json' ? JSON.stringify(data) : data);
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve(null); }
    });
  });
}

const authed = (req) => tokens.has((req.headers.authorization || '').replace('Bearer ', ''));

const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:sans-serif;max-width:640px;margin:40px auto}label{display:block;margin-top:12px}
.error{color:#b00020}.card{border:1px solid #ccc;padding:12px;margin-top:16px}</style></head><body>${body}</body></html>`;

const LOGIN = page('Sign in – InsureQuote Demo', `
<h1>InsureQuote Demo</h1>
<form id="login">
  <label>Email <input id="email" type="email" autocomplete="username"></label>
  <label>Password <input id="password" type="password" autocomplete="current-password"></label>
  <button id="signin" type="submit">Sign in</button>
  <p id="login-error" class="error" role="alert"></p>
</form>
<script>
document.getElementById('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const r = await fetch('/api/auth/login', {method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({email: email.value, password: password.value})});
  if (r.ok) { sessionStorage.setItem('token', (await r.json()).token); location.href = '/quote'; }
  else { document.getElementById('login-error').textContent = 'Invalid email or password'; }
});
</script>`);

const QUOTE = page('New quote – InsureQuote Demo', `
<h1>New quote</h1>
<form id="quote-form">
  <label>Customer name <input id="customerName"></label>
  <label>Product <select id="product"><option value="auto">Auto</option><option value="home">Home</option><option value="renters">Renters</option></select></label>
  <label>Coverage (USD) <input id="coverage" type="number"></label>
  <label>Driver / owner age <input id="age" type="number"></label>
  <button id="get-quote" type="submit">Get quote</button>
</form>
<ul id="errors" class="error" role="alert"></ul>
<div id="result" class="card" hidden>
  <p>Quote <span id="quote-id"></span> for <span id="quote-name"></span></p>
  <p>Monthly premium: $<span id="premium"></span></p>
</div>
<script>
const token = sessionStorage.getItem('token');
if (!token) location.href = '/';
document.getElementById('quote-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = { customerName: customerName.value, product: product.value,
    coverage: Number(coverage.value), age: Number(age.value) };
  const r = await fetch('/api/quotes', {method:'POST', headers:{'Content-Type':'application/json',
    Authorization:'Bearer '+token}, body: JSON.stringify(body)});
  const data = await r.json();
  const errs = document.getElementById('errors'); errs.innerHTML = '';
  if (!r.ok) { data.errors.forEach(m => { const li=document.createElement('li'); li.textContent=m; errs.appendChild(li); });
    document.getElementById('result').hidden = true; return; }
  document.getElementById('quote-id').textContent = data.id;
  document.getElementById('quote-name').textContent = data.customerName;
  document.getElementById('premium').textContent = data.monthlyPremium.toFixed(2);
  document.getElementById('result').hidden = false;
});
</script>`);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/') return send(res, 200, LOGIN, 'text/html');
  if (req.method === 'GET' && path === '/quote') return send(res, 200, QUOTE, 'text/html');
  if (req.method === 'GET' && path === '/health') return send(res, 200, { status: 'UP' });

  if (req.method === 'POST' && path === '/api/auth/login') {
    const body = await readBody(req);
    if (body && USERS[body.email] && USERS[body.email] === body.password) {
      const token = crypto.randomBytes(16).toString('hex');
      tokens.add(token);
      return send(res, 200, { token });
    }
    return send(res, 401, { error: 'invalid_credentials' });
  }

  if (path.startsWith('/api/quotes')) {
    if (!authed(req)) return send(res, 401, { error: 'unauthorized' });
    const id = Number(path.split('/')[3]);

    if (req.method === 'GET' && !id) return send(res, 200, quotes);
    if (req.method === 'POST' && !id) {
      const body = await readBody(req);
      const errors = validate(body);
      if (errors.length) return send(res, 400, { errors });
      const q = { id: nextId++, customerName: body.customerName.trim(), product: body.product,
        coverage: body.coverage, age: body.age, monthlyPremium: premium(body), status: 'DRAFT' };
      quotes.push(q);
      return send(res, 201, q);
    }
    const q = quotes.find((x) => x.id === id);
    if (!q) return send(res, 404, { error: 'not_found' });
    if (req.method === 'GET') return send(res, 200, q);
    if (req.method === 'PATCH') {
      const body = await readBody(req);
      if (!body || !['DRAFT', 'BOUND', 'DECLINED'].includes(body.status))
        return send(res, 400, { errors: ['status must be DRAFT, BOUND or DECLINED'] });
      q.status = body.status;
      return send(res, 200, q);
    }
    if (req.method === 'DELETE') {
      quotes = quotes.filter((x) => x.id !== id);
      return send(res, 204, '');
    }
  }
  send(res, 404, { error: 'not_found' });
});

server.listen(PORT, () => console.log(`InsureQuote demo listening on http://localhost:${PORT}`));
