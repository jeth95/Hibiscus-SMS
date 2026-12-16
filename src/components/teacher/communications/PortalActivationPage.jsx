import React, { useState } from 'react';

const API_BASE = 'http://localhost:8080/api';
const HIBISCUS_CRIMSON = '#B81D24';
const HIBISCUS_CORAL = '#F26D3D';

const USERNAME_REGEX = /^[A-Za-z0-9%&@_!#.$*+\-=?\s]{5,}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?!.*\s).{8,}$/;

export default function PortalActivationPage({ portalType = 'STUDENT', onBackToLogin }) {
  const isParent = String(portalType).toUpperCase() === 'PARENT';
  const roleLabel = isParent ? 'Parent' : 'Student';
  const normalizedPortalType = isParent ? 'PARENT' : 'STUDENT';

  // 'key' -> 'username' -> 'password' -> 'done'
  const [step, setStep] = useState('key');
  const [activationKey, setActivationKey] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const goToLoginScreen = (withCredentials = false) => {
    const cleanUser = username.trim();
    const payload = withCredentials
      ? {
          username: cleanUser,
          password,
          portalType: normalizedPortalType
        }
      : {
          username: '',
          password: '',
          portalType: normalizedPortalType
        };

    try {
      if (withCredentials && cleanUser && password) {
        sessionStorage.setItem('hibiscus_prefill_login', JSON.stringify(payload));
      } else {
        sessionStorage.removeItem('hibiscus_prefill_login');
      }
    } catch {
      // ignore storage errors
    }

    if (typeof onBackToLogin === 'function') {
      onBackToLogin(payload);
    } else {
      const loginPath = isParent ? '/login/parent' : '/login/student';
      window.location.href = loginPath;
    }
  };

  const handleValidateKey = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedKey = activationKey.trim().toUpperCase();
    if (!trimmedKey) {
      setErrorMsg('Please enter or paste your activation key.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/portal/activation/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activationKey: trimmedKey,
          portalType: normalizedPortalType
        })
      });

      if (res.ok) {
        setActivationKey(trimmedKey);
        setStep('username');
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData?.message || 'Invalid or already used activation key.');
      }
    } catch {
      setErrorMsg('Unable to reach the server to validate your key.');
    } finally {
      setLoading(false);
    }
  };

  const handleUsernameContinue = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanUsername = username.trim();

    if (cleanUsername.length < 5) {
      setErrorMsg('Usernames must be at least 5 characters long.');
      return;
    }
    if (!USERNAME_REGEX.test(cleanUsername)) {
      setErrorMsg(
        'Username can only include letters, numbers, or allowed symbols (% & _ @ ! # . $ * + - = ?).'
      );
      return;
    }

    setUsername(cleanUsername);
    setStep('password');
  };

  const handlePasswordContinue = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!PASSWORD_REGEX.test(password)) {
      setErrorMsg(
        'Password must be at least 8 characters long, include at least 1 uppercase letter, 1 lowercase letter, 1 number, and contain no spaces.'
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/portal/activation/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activationKey: activationKey.trim().toUpperCase(),
          portalType: normalizedPortalType,
          username: username.trim(),
          password
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorMsg(errData?.message || 'Failed to save your account. Please try again.');
        return;
      }

      setStep('done');
    } catch {
      setErrorMsg('Network error while saving your portal account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#1F2937',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      <header
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: `3px solid ${HIBISCUS_CRIMSON}`,
          padding: '10px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: '700',
            fontSize: '1.05rem',
            color: HIBISCUS_CRIMSON
          }}
        >
          <span>Hibiscus</span>
          <span style={{ color: '#6B7280', fontWeight: '500', fontSize: '0.88rem' }}>
            | {roleLabel} Web Portal
          </span>
        </div>

        <button
          type="button"
          onClick={() => goToLoginScreen(false)}
          style={{
            backgroundColor: HIBISCUS_CRIMSON,
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '4px',
            padding: '6px 14px',
            fontSize: '0.84rem',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Log In
        </button>
      </header>

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '28px 16px'
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            backgroundColor: '#FFFFFF',
            borderRadius: '6px',
            borderTop: `4px solid ${HIBISCUS_CORAL}`,
            boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)',
            padding: '24px 26px',
            color: '#1F2937'
          }}
        >
          <h2
            style={{
              margin: '0 0 8px 0',
              fontSize: '1.25rem',
              fontWeight: '700',
              textAlign: 'center'
            }}
          >
            {roleLabel} Account Activation
          </h2>

          {step === 'key' && (
            <>
              <p
                style={{
                  margin: '0 0 16px 0',
                  fontSize: '0.86rem',
                  color: '#4B5563',
                  textAlign: 'center',
                  lineHeight: 1.45
                }}
              >
                To activate your Hibiscus {roleLabel} Portal account, enter or paste the activation key
                you received in your invitation email below.
              </p>

              <form onSubmit={handleValidateKey}>
                <input
                  type="text"
                  placeholder="activation key"
                  value={activationKey}
                  onChange={(e) => setActivationKey(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.9rem',
                    border: '1px solid #D1D5DB',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    boxSizing: 'border-box',
                    textAlign: 'center'
                  }}
                />

                {errorMsg && (
                  <div
                    style={{
                      color: '#991B1B',
                      fontSize: '0.82rem',
                      marginBottom: '10px',
                      textAlign: 'center',
                      lineHeight: 1.4
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    backgroundColor: HIBISCUS_CRIMSON,
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '9px 14px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  {loading ? 'Validating...' : 'Validate Activation Key'}
                </button>
              </form>
            </>
          )}

          {step === 'username' && (
            <>
              <p
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '0.88rem',
                  color: '#1F2937',
                  fontWeight: '600',
                  textAlign: 'center'
                }}
              >
                Your activation key has been accepted.
              </p>
              <p
                style={{
                  margin: '0 0 10px 0',
                  fontSize: '0.84rem',
                  color: '#4B5563',
                  textAlign: 'center',
                  lineHeight: 1.45
                }}
              >
                To create your Hibiscus Portal Account please select a username for your account.
                Usernames must be at least 5 characters long and can only include letters, numbers,
                or the following symbols:
              </p>
              <p
                style={{
                  margin: '0 0 10px 0',
                  fontSize: '0.84rem',
                  color: '#374151',
                  fontWeight: '600',
                  textAlign: 'center'
                }}
              >
                % &amp; _ @ ! # . $ * + - = ?
              </p>
              <p
                style={{
                  margin: '0 0 16px 0',
                  fontSize: '0.82rem',
                  color: '#6B7280',
                  textAlign: 'center',
                  lineHeight: 1.4
                }}
              >
                If you already have a Hibiscus Portal Account, enter the username for that account and
                your new account will be linked with that account.
              </p>

              <form onSubmit={handleUsernameContinue}>
                <input
                  type="text"
                  placeholder="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.9rem',
                    border: '1px solid #D1D5DB',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    boxSizing: 'border-box',
                    textAlign: 'center'
                  }}
                />

                {errorMsg && (
                  <div
                    style={{
                      color: '#991B1B',
                      fontSize: '0.82rem',
                      marginBottom: '10px',
                      textAlign: 'center',
                      lineHeight: 1.4
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  style={{
                    width: '100%',
                    backgroundColor: HIBISCUS_CRIMSON,
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '9px 14px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  Continue
                </button>
              </form>
            </>
          )}

          {step === 'password' && (
            <>
              <p
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '0.88rem',
                  color: '#1F2937',
                  fontWeight: '600',
                  textAlign: 'center'
                }}
              >
                Enter a password for your account and confirm it.
              </p>
              <p
                style={{
                  margin: '0 0 16px 0',
                  fontSize: '0.83rem',
                  color: '#4B5563',
                  textAlign: 'center',
                  lineHeight: 1.45
                }}
              >
                Passwords must be at least 8 chars long, must contain at least 1 uppercase letter, 1
                lowercase letter, 1 number, and cannot contain any white space.
              </p>

              <form onSubmit={handlePasswordContinue}>
                <input
                  type="password"
                  placeholder="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.9rem',
                    border: '1px solid #D1D5DB',
                    borderRadius: '4px',
                    marginBottom: '10px',
                    boxSizing: 'border-box',
                    textAlign: 'center'
                  }}
                />

                <input
                  type="password"
                  placeholder="confirm password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    fontSize: '0.9rem',
                    border: '1px solid #D1D5DB',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    boxSizing: 'border-box',
                    textAlign: 'center'
                  }}
                />

                {errorMsg && (
                  <div
                    style={{
                      color: '#991B1B',
                      fontSize: '0.82rem',
                      marginBottom: '10px',
                      textAlign: 'center',
                      lineHeight: 1.4
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    backgroundColor: HIBISCUS_CRIMSON,
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '9px 14px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}
                >
                  {loading ? 'Saving...' : 'Continue'}
                </button>
              </form>
            </>
          )}

          {step === 'done' && (
            <div style={{ textAlign: 'center', padding: '6px 0' }}>
              <p
                style={{
                  margin: '0 0 10px 0',
                  fontSize: '0.92rem',
                  color: '#1F2937',
                  fontWeight: '600'
                }}
              >
                Your {roleLabel} Portal account has been activated!
              </p>
              <p
                style={{
                  margin: '0 0 16px 0',
                  fontSize: '0.84rem',
                  color: '#4B5563'
                }}
              >
                Username <strong>{username}</strong> has been saved. You can now log in.
              </p>
              <button
                type="button"
                onClick={() => goToLoginScreen(true)}
                style={{
                  backgroundColor: HIBISCUS_CRIMSON,
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '8px 18px',
                  fontSize: '0.88rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Go to Log In
              </button>
            </div>
          )}
        </div>
      </main>

      <footer
        style={{
          backgroundColor: '#111827',
          color: '#9CA3AF',
          fontSize: '0.78rem',
          padding: '10px 24px',
          textAlign: 'center'
        }}
      >
        Hibiscus School Portal
      </footer>
    </div>
  );
}