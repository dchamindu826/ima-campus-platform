import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import '../../styles/auth.css';

export default function Login({ setLoggedInUser }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const navigate = useNavigate();

  const handleUsernameChange = (e) => {
    // Only allow numbers and the + sign
    let val = e.target.value.replace(/[^0-9+]/g, '');
    setUsername(val);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { phone: username, password });

      if (res.data.token && res.data.user) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));

        setLoggedInUser(res.data.user);
        toast.success(`Welcome back, ${res.data.user.firstName}!`);

        const role = res.data.user.role?.toUpperCase();
        if (role === 'USER' || role === 'STUDENT') {
          navigate('/student/dashboard');
        } else if (role === 'MANAGER' || role === 'ASS MANAGER') {
          navigate('/manager/dashboard');
        } else if (role === 'COORDINATOR') {
          navigate('/coordinator/dashboard');
        } else if (role === 'FINANCE') {
          navigate('/admin/finance');
        } else {
          navigate('/admin/dashboard');
        }
      }
    } catch (error) {
      setErrorMessage('Invalid phone or password');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <header className="auth-top-nav">
        <Link className="auth-brand" to="/">
          <img
            src="/erp/logo.png"
            alt="SM48"
            className="auth-brand-logo"
            onError={(e) => {
              e.currentTarget.src = '/logo.png';
            }}
          />
        </Link>
      </header>

      <div className="auth-card-container">
        <div className="auth-card-erp">
          <div className="form-inner-erp">
            <h1 className="auth-h1">Staff Portal Login</h1>
            <p className="auth-sub">Enter your staff phone number and password to sign in</p>

            {errorMessage && (
              <div className="auth-error-banner" role="alert">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} noValidate>
              <div className="form-group-erp">
                <label className="form-label-erp" htmlFor="phone-input">
                  Mobile Phone Number
                </label>
                <div className="input-wrapper-erp">
                  <input
                    id="phone-input"
                    type="tel"
                    required
                    placeholder="e.g. 0771234567 or +94771234567"
                    className="input-erp"
                    autoComplete="tel"
                    value={username}
                    onChange={handleUsernameChange}
                  />
                </div>
              </div>

              <div className="form-group-erp">
                <label className="form-label-erp" htmlFor="password-input">
                  Password
                </label>
                <div className="input-wrapper-erp">
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your account password"
                    className="input-erp has-toggle"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-primary-btn"
                disabled={loading}
              >
                {loading ? 'Authenticating…' : 'Sign In to Portal'}
              </button>
            </form>

            <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #E5E7EB', textAlign: 'center', fontSize: 12, color: '#6B7280' }}>
              Don't have a student account?{' '}
              <Link to="/register" style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>
                Register Here
              </Link>
            </div>
          </div>

          <div className="erp-auth-banner">
            <div className="erp-banner-badge">
              <strong style={{ fontSize: 18, letterSpacing: '0.04em' }}>SM48 EDUCATION</strong>
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 12px 0', lineHeight: 1.2 }}>
              Staff &amp; ERP Management
            </h2>
            <p style={{ fontSize: 13.5, opacity: 0.9, lineHeight: 1.5, margin: 0, maxWidth: 280 }}>
              Class coordination, delivery processing, timetable scheduling and student operations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
