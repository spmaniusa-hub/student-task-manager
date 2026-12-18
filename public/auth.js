const API_BASE_URL = 'http://localhost:3000';

// Match the exact element IDs in public/index.html
const showLoginBtn = document.getElementById('show-login-btn');
const showRegisterBtn = document.getElementById('show-register-btn');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const forgotForm = document.getElementById('forgot-form');
const resetForm = document.getElementById('reset-form');
const forgotPasswordBtn = document.getElementById('forgot-password-btn');
const backToLoginFromForgot = document.getElementById('back-to-login-from-forgot');
const backToLoginFromReset = document.getElementById('back-to-login-from-reset');
const authMessage = document.getElementById('auth-message');

// Display a success or error message in #auth-message
function showMessage(text, type) {
  authMessage.textContent = text;
  authMessage.className = `message-box ${type}`;
}

// Hide the message banner
function clearMessage() {
  authMessage.textContent = '';
  authMessage.className = 'message-box hidden';
}

// Switch between Login, Register, Forgot Password, and Reset Password forms
function switchTab(mode) {
  clearMessage();

  const isLogin = mode === 'login';
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';

  loginForm.classList.toggle('hidden', !isLogin);
  registerForm.classList.toggle('hidden', !isRegister);
  forgotForm.classList.toggle('hidden', !isForgot);
  resetForm.classList.toggle('hidden', !isReset);

  showLoginBtn.classList.toggle('active', isLogin);
  showLoginBtn.setAttribute('aria-pressed', String(isLogin));

  showRegisterBtn.classList.toggle('active', isRegister);
  showRegisterBtn.setAttribute('aria-pressed', String(isRegister));
}

showLoginBtn.addEventListener('click', () => switchTab('login'));
showRegisterBtn.addEventListener('click', () => switchTab('register'));
forgotPasswordBtn.addEventListener('click', () => switchTab('forgot'));
backToLoginFromForgot.addEventListener('click', () => switchTab('login'));
backToLoginFromReset.addEventListener('click', () => switchTab('login'));

// Handle Registration Form Submit
registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  if (!name || !email || !password) {
    showMessage('Please fill in all fields.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Registration failed.', 'error');
      return;
    }

    // Clear the form, switch to Login, and show success message
    registerForm.reset();
    switchTab('login');
    showMessage(
      data.message || 'Account created! You can now log in.',
      'success'
    );
  } catch (error) {
    console.error('Registration network error:', error);
    showMessage(
      'Unable to connect to the server. Please make sure the backend is running.',
      'error'
    );
  }
});

// Handle Login Form Submit
loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    showMessage('Please enter your email and password.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Login failed.', 'error');
      return;
    }

    // Redirect to the dashboard after the session cookie is set
    window.location.href = 'dashboard.html';
  } catch (error) {
    console.error('Login network error:', error);
    showMessage(
      'Unable to connect to the server. Please make sure the backend is running.',
      'error'
    );
  }
});

// Handle Forgot Password Form Submit
forgotForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const email = document.getElementById('forgot-email').value.trim();

  if (!email) {
    showMessage('Please enter your email address.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to request reset token.', 'error');
      return;
    }

    forgotForm.reset();
    switchTab('reset');
    showMessage(
      data.message || 'Check the server terminal for your reset token.',
      'success'
    );
  } catch (error) {
    console.error('Forgot password network error:', error);
    showMessage(
      'Unable to connect to the server. Please make sure the backend is running.',
      'error'
    );
  }
});

// Handle Reset Password Form Submit
resetForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const token = document.getElementById('reset-token').value.trim();
  const newPassword = document.getElementById('reset-new-password').value;

  if (!token || !newPassword) {
    showMessage('Please enter the reset token and a new password.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ token, newPassword })
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Password reset failed.', 'error');
      return;
    }

    resetForm.reset();
    switchTab('login');
    showMessage(
      data.message || 'Password reset successfully. You can now log in.',
      'success'
    );
  } catch (error) {
    console.error('Reset password network error:', error);
    showMessage(
      'Unable to connect to the server. Please make sure the backend is running.',
      'error'
    );
  }
});
