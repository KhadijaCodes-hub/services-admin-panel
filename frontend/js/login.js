
const API_BASE = 'http://localhost:3000/api';
if (localStorage.getItem('adminToken')) {
  window.location.href = 'index.html';
}

const loginForm   = document.getElementById('loginForm');
const loginBtn    = document.getElementById('loginBtn');
const loginAlert  = document.getElementById('loginAlert');
const togglePwd   = document.getElementById('togglePwd');
const passwordInp = document.getElementById('password');
togglePwd.addEventListener('click', () => {
  const isText = passwordInp.type === 'text';
  passwordInp.type = isText ? 'password' : 'text';
  togglePwd.innerHTML = isText
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
});
function showAlert(msg, type = 'error') {
  loginAlert.textContent = msg;
  loginAlert.className = `alert ${type}`;
  loginAlert.classList.remove('hidden');
  setTimeout(() => loginAlert.classList.add('hidden'), 4000);
}
function setLoading(loading) {
  loginBtn.disabled = loading;
  loginBtn.querySelector('.btn-text').classList.toggle('hidden', loading);
  loginBtn.querySelector('.btn-loader').classList.toggle('hidden', !loading);
}
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  let valid = true;
  if (!username) {
    document.getElementById('usernameError').textContent = 'Username is required';
    document.getElementById('username').classList.add('error-field');
    valid = false;
  } else {
    document.getElementById('usernameError').textContent = '';
    document.getElementById('username').classList.remove('error-field');
  }
  if (!password) {
    document.getElementById('passwordError').textContent = 'Password is required';
    document.getElementById('password').classList.add('error-field');
    valid = false;
  } else {
    document.getElementById('passwordError').textContent = '';
    document.getElementById('password').classList.remove('error-field');
  }
  if (!valid) return;

  setLoading(true);

  try {
    const res  = await fetch(`${API_BASE}/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminUser',  JSON.stringify(data.user));
      showAlert(data.message, 'success');
      setTimeout(() => window.location.href = 'index.html', 700);
    } else {
      showAlert(data.message || 'Login failed.');
    }
  } catch (err) {
    showAlert('Cannot connect to server. Make sure the backend is running.');
  } finally {
    setLoading(false);
  }
});