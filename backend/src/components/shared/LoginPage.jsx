import React, { useState, useEffect } from 'react';
import { ChevronDown, Lock, User, ShieldCheck } from 'lucide-react';
import { HibiscusFlowerMark } from './HibiscusTheme';

const API_BASE = 'http://localhost:8080/api';
const DEFAULT_SCHOOL_TENANT = '';
const DEFAULT_TEACHER_OWNER = '';
const PREFILL_STORAGE_KEY = 'hibiscus_prefill_login';

const UNIFORM_THEME = {
  accent: '#F26D3D',
  accentHover: '#E3532B',
  gold: '#F7B733',
  badgeBg: 'rgba(242, 109, 61, 0.22)'
};

const DEFAULT_HERO_IMAGE =
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80';

const ROLE_CONFIGS = {
  Teacher: {
    roleKey: 'TEACHER',
    label: 'Teacher',
    headline: 'Teacher Gradebook & Classroom Workspace',
    description:
      'Manage classes, grade assignments, publish announcements, and review student performance.',
    heroImage:
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80'
  },
  Student: {
    roleKey: 'STUDENT',
    label: 'Student',
    headline: 'Student Classes, Grades & Assignments',
    description:
      'Check your current courses, upcoming due dates, grades, and teacher updates.',
    heroImage:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80'
  },
  Parent: {
    roleKey: 'GUARDIAN',
    label: 'Parent',
    headline: 'Parent & Family Progress Hub',
    description:
      'Monitor your linked students’ classes, grades, tuition status, and school notices.',
    heroImage:
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80'
  },
  Administrator: {
    roleKey: 'ADMIN',
    label: 'Administrator',
    headline: 'School Administration & Oversight',
    description:
      'Oversee school operations, user accounts, records, and campus-wide reporting.',
    heroImage:
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80'
  }
};

function FallbackHeroArtwork({ role }) {
  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none'
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fallbackBgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#161E27" />
          <stop offset="55%" stopColor="#262028" />
          <stop offset="100%" stopColor="#3B211E" />
        </linearGradient>
      </defs>
      <rect width="800" height="450" fill="url(#fallbackBgGrad)" />
      <circle cx="670" cy="110" r="150" fill="#F26D3D" opacity="0.16" />
      <circle cx="580" cy="340" r="190" fill="#F7B733" opacity="0.1" />

      {role === 'Parent' && (
        <g transform="translate(470, 120)">
          <circle cx="90" cy="70" r="34" fill="#F7B733" opacity="0.85" />
          <path d="M35 185 C35 135, 145 135, 145 185 Z" fill="#F26D3D" opacity="0.9" />
          <circle cx="195" cy="88" r="25" fill="#F26D3D" opacity="0.9" />
          <path d="M155 185 C155 145, 235 145, 235 185 Z" fill="#F7B733" opacity="0.8" />
        </g>
      )}
    </svg>
  );
}

const normalizeRole = (rawRole = '') => {
  const clean = String(rawRole || '')
    .trim()
    .toUpperCase()
    .replace(/[\s/_-]+/g, '');
  if (clean === 'PARENT' || clean === 'PARENTGUARDIAN' || clean === 'GUARDIAN') {
    return 'GUARDIAN';
  }
  if (clean === 'ADMINISTRATOR' || clean === 'ADMIN') {
    return 'ADMIN';
  }
  if (clean === 'STUDENT') {
    return 'STUDENT';
  }
  if (clean === 'TEACHER') {
    return 'TEACHER';
  }
  return '';
};

const labelForRole = (normalizedRole = '') => {
  if (normalizedRole === 'TEACHER') return 'Teacher';
  if (normalizedRole === 'ADMIN') return 'Administrator';
  if (normalizedRole === 'STUDENT') return 'Student';
  if (normalizedRole === 'GUARDIAN') return 'Parent';
  return '';
};

const clearAllSessionStorage = () => {
  const keys = ['hibiscus_user', 'hibiscus_session_v1', 'user', 'currentUser'];
  keys.forEach((k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore storage errors
    }
  });
};

const readPrefillCredentials = (initialCredentials) => {
  if (initialCredentials && (initialCredentials.username || initialCredentials.password)) {
    return initialCredentials;
  }

  try {
    const raw = window.sessionStorage.getItem(PREFILL_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PREFILL_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const resolvePayloadDisplayName = (payload, fallbackUsername = '') => {
  const first = String(payload?.firstName || payload?.first_name || '').trim();
  const last = String(payload?.lastName || payload?.last_name || '').trim();
  const joinedName = first && last ? `${first} ${last}` : last || first || '';

  const candidate = String(
    payload?.fullName ||
      payload?.full_name ||
      payload?.guardianName ||
      payload?.guardian_name ||
      payload?.studentName ||
      payload?.student_name ||
      joinedName ||
      payload?.name ||
      ''
  ).trim();

  if (candidate && candidate.toLowerCase() !== String(fallbackUsername || '').trim().toLowerCase()) {
    return candidate;
  }
  return candidate || fallbackUsername;
};

export default function LoginPage({
  tenantId = DEFAULT_SCHOOL_TENANT,
  defaultTeacherUsername = DEFAULT_TEACHER_OWNER,
  initialCredentials = null,
  onLogin,
  onLoginSuccess
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const activeConfig = selectedRole ? ROLE_CONFIGS[selectedRole] : null;
  const heroImage = activeConfig ? activeConfig.heroImage : DEFAULT_HERO_IMAGE;

  useEffect(() => {
    const prefill = readPrefillCredentials(initialCredentials);
    if (!prefill) return;

    if (prefill.username) {
      setUsername(String(prefill.username));
    }
    if (prefill.password) {
      setPassword(String(prefill.password));
    }

    const normalized = normalizeRole(prefill.portalType || prefill.role || '');
    const roleOption = labelForRole(normalized);
    if (roleOption && ROLE_CONFIGS[roleOption]) {
      setSelectedRole(roleOption);
    }
  }, [initialCredentials]);

  useEffect(() => {
    setImgFailed(false);
  }, [heroImage]);

  const handleRoleSelect = (roleName) => {
    setSelectedRole(roleName);
    setShowRoleDropdown(false);
    setErrorMessage('');
  };

  const completeLogin = (userPayload, expectedRole) => {
    const actualRole = normalizeRole(userPayload?.role || userPayload?.userType || '');
    if (!actualRole) {
      setErrorMessage('Account role could not be verified. Access denied.');
      return;
    }

    if (actualRole !== expectedRole) {
      const actualLabel = labelForRole(actualRole) || actualRole;
      setErrorMessage(
        `Access denied: this account is for ${actualLabel}, not ${selectedRole}.`
      );
      return;
    }

    const uname = String(userPayload?.username || username || '').trim();
    const resolvedTenant = String(
      userPayload?.tenantId || userPayload?.tenant_id || tenantId || ''
    ).trim();

    const resolvedTeacher = String(
      userPayload?.teacherUsername ||
        userPayload?.teacher_username ||
        (actualRole === 'TEACHER' ? uname : defaultTeacherUsername) ||
        ''
    )
      .trim()
      .toLowerCase();

    const accountUserId =
      userPayload?.userId ??
      userPayload?.user_id ??
      userPayload?.id ??
      null;

    const resolvedStudentId =
      actualRole === 'STUDENT'
        ? (userPayload?.studentId ?? userPayload?.student_id ?? null)
        : null;

    const resolvedGuardianId =
      actualRole === 'GUARDIAN'
        ? (userPayload?.guardianId ?? userPayload?.guardian_id ?? null)
        : null;

    const resolvedParentUserId =
      actualRole === 'GUARDIAN'
        ? (userPayload?.parentUserId ?? userPayload?.parent_user_id ?? accountUserId)
        : null;

    const finalized = {
      ...userPayload,
      id: accountUserId,
      userId: accountUserId,
      studentId: resolvedStudentId,
      guardianId: resolvedGuardianId,
      parentUserId: resolvedParentUserId,
      username: uname,
      role: actualRole,
      tenantId: resolvedTenant,
      teacherUsername: resolvedTeacher,
      teacherName: userPayload?.teacherName || resolvedTeacher,
      name: resolvePayloadDisplayName(userPayload, uname)
    };

    clearAllSessionStorage();
    try {
      const serialized = JSON.stringify(finalized);
      window.localStorage.setItem('hibiscus_user', serialized);
      window.localStorage.setItem('hibiscus_session_v1', serialized);
    } catch {
      // ignore storage errors
    }

    if (typeof onLogin === 'function') {
      onLogin(finalized);
    }
    if (typeof onLoginSuccess === 'function') {
      onLoginSuccess(finalized);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!selectedRole || !activeConfig) {
      setErrorMessage('Please choose Teacher, Student, Parent, or Administrator first.');
      return;
    }

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    clearAllSessionStorage();
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: cleanUser,
          password,
          role: activeConfig.roleKey,
          ...(tenantId ? { tenantId } : {})
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        setErrorMessage(errData.message || 'Invalid username or password.');
        return;
      }

      const userData = await response.json();
      completeLogin(userData, activeConfig.roleKey);
    } catch {
      setErrorMessage('Unable to reach authentication server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#1F2933',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'sans-serif'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '16px 40px',
          minHeight: '68px',
          backgroundColor: '#161E27',
          borderBottom: `2px solid ${UNIFORM_THEME.accent}`,
          color: '#FAF8F6'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <HibiscusFlowerMark size={48} />
          <div>
            <span
              style={{
                fontSize: '1.35rem',
                fontWeight: 'bold',
                letterSpacing: '0.5px',
                color: UNIFORM_THEME.gold
              }}
            >
              Hibiscus
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                color: '#E6DFD8',
                marginLeft: '8px',
                textTransform: 'uppercase',
                letterSpacing: '1px'
              }}
            >
              School Management System
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            fontSize: '0.9rem',
            color: '#E6DFD8'
          }}
        >
          <span>Academics</span>
          <span>Portals</span>
          <span>Support</span>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowRoleDropdown((prev) => !prev)}
              style={{
                backgroundColor: UNIFORM_THEME.accent,
                color: '#FFFFFF',
                border: `1px solid ${UNIFORM_THEME.gold}`,
                padding: '8px 16px',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>{selectedRole || 'Select Role'}</span>
              <ChevronDown size={16} />
            </button>

            {showRoleDropdown && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '42px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6DFD8',
                  borderRadius: '6px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
                  width: '180px',
                  zIndex: 100,
                  overflow: 'hidden'
                }}
              >
                {Object.keys(ROLE_CONFIGS).map((roleName) => {
                  const isSelected = selectedRole === roleName;
                  return (
                    <button
                      key={roleName}
                      type="button"
                      onClick={() => handleRoleSelect(roleName)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '10px 16px',
                        fontSize: '0.9rem',
                        color: isSelected ? UNIFORM_THEME.accentHover : '#1F2933',
                        fontWeight: isSelected ? 'bold' : 'normal',
                        backgroundColor: isSelected ? '#FFF5F0' : '#FFFFFF',
                        cursor: 'pointer',
                        border: 'none',
                        borderBottom: '1px solid #FAF8F6'
                      }}
                    >
                      {roleName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', position: 'relative' }}>
        <div
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            backgroundColor: '#161E27',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '60px',
            color: '#FFFFFF'
          }}
        >
          {!imgFailed ? (
            <img
              key={heroImage}
              src={heroImage}
              alt={selectedRole ? `${selectedRole} workspace` : 'Hibiscus school campus'}
              onError={() => setImgFailed(true)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                pointerEvents: 'none'
              }}
            />
          ) : (
            <FallbackHeroArtwork role={selectedRole} />
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to right, rgba(22, 30, 39, 0.88), rgba(22, 30, 39, 0.44))',
              pointerEvents: 'none'
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '520px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: UNIFORM_THEME.badgeBg,
                border: `1px solid ${UNIFORM_THEME.gold}`,
                color: UNIFORM_THEME.gold,
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                marginBottom: '16px'
              }}
            >
              <ShieldCheck size={14} />
              <span>{activeConfig ? activeConfig.label : 'Hibiscus Sign In'}</span>
            </div>
            <h1 style={{ fontSize: '2.4rem', margin: '0 0 14px 0', lineHeight: '1.2' }}>
              {activeConfig
                ? activeConfig.headline
                : 'Unified Academic & Gradebook Management'}
            </h1>
            <p style={{ fontSize: '1rem', color: '#FAF8F6', lineHeight: '1.6', margin: 0 }}>
              {activeConfig
                ? activeConfig.description
                : 'Choose Teacher, Student, Parent, or Administrator to sign in to your workspace.'}
            </p>
          </div>
        </div>

        <div
          style={{
            width: '440px',
            backgroundColor: '#1F2933',
            borderLeft: '1px solid #334155',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px'
          }}
        >
          <form
            onSubmit={handleLoginSubmit}
            style={{
              width: '100%',
              maxWidth: '330px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              <h2 style={{ color: '#FFFFFF', margin: '0 0 6px 0', fontSize: '1.4rem' }}>
                Sign In
              </h2>
              <span style={{ fontSize: '0.85rem', color: '#E6DFD8' }}>
                {selectedRole ? (
                  <>
                    Role:{' '}
                    <strong style={{ color: UNIFORM_THEME.gold }}>{selectedRole}</strong>
                  </>
                ) : (
                  'No role selected'
                )}
              </span>
            </div>

            {errorMessage && (
              <div
                style={{
                  backgroundColor: 'rgba(184, 29, 36, 0.25)',
                  border: '1px solid #EF4444',
                  color: '#FEF2F2',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontSize: '0.82rem',
                  textAlign: 'center'
                }}
              >
                {errorMessage}
              </div>
            )}

            <div style={{ position: 'relative' }}>
              <User
                size={18}
                color={UNIFORM_THEME.gold}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '12px 12px 12px 40px',
                  borderRadius: '6px',
                  border: '1px solid #475569',
                  backgroundColor: '#161E27',
                  color: '#FFFFFF',
                  fontSize: '0.95rem',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              <Lock
                size={18}
                color={UNIFORM_THEME.gold}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)'
                }}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '12px 12px 12px 40px',
                  borderRadius: '6px',
                  border: '1px solid #475569',
                  backgroundColor: '#161E27',
                  color: '#FFFFFF',
                  fontSize: '0.95rem',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !activeConfig}
              style={{
                backgroundColor: activeConfig ? UNIFORM_THEME.accent : '#475569',
                color: '#FFFFFF',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                fontWeight: 'bold',
                fontSize: '1rem',
                cursor: activeConfig ? 'pointer' : 'not-allowed',
                marginTop: '4px',
                opacity: isLoading ? 0.7 : 1
              }}
            >
              {isLoading ? 'Verifying...' : 'Log In'}
            </button>
          </form>
        </div>
      </div>

      <div
        style={{
          backgroundColor: '#161E27',
          borderTop: '1px solid #334155',
          color: '#E6DFD8',
          padding: '14px 40px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.82rem'
        }}
      >
        <span>© 2026 Hibiscus School Management System</span>
        <div style={{ display: 'flex', gap: '20px' }}>
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
        </div>
      </div>
    </div>
  );
}