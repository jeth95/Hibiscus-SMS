import React, { useState, useEffect } from 'react';
import LoginPage from './components/shared/LoginPage';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import StudentDashboard from './components/student/StudentDashboard';
import ParentDashboard from './components/parent/ParentDashboard';
import PortalActivationPage from './components/teacher/communications/PortalActivationPage';
import { normalizeEmail } from './components/shared/HibiscusTheme.jsx';

export { HibiscusBrandMark } from './components/shared/HibiscusTheme.jsx';

const STORAGE_KEY = 'hibiscus_session_v1';
const SESSION_KEYS_TO_CLEAR = ['hibiscus_user', STORAGE_KEY, 'user', 'currentUser'];

const clearStoredSession = () => {
  SESSION_KEYS_TO_CLEAR.forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  });
};

const getActivationPortalType = (pathname = '') => {
  const cleanPath = String(pathname).toLowerCase().replace(/\/+$/, '');
  if (cleanPath.endsWith('/activation/parent')) return 'PARENT';
  if (cleanPath.endsWith('/activation/student')) return 'STUDENT';
  return null;
};

const getLoginRouteForPortal = (portalType = '') => {
  const normalized = String(portalType || '').trim().toUpperCase();
  if (normalized === 'PARENT' || normalized === 'GUARDIAN') return '/login/parent';
  if (normalized === 'STUDENT') return '/login/student';
  return '/login';
};

const defaultTeacherLabel = (username = '') => {
  const clean = String(username || '').trim();
  if (!clean) return '';
  if (/^mr[a-z]+$/i.test(clean)) {
    const rest = clean.slice(2);
    return `Mr. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  if (/^ms[a-z]+$/i.test(clean)) {
    const rest = clean.slice(2);
    return `Ms. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  if (/^mrs[a-z]+$/i.test(clean)) {
    const rest = clean.slice(3);
    return `Mrs. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  return clean
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const normalizeRoleKey = (user) => {
  const raw = String(user?.role || user?.userType || '')
    .trim()
    .toLowerCase()
    .replace(/[\s/_-]+/g, '');
  if (raw === 'student') return 'student';
  if (raw === 'guardian' || raw === 'parent' || raw === 'parentguardian') return 'guardian';
  if (raw === 'teacher') return 'teacher';
  if (raw === 'admin' || raw === 'administrator') return 'admin';
  return '';
};

const extractTeacherHandle = (user) => {
  if (!user || typeof user !== 'object') return '';
  const rawTeacherObj =
    typeof user.teacher === 'object' && user.teacher !== null
      ? user.teacher.username || user.teacher.name || ''
      : typeof user.teacher === 'string'
      ? user.teacher
      : '';

  const candidate =
    user.teacherUsername ||
    user.teacher_username ||
    rawTeacherObj ||
    user.instructor ||
    user.teacherId ||
    user.teacher_id ||
    '';

  return String(candidate).trim().toLowerCase();
};

const extractTenantHandle = (user, fallbackTeacher = '') => {
  if (!user || typeof user !== 'object') return fallbackTeacher;
  const rawTenant =
    user.tenantId ||
    user.tenant_id ||
    user.schoolId ||
    user.school_id ||
    user.schoolName ||
    user.school_name ||
    user.institution ||
    '';
  const clean = String(rawTenant).trim();
  if (!clean || clean.toLowerCase() === 'default_school') {
    return fallbackTeacher;
  }
  return clean;
};

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [loginPrefill, setLoginPrefill] = useState(null);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      return parsed && normalizeRoleKey(parsed) ? parsed : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (currentUser && normalizeRoleKey(currentUser)) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUser]);

  const handleNavigateToLogin = (payload = null) => {
    const targetPortal = payload?.portalType || activationPortalType || '';
    const nextPath = getLoginRouteForPortal(targetPortal);

    clearStoredSession();
    setCurrentUser(null);
    setLoginPrefill(
      payload && (payload.username || payload.password || payload.portalType)
        ? payload
        : null
    );

    window.history.pushState({}, '', nextPath);
    setPathname(nextPath);
  };

  const activationPortalType = getActivationPortalType(pathname);
  if (activationPortalType) {
    return (
      <PortalActivationPage
        portalType={activationPortalType}
        onBackToLogin={handleNavigateToLogin}
      />
    );
  }

  const handleLogin = (sessionUser) => {
    if (!sessionUser || !normalizeRoleKey(sessionUser)) {
      setCurrentUser(null);
      return;
    }
    setLoginPrefill(null);
    setCurrentUser(sessionUser);
    if (window.location.pathname.startsWith('/login')) {
      window.history.pushState({}, '', '/');
      setPathname('/');
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    setLoginPrefill(null);
    setCurrentUser(null);
  };

  const roleKey = currentUser ? normalizeRoleKey(currentUser) : '';

  if (!currentUser || !roleKey) {
    return (
      <LoginPage
        initialCredentials={loginPrefill}
        onLogin={handleLogin}
      />
    );
  }

  const teacherUsername = extractTeacherHandle(currentUser);
  const tenantId = extractTenantHandle(currentUser, teacherUsername);

  if (roleKey === 'student') {
    const realTeacherEmail = normalizeEmail(currentUser.teacherEmail || '');
    const explicitStudentId =
      currentUser.studentId ?? currentUser.student_id ?? null;

    return (
      <StudentDashboard
        studentId={explicitStudentId}
        studentName={
          currentUser.studentName ||
          currentUser.student_name ||
          currentUser.fullName ||
          currentUser.full_name ||
          currentUser.name ||
          currentUser.username ||
          ''
        }
        teacherName={
          currentUser.teacherName ||
          currentUser.teacher_name ||
          defaultTeacherLabel(teacherUsername)
        }
        teacherEmail={realTeacherEmail}
        termLabel={currentUser.termLabel || 'Trimester 2'}
        termRange={
          currentUser.termRange || 'November 16, 2026  to  January 22, 2027'
        }
        tenantId={tenantId}
        teacherUsername={teacherUsername}
        onLogout={handleLogout}
      />
    );
  }

  if (roleKey === 'guardian') {
    const linkedStudents = Array.isArray(currentUser.linkedStudents)
      ? currentUser.linkedStudents
      : Array.isArray(currentUser.students)
      ? currentUser.students
      : Array.isArray(currentUser.guardianStudents)
      ? currentUser.guardianStudents
      : [];

    const resolvedParentUserId =
      currentUser.parentUserId ??
      currentUser.parent_user_id ??
      currentUser.userId ??
      currentUser.user_id ??
      currentUser.id ??
      null;

    const resolvedGuardianId =
      currentUser.guardianId ?? currentUser.guardian_id ?? null;

    return (
      <ParentDashboard
        parentUserId={resolvedParentUserId}
        guardianId={resolvedGuardianId}
        parentName={
          currentUser.guardianName ||
          currentUser.guardian_name ||
          currentUser.parentName ||
          currentUser.fullName ||
          currentUser.full_name ||
          (currentUser.name && currentUser.name !== currentUser.username
            ? currentUser.name
            : '')
        }
        parentEmail={normalizeEmail(
          currentUser.guardianEmail || currentUser.parentEmail || currentUser.email || ''
        )}
        parentUsername={currentUser.username || ''}
        linkedStudents={linkedStudents}
        studentId={currentUser.studentId ?? currentUser.student_id ?? null}
        studentName={currentUser.studentName || currentUser.student_name || ''}
        teacherName={
          currentUser.teacherName ||
          currentUser.teacher_name ||
          defaultTeacherLabel(teacherUsername)
        }
        teacherEmail={normalizeEmail(currentUser.teacherEmail || '')}
        termLabel={currentUser.termLabel || 'Trimester 2'}
        termRange={
          currentUser.termRange || 'November 16, 2026  to  January 22, 2027'
        }
        tenantId={tenantId}
        teacherUsername={teacherUsername}
        onLogout={handleLogout}
      />
    );
  }

  if (roleKey === 'teacher' || roleKey === 'admin') {
    return (
      <TeacherDashboard
        user={currentUser}
        currentUser={currentUser}
        tenantId={tenantId}
        teacherUsername={teacherUsername}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <LoginPage
      initialCredentials={loginPrefill}
      onLogin={handleLogin}
    />
  );
}
