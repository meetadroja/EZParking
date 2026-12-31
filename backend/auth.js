// Add to script.js DOMContentLoaded for login/register handlers
// Placed here as example, but add these functions and call in window.addEventListener('DOMContentLoaded', () => { ... });

async function handleLogin(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (res.ok) {
      localStorage.setItem('token', result.token);
      alert('Login successful!');
      bootstrap.Offcanvas.getInstance(document.getElementById('signin')).hide();
    } else {
      alert(result.msg || 'Login failed');
    }
  } catch (e) {
    alert('Login failed');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData);
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (res.ok) {
      localStorage.setItem('token', result.token);
      alert('Registration successful!');
      bootstrap.Offcanvas.getInstance(document.getElementById('login')).hide();
    } else {
      alert(result.msg || 'Registration failed');
    }
  } catch (e) {
    alert('Registration failed');
  }
}

// In DOMContentLoaded:
document.getElementById('loginForm')?.addEventListener('submit', handleLogin);
document.getElementById('registerForm')?.addEventListener('submit', handleRegister);

// Fix EV form names (add these lines in EV form fields):
// Name: <input type="text" name="name" ...>

