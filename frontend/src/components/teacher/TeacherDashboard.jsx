import React, { useState, useEffect, useCallback } from 'react';
import { HibiscusBrandMark } from '../shared/HibiscusTheme';
import StudentsTab from './StudentsTab';
import ClassesTab from './ClassesTab';
import AssignmentsTab from './AssignmentsTab';
import AttendanceLogTab from './AttendanceLogTab';
import BehaviorLogTab from './BehaviorLogTab';
import PortalAccountsTab from './communications/PortalAccountsTab';
import PublicProfileTab from './communications/PublicProfileTab';
import EmailTab from './communications/EmailTab';
import TeacherOptionsWorkspace, { OPTIONS_NAV_ITEMS } from './options/TeacherOptionsWorkspace';

const DEFAULT_COVER_BANNER = 'linear-gradient(125deg, #23533A 0%, #D9532F 60%, #E5A920 100%)';

const QUICK_SHORTCUTS = [
  {
    id: 'enter-assignment-scores',
    title: 'Enter assignment scores',
    description: 'Jump to Assignments to enter or update scores',
    targetTab: 'Assignments',
    path: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </>
    )
  },
  {
    id: 'create-assignment',
    title: 'Create assignment',
    description: 'Jump to Assignments to create a new assignment',
    targetTab: 'Assignments',
    path: (
      <>
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      </>
    )
  },
  {
    id: 'take-attendance',
    title: 'Take attendance',
    description: 'Open Attendance Log to record daily attendance',
    targetTab: 'AttendanceLog',
    path: (
      <>
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </>
    )
  },
  {
    id: 'record-behavior-attendance',
    title: 'Record behavior attendance',
    description: 'Open Behavior Log to record conduct notes',
    targetTab: 'BehaviorLog',
    path: (
      <>
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </>
    )
  },
  {
    id: 'post-memo',
    title: 'Post memo',
    description: 'Open Memos to write or view memos',
    targetTab: 'Memos',
    path: (
      <>
        <line x1="12" y1="20" x2="12" y2="10" />
        <line x1="18" y1="20" x2="18" y2="4" />
        <line x1="6" y1="20" x2="6" y2="16" />
      </>
    )
  },
  {
    id: 'send-email',
    title: 'Send email',
    description: 'Open Email to message students or families',
    targetTab: 'Email',
    path: (
      <>
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </>
    )
  },
  {
    id: 'schedule-event',
    title: 'Schedule event',
    description: 'Open Calendar to schedule events and deadlines',
    targetTab: 'Calendar',
    path: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </>
    )
  },
  {
    id: 'post-bulletin',
    title: 'Post bulletin',
    description: 'Open Bulletin Board to post announcements',
    targetTab: 'Bulletin Board',
    path: (
      <>
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </>
    )
  },
  {
    id: 'create-lesson-log-entry',
    title: 'Create lesson log entry',
    description: 'Open Lessons Log to add a lesson entry',
    targetTab: 'Lessons Log',
    path: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </>
    )
  },
  {
    id: 'post-to-blog',
    title: 'Post to blog',
    description: 'Open Blog to publish a post',
    targetTab: 'Blog',
    path: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  },
  {
    id: 'manage-web-portal-accounts',
    title: 'Manage web portal accounts',
    description: 'Open Portal Account Management',
    targetTab: 'Portal Account Management',
    path: (
      <>
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </>
    )
  }
];

const ShortcutIcon = ({ title, description, onClick, path, stroke = '#5C6B63' }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        title={`${title} — ${description}`}
        aria-label={title}
        onClick={(e) => {
          e.stopPropagation();
          setHovered(false);
          if (typeof onClick === 'function') onClick(e);
        }}
        style={{
          background: hovered ? 'var(--hb-accent-soft)' : 'transparent',
          border: hovered ? '1px solid #F7C5B4' : '1px solid transparent',
          borderRadius: '8px',
          padding: '6px',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke={hovered ? 'var(--hb-accent)' : stroke}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {path}
        </svg>
      </button>

      {hovered && (
        <div
          role="tooltip"
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '6px',
            width: '220px',
            backgroundColor: '#18221D',
            color: '#FFFFFF',
            padding: '8px 11px',
            borderRadius: '10px',
            fontSize: '0.75rem',
            lineHeight: 1.35,
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.22)',
            zIndex: 200,
            pointerEvents: 'none',
            textAlign: 'left'
          }}
        >
          <div style={{ fontWeight: '700', marginBottom: '2px', color: 'var(--hb-gold)' }}>
            {title}
          </div>
          <div style={{ color: '#F8FAFC' }}>{description}</div>
        </div>
      )}
    </div>
  );
};

const SummaryLogCard = ({ title, rows, onRowClick }) => {
  const [hoveredLabel, setHoveredLabel] = useState(null);

  return (
    <div style={{ ...cardStyle, padding: '14px 18px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 32px 32px 32px',
          gap: '6px',
          alignItems: 'center',
          marginBottom: '8px'
        }}
      >
        <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: 'var(--hb-ink)' }}>
          {title}
        </h4>
        <span style={logColHeaderStyle}>T</span>
        <span style={logColHeaderStyle}>Y</span>
        <span style={logColHeaderStyle}>W</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        {rows.map((row) => {
          const isHovered = hoveredLabel === row.label;
          return (
            <div
              key={row.label}
              role="button"
              tabIndex={0}
              onMouseEnter={() => setHoveredLabel(row.label)}
              onMouseLeave={() => setHoveredLabel(null)}
              onClick={(e) => {
                e.stopPropagation();
                onRowClick();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onRowClick();
                }
              }}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 32px 32px 32px',
                gap: '6px',
                alignItems: 'center',
                fontSize: '0.82rem',
                padding: '4px 8px',
                margin: '0 -8px',
                borderRadius: '8px',
                backgroundColor: isHovered ? 'var(--hb-bg)' : 'transparent',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease'
              }}
            >
              <span style={{ fontWeight: '500', color: 'var(--hb-ink)' }}>{row.label}</span>
              <span style={{ textAlign: 'center', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                {row.t}
              </span>
              <span style={{ textAlign: 'center', fontWeight: '600', color: 'var(--hb-muted)', fontVariantNumeric: 'tabular-nums' }}>
                {row.y}
              </span>
              <span style={{ textAlign: 'center', fontWeight: '600', color: 'var(--hb-muted)', fontVariantNumeric: 'tabular-nums' }}>
                {row.w}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const getDefaultTeacherMeta = (username) => {
  if (username === 'msaul') {
    return {
      name: 'Mr. Saul',
      email: 'saul@school.com',
      initials: 'MS',
      gradebookName: "Saul's Workspace 2026 - 2027",
      stats: { classes: 0, assignments: 0, students: 0 }
    };
  }
  return {
    name: 'Mr. Woo',
    email: 'mrwoo@school.com',
    initials: 'MW',
    gradebookName: 'Hibiscus Studio 2026 - 2027',
    stats: { classes: 0, assignments: 0, students: 0 }
  };
};

const normalizeTeacherName = (candidate, username, fallback) => {
  const clean = String(candidate || '').trim();
  const handle = String(username || '').trim().toLowerCase();
  if (clean && clean.toLowerCase() !== handle) {
    return clean;
  }
  return fallback;
};

const normalizeClassesList = (rawClasses, totalStudentsFallback = 0) => {
  if (!Array.isArray(rawClasses)) return [];
  const list = rawClasses.map((cls, index) => {
    if (typeof cls === 'string') {
      return {
        id: null,
        rowKey: `cls-${index}`,
        name: cls,
        studentsCount: 0,
        flagsCount: 0,
        students: []
      };
    }
    const resolvedId = cls.id ?? cls.classId ?? null;
    const enrolledList = Array.isArray(cls.students)
      ? cls.students
      : Array.isArray(cls.studentIds)
      ? cls.studentIds
      : [];
    const rawCount =
      cls.studentsCount ??
      cls.studentCount ??
      cls.student_count ??
      cls.students_count ??
      cls.enrolledCount ??
      (enrolledList.length > 0 ? enrolledList.length : undefined);

    return {
      id: resolvedId,
      rowKey: resolvedId ?? `cls-${index}`,
      name: cls.name || cls.className || cls.title || '',
      studentsCount: rawCount !== undefined ? Number(rawCount) || 0 : 0,
      hasExplicitCount: rawCount !== undefined,
      flagsCount: cls.flagsCount ?? cls.flagCount ?? cls.alerts ?? 0,
      students: enrolledList
    };
  });

  if (list.length === 1 && !list[0].hasExplicitCount && Number(totalStudentsFallback) > 0) {
    list[0].studentsCount = Number(totalStudentsFallback);
  }

  return list;
};

const normalizeAttendanceRows = (rawAttendance) => {
  const defaults = [
    { label: 'Absent', t: 0, y: 0, w: 0 },
    { label: 'Tardy', t: 0, y: 0, w: 0 },
    { label: 'Nurse', t: 0, y: 0, w: 0 },
    { label: 'Excused', t: 0, y: 0, w: 0 }
  ];
  if (!rawAttendance || typeof rawAttendance !== 'object') return defaults;

  if (Array.isArray(rawAttendance)) {
    return defaults.map((def) => {
      const match = rawAttendance.find(
        (item) => String(item?.label || item?.status || '').toLowerCase() === def.label.toLowerCase()
      );
      return match
        ? {
            label: def.label,
            t: match.t ?? match.today ?? 0,
            y: match.y ?? match.yesterday ?? 0,
            w: match.w ?? match.week ?? 0
          }
        : def;
    });
  }

  return defaults.map((def) => {
    const key = def.label.toLowerCase();
    const entry = rawAttendance[key] || rawAttendance[def.label] || {};
    return {
      label: def.label,
      t: entry.t ?? entry.today ?? 0,
      y: entry.y ?? entry.yesterday ?? 0,
      w: entry.w ?? entry.week ?? 0
    };
  });
};

const normalizeBehaviorRows = (rawBehavior) => {
  const defaults = [
    { label: 'Major Incident', t: 0, y: 0, w: 0 },
    { label: 'Minor Incident', t: 0, y: 0, w: 0 }
  ];
  if (!rawBehavior || typeof rawBehavior !== 'object') return defaults;

  if (Array.isArray(rawBehavior)) {
    return defaults.map((def) => {
      const match = rawBehavior.find(
        (item) => String(item?.label || item?.type || '').toLowerCase() === def.label.toLowerCase()
      );
      return match
        ? {
            label: def.label,
            t: match.t ?? match.today ?? 0,
            y: match.y ?? match.yesterday ?? 0,
            w: match.w ?? match.week ?? 0
          }
        : def;
    });
  }

  return defaults.map((def) => {
    const key = def.label === 'Major Incident' ? 'major' : 'minor';
    const entry = rawBehavior[key] || rawBehavior[def.label] || {};
    return {
      label: def.label,
      t: entry.t ?? entry.today ?? 0,
      y: entry.y ?? entry.yesterday ?? 0,
      w: entry.w ?? entry.week ?? 0
    };
  });
};

export default function TeacherDashboard({
  user,
  currentUser,
  tenantId: tenantProp,
  teacherUsername: teacherUsernameProp,
  onLogout
}) {
  const activeUser = user || currentUser || null;

  const [activeTab, setActiveTab] = useState('Home');
  const [tabResetKey, setTabResetKey] = useState(0);
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);
  const [selectedClassFilter, setSelectedClassFilter] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [classSelectionKey, setClassSelectionKey] = useState(0);

  const [openMenu, setOpenMenu] = useState(null);

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const currentUsername = (
    teacherUsernameProp ||
    activeUser?.username ||
    'mrwoo'
  )
    .trim()
    .toLowerCase();

  const activeTenantId = (
    tenantProp ||
    activeUser?.tenantId ||
    currentUsername
  )
    .trim()
    .toLowerCase();

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const readSavedSetup = useCallback(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('hibiscus_user') || 'null');
      if (saved && (saved.username || '').trim().toLowerCase() === currentUsername) {
        return saved;
      }
    } catch {
      // ignore storage error
    }
    return null;
  }, [currentUsername]);

  const readSavedProfile = useCallback(() => {
    try {
      const raw = localStorage.getItem(
        `hibiscus_public_profile_${activeTenantId}_${currentUsername}`
      );
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [activeTenantId, currentUsername]);

  const savedSetup = readSavedSetup();
  const savedProfile = readSavedProfile();
  const defaults = getDefaultTeacherMeta(currentUsername);

  const initialConfigured =
    activeUser?.isConfigured !== undefined
      ? Boolean(activeUser.isConfigured)
      : savedSetup?.isConfigured !== undefined
      ? Boolean(savedSetup.isConfigured)
      : true;

  const initialGradebookName =
    savedSetup?.gradebookName ||
    activeUser?.gradebookName ||
    defaults.gradebookName;

  const [hasGradebookSetup, setHasGradebookSetup] = useState(initialConfigured);
  const [newGradebookName, setNewGradebookName] = useState('');
  const [newSubject, setNewSubject] = useState('');

  const closeAllDropdowns = () => setOpenMenu(null);

  const triggerTabNavigation = (tabName) => {
    setActiveTab(tabName);
    setTabResetKey((prev) => prev + 1);
    closeAllDropdowns();
  };

  const [dashboardData, setDashboardData] = useState({
    teacher: {
      username: currentUsername,
      name: normalizeTeacherName(
        savedProfile?.sharedName || activeUser?.name || savedSetup?.name,
        currentUsername,
        defaults.name
      ),
      email: savedProfile?.email || activeUser?.email || savedSetup?.email || defaults.email,
      initials:
        savedProfile?.initials ||
        activeUser?.initials ||
        savedSetup?.initials ||
        defaults.initials,
      avatarBg: savedProfile?.avatarBg || '#7E22CE',
      avatarImage: savedProfile?.avatarImage || '',
      coverImage: savedProfile?.coverImage || DEFAULT_COVER_BANNER,
      gradebookName: initialGradebookName,
      stats: defaults.stats
    },
    classes: [],
    attendance: [],
    behavior: [],
    newsFeed: [],
    upcomingEvents: []
  });

  useEffect(() => {
    const latestSaved = readSavedSetup();
    const latestProfile = readSavedProfile();
    const nextDefaults = getDefaultTeacherMeta(currentUsername);
    const nextConfigured =
      activeUser?.isConfigured !== undefined
        ? Boolean(activeUser.isConfigured)
        : latestSaved?.isConfigured !== undefined
        ? Boolean(latestSaved.isConfigured)
        : true;

    setHasGradebookSetup(nextConfigured);
    setDashboardData((prev) => ({
      ...prev,
      teacher: {
        ...prev.teacher,
        username: currentUsername,
        name: normalizeTeacherName(
          latestProfile?.sharedName || activeUser?.name || latestSaved?.name,
          currentUsername,
          nextDefaults.name
        ),
        email:
          latestProfile?.email ||
          activeUser?.email ||
          latestSaved?.email ||
          nextDefaults.email,
        initials:
          latestProfile?.initials ||
          activeUser?.initials ||
          latestSaved?.initials ||
          nextDefaults.initials,
        avatarBg: latestProfile?.avatarBg || prev.teacher.avatarBg || '#7E22CE',
        avatarImage:
          latestProfile?.avatarImage !== undefined
            ? latestProfile.avatarImage
            : prev.teacher.avatarImage || '',
        coverImage:
          latestProfile?.coverImage || prev.teacher.coverImage || DEFAULT_COVER_BANNER,
        gradebookName:
          latestSaved?.gradebookName ||
          activeUser?.gradebookName ||
          nextDefaults.gradebookName,
        stats: nextDefaults.stats
      }
    }));
  }, [currentUsername, activeUser, readSavedSetup, readSavedProfile]);

  const refreshDashboardData = useCallback(() => {
    if (!hasGradebookSetup) return;

    const query = `tenantId=${encodeURIComponent(activeTenantId)}&teacherUsername=${encodeURIComponent(currentUsername)}`;
    fetch(`http://localhost:8080/api/teacher/dashboard?${query}`, {
      headers: {
        'X-Tenant-Id': activeTenantId
      }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;

        const latestSaved = readSavedSetup();
        const latestProfile = readSavedProfile();
        const nextDefaults = getDefaultTeacherMeta(currentUsername);
        const preferredGradebookName =
          latestSaved?.gradebookName ||
          activeUser?.gradebookName ||
          data?.teacher?.gradebookName ||
          nextDefaults.gradebookName;

        const backendStats = data?.teacher?.stats || {};
        const scopedStats = {
          classes: backendStats.classes ?? 0,
          assignments: backendStats.assignments ?? 0,
          students: backendStats.students ?? 0
        };

        const resolvedTeacherName = normalizeTeacherName(
          latestProfile?.sharedName ||
            data?.teacher?.name ||
            activeUser?.name ||
            latestSaved?.name,
          currentUsername,
          nextDefaults.name
        );

        setDashboardData((prev) => ({
          ...prev,
          ...data,
          teacher: {
            ...prev.teacher,
            ...(data.teacher || {}),
            username: currentUsername,
            name: resolvedTeacherName,
            email:
              latestProfile?.email ||
              data?.teacher?.email ||
              activeUser?.email ||
              latestSaved?.email ||
              nextDefaults.email,
            initials:
              latestProfile?.initials ||
              data?.teacher?.initials ||
              activeUser?.initials ||
              latestSaved?.initials ||
              nextDefaults.initials,
            avatarBg: latestProfile?.avatarBg || prev.teacher.avatarBg || '#7E22CE',
            avatarImage:
              latestProfile?.avatarImage !== undefined
                ? latestProfile.avatarImage
                : prev.teacher.avatarImage || '',
            coverImage:
              latestProfile?.coverImage ||
              data?.teacher?.coverImage ||
              prev.teacher.coverImage ||
              DEFAULT_COVER_BANNER,
            gradebookName: preferredGradebookName,
            stats: scopedStats
          }
        }));
      })
      .catch((err) => console.log('Dashboard sync pending:', err));
  }, [
    hasGradebookSetup,
    activeTenantId,
    currentUsername,
    readSavedSetup,
    readSavedProfile,
    activeUser
  ]);

  useEffect(() => {
    refreshDashboardData();
  }, [refreshDashboardData, dashboardRefreshKey, activeTab]);

  useEffect(() => {
    const handleDataChanged = () => {
      setDashboardRefreshKey((prev) => prev + 1);
    };
    window.addEventListener('hibiscus:data-changed', handleDataChanged);
    return () => window.removeEventListener('hibiscus:data-changed', handleDataChanged);
  }, []);

  const handleOpenSpecificClass = (cls) => {
    setSelectedClassFilter(cls?.name || null);
    setSelectedClassId(cls?.id ?? null);
    setClassSelectionKey((prev) => prev + 1);
    setActiveTab('Classes');
    closeAllDropdowns();
  };

  const handleOpenClassStudents = (cls) => {
    setSelectedClassFilter(cls?.name || null);
    setSelectedClassId(cls?.id ?? null);
    setClassSelectionKey((prev) => prev + 1);
    setActiveTab('Students');
    closeAllDropdowns();
  };

  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    const trimmedTitle = newGradebookName.trim();
    if (!trimmedTitle) return;

    const updatedUser = {
      ...activeUser,
      username: currentUsername,
      tenantId: activeTenantId,
      gradebookName: trimmedTitle,
      primarySubject: newSubject.trim(),
      isConfigured: true
    };

    try {
      localStorage.setItem('hibiscus_user', JSON.stringify(updatedUser));
    } catch (err) {
      console.log('Unable to persist user state locally:', err);
    }

    fetch('http://localhost:8080/api/teacher/setup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-Id': activeTenantId
      },
      body: JSON.stringify({
        username: currentUsername,
        tenantId: activeTenantId,
        gradebookName: trimmedTitle,
        primarySubject: newSubject.trim(),
        isConfigured: true
      })
    }).catch(() => {});

    setDashboardData((prev) => ({
      ...prev,
      teacher: {
        ...prev.teacher,
        username: currentUsername,
        gradebookName: trimmedTitle,
        stats: { classes: 0, assignments: 0, students: 0 }
      }
    }));
    setHasGradebookSetup(true);
  };

  const isOptionsTab = OPTIONS_NAV_ITEMS.includes(activeTab);
  const isProfileTab =
    activeTab === 'Your Public Profile' || activeTab === 'Public Profile';
  const isEmailTab = activeTab === 'Email';
  const isPortalAccountsTab = activeTab === 'Portal Account Management';

  const homeCoverValue = dashboardData.teacher.coverImage || DEFAULT_COVER_BANNER;
  const isHomeCoverUrl =
    typeof homeCoverValue === 'string' &&
    (homeCoverValue.startsWith('data:') || homeCoverValue.startsWith('http'));

  const homeClasses = normalizeClassesList(
    dashboardData.classes,
    dashboardData.teacher.stats.students
  );
  const homeAttendance = normalizeAttendanceRows(dashboardData.attendance);
  const homeBehavior = normalizeBehaviorRows(dashboardData.behavior);
  const homeNewsFeed = Array.isArray(dashboardData.newsFeed) ? dashboardData.newsFeed : [];
  const homeEvents = Array.isArray(dashboardData.upcomingEvents)
    ? dashboardData.upcomingEvents
    : [];

  if (!hasGradebookSetup) {
    return (
      <div
        data-hibiscus-app="true"
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--hb-bg)',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 50,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 32px',
            backgroundColor: 'var(--hb-surface)',
            borderBottom: '1px solid var(--hb-border)'
          }}
        >
          <HibiscusBrandMark size={28} showTitle={true} title="Hibiscus" />
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center', fontSize: '0.85rem' }}>
            <strong>{dashboardData.teacher.name}</strong>
            <button
              type="button"
              onClick={onLogout}
              style={{
                background: 'none',
                border: '1px solid var(--hb-border)',
                borderRadius: '10px',
                padding: '6px 12px',
                cursor: 'pointer',
                color: 'var(--hb-accent)',
                fontWeight: '600'
              }}
            >
              Logout
            </button>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 20px'
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--hb-surface)',
              padding: '38px',
              borderRadius: '20px',
              boxShadow: 'var(--hb-shadow)',
              width: '100%',
              maxWidth: '470px',
              border: '1px solid var(--hb-border)'
            }}
          >
            <h2 style={{ margin: '0 0 6px 0', fontSize: '1.35rem' }}>
              Welcome, {dashboardData.teacher.name}
            </h2>
            <p style={{ color: 'var(--hb-muted)', fontSize: '0.88rem', margin: '0 0 22px 0' }}>
              Set up your workspace to start managing classes, students, and daily logs.
            </p>

            <form
              onSubmit={handleSetupSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    fontWeight: '600',
                    marginBottom: '6px'
                  }}
                >
                  Workspace / Gradebook Title
                </label>
                <input
                  type="text"
                  value={newGradebookName}
                  onChange={(e) => setNewGradebookName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--hb-border)',
                    fontSize: '0.92rem'
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.82rem',
                    fontWeight: '600',
                    marginBottom: '6px'
                  }}
                >
                  Primary Subject / Department
                </label>
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--hb-border)',
                    fontSize: '0.92rem'
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  backgroundColor: 'var(--hb-accent)',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '12px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '0.95rem',
                  cursor: 'pointer'
                }}
              >
                Create Workspace
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const sidebarLinks = [
    {
      key: 'Home',
      label: 'Overview',
      active: activeTab === 'Home',
      onClick: () => triggerTabNavigation('Home')
    },
    {
      key: 'Students',
      label: 'Students',
      active: activeTab === 'Students',
      onClick: () => {
        setSelectedClassFilter(null);
        setSelectedClassId(null);
        triggerTabNavigation('Students');
      }
    },
    {
      key: 'Classes',
      label: 'Classes',
      active: activeTab === 'Classes',
      onClick: () => {
        setSelectedClassFilter(null);
        setSelectedClassId(null);
        triggerTabNavigation('Classes');
      }
    },
    {
      key: 'Assignments',
      label: 'Assignments',
      active: activeTab === 'Assignments',
      onClick: () => triggerTabNavigation('Assignments')
    }
  ];

  return (
    <div
      data-hibiscus-app="true"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--hb-bg)',
        display: 'grid',
        gridTemplateColumns: '240px 1fr'
      }}
      onClick={closeAllDropdowns}
    >
      {/* Left Navigation Rail */}
      <aside
        style={{
          backgroundColor: 'var(--hb-surface)',
          borderRight: '1px solid var(--hb-border)',
          padding: '22px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          height: '100vh',
          boxSizing: 'border-box',
          zIndex: 60
        }}
      >
        <div>
          <div
            onClick={() => triggerTabNavigation('Home')}
            style={{ cursor: 'pointer', padding: '0 8px 16px', borderBottom: '1px solid var(--hb-border)' }}
          >
            <HibiscusBrandMark size={28} showTitle={true} title="Hibiscus" />
            <div
              style={{
                marginTop: '8px',
                fontSize: '0.78rem',
                fontWeight: '600',
                color: 'var(--hb-leaf)',
                backgroundColor: 'var(--hb-leaf-soft)',
                padding: '4px 10px',
                borderRadius: '8px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {dashboardData.teacher.gradebookName}
            </div>
          </div>

          <nav style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {sidebarLinks.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  item.onClick();
                }}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: item.active ? '700' : '500',
                  backgroundColor: item.active ? 'var(--hb-accent-soft)' : 'transparent',
                  color: item.active ? 'var(--hb-accent)' : 'var(--hb-ink)'
                }}
              >
                {item.label}
              </button>
            ))}

            {/* Logs */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'logs' ? null : 'logs')}
                style={{
                  ...railGroupButtonStyle,
                  backgroundColor:
                    activeTab === 'AttendanceLog' || activeTab === 'BehaviorLog'
                      ? 'var(--hb-accent-soft)'
                      : 'transparent',
                  color:
                    activeTab === 'AttendanceLog' || activeTab === 'BehaviorLog'
                      ? 'var(--hb-accent)'
                      : 'var(--hb-ink)'
                }}
              >
                <span>Logs</span>
                <span>{openMenu === 'logs' ? '▴' : '▾'}</span>
              </button>
              {openMenu === 'logs' && (
                <div style={railSubmenuStyle}>
                  <div style={submenuItemStyle} onClick={() => triggerTabNavigation('AttendanceLog')}>
                    Attendance
                  </div>
                  <div style={submenuItemStyle} onClick={() => triggerTabNavigation('BehaviorLog')}>
                    Behavior
                  </div>
                </div>
              )}
            </div>

            {/* Reports */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'reports' ? null : 'reports')}
                style={railGroupButtonStyle}
              >
                <span>Reports</span>
                <span>{openMenu === 'reports' ? '▴' : '▾'}</span>
              </button>
              {openMenu === 'reports' && (
                <div style={railSubmenuStyle}>
                  <div
                    style={submenuItemStyle}
                    onClick={() => triggerTabNavigation('ReportGenerator')}
                  >
                    Report Generator
                  </div>
                  <div style={submenuItemStyle} onClick={() => triggerTabNavigation('ReportArchive')}>
                    Report Archive
                  </div>
                </div>
              )}
            </div>

            {/* Communications */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'comms' ? null : 'comms')}
                style={{
                  ...railGroupButtonStyle,
                  backgroundColor:
                    isPortalAccountsTab || isProfileTab || isEmailTab
                      ? 'var(--hb-accent-soft)'
                      : 'transparent',
                  color:
                    isPortalAccountsTab || isProfileTab || isEmailTab
                      ? 'var(--hb-accent)'
                      : 'var(--hb-ink)'
                }}
              >
                <span>Communications</span>
                <span>{openMenu === 'comms' ? '▴' : '▾'}</span>
              </button>
              {openMenu === 'comms' && (
                <div style={railSubmenuStyle}>
                  {[
                    'Portal Account Management',
                    'Your Public Profile',
                    'Email',
                    'Calendar',
                    'Video Meetings',
                    'News Feed',
                    'Memos',
                    'Bulletin Board',
                    'Lessons Log',
                    'Blog'
                  ].map((item) => (
                    <div
                      key={item}
                      style={{
                        ...submenuItemStyle,
                        fontWeight: activeTab === item ? '700' : '500',
                        color: activeTab === item ? 'var(--hb-accent)' : 'var(--hb-ink)'
                      }}
                      onClick={() => triggerTabNavigation(item)}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Options */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'options' ? null : 'options')}
                style={{
                  ...railGroupButtonStyle,
                  backgroundColor: isOptionsTab ? 'var(--hb-accent-soft)' : 'transparent',
                  color: isOptionsTab ? 'var(--hb-accent)' : 'var(--hb-ink)'
                }}
              >
                <span>Options</span>
                <span>{openMenu === 'options' ? '▴' : '▾'}</span>
              </button>
              {openMenu === 'options' && (
                <div style={railSubmenuStyle}>
                  {OPTIONS_NAV_ITEMS.map((item) => (
                    <div
                      key={item}
                      style={{
                        ...submenuItemStyle,
                        fontWeight: activeTab === item ? '700' : '500',
                        color: activeTab === item ? 'var(--hb-accent)' : 'var(--hb-ink)'
                      }}
                      onClick={() => triggerTabNavigation(item)}
                    >
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Bottom Rail Account Footer */}
        <div
          style={{
            borderTop: '1px solid var(--hb-border)',
            paddingTop: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
          }}
        >
          <div
            onClick={() => triggerTabNavigation('Your Public Profile')}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', minWidth: 0 }}
          >
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                backgroundColor: dashboardData.teacher.avatarBg || '#7E22CE',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.82rem',
                fontWeight: '700',
                flexShrink: 0,
                overflow: 'hidden'
              }}
            >
              {dashboardData.teacher.avatarImage ? (
                <img
                  src={dashboardData.teacher.avatarImage}
                  alt={dashboardData.teacher.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                dashboardData.teacher.initials
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.84rem',
                  fontWeight: '700',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {dashboardData.teacher.name}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--hb-muted)' }}>
                {new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            style={{
              background: 'none',
              border: '1px solid var(--hb-border)',
              borderRadius: '8px',
              padding: '5px 9px',
              cursor: 'pointer',
              fontSize: '0.76rem',
              fontWeight: '600',
              color: 'var(--hb-accent)'
            }}
          >
            Out
          </button>
        </div>
      </aside>

      {/* Right Content Column */}
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {!isPortalAccountsTab && !isProfileTab && !isEmailTab && (
          <header
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 50,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '14px 28px',
              backgroundColor: 'var(--hb-surface)',
              borderBottom: '1px solid var(--hb-border)',
              gap: '16px',
              flexWrap: 'wrap'
            }}
          >
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>
              {activeTab === 'Home'
                ? 'Overview'
                : activeTab === 'AttendanceLog'
                ? 'Attendance Log'
                : activeTab === 'BehaviorLog'
                ? 'Behavior Log'
                : isOptionsTab
                ? 'Workspace Options'
                : activeTab}
            </h1>

            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
              {QUICK_SHORTCUTS.map((item) => (
                <ShortcutIcon
                  key={item.id}
                  title={item.title}
                  description={item.description}
                  path={item.path}
                  onClick={() => triggerTabNavigation(item.targetTab)}
                />
              ))}

              <span style={{ width: '1px', height: '18px', backgroundColor: 'var(--hb-border)', margin: '0 4px' }} />

              <ShortcutIcon
                title="More options"
                description="Open Workspace Options"
                onClick={() => triggerTabNavigation(OPTIONS_NAV_ITEMS[0] || 'Gradebook Setup')}
                path={
                  <>
                    <circle cx="12" cy="12" r="1" />
                    <circle cx="12" cy="5" r="1" />
                    <circle cx="12" cy="19" r="1" />
                  </>
                }
              />

              <ShortcutIcon
                title="Connection status"
                description={isOnline ? 'Online and synced' : 'Offline'}
                stroke={isOnline ? 'var(--hb-leaf)' : 'var(--hb-accent)'}
                onClick={() => setDashboardRefreshKey((prev) => prev + 1)}
                path={
                  <>
                    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                    <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                    <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                    <line x1="12" y1="20" x2="12.01" y2="20" />
                  </>
                }
              />

              <ShortcutIcon
                title="Help"
                description="Hover any icon to see what it does; click to open its page"
                onClick={() => {}}
                path={
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </>
                }
              />
            </div>
          </header>
        )}

        <main style={{ flex: 1 }}>
          {activeTab === 'Home' && (
            <div
              style={{
                padding: '18px 24px 28px',
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1fr)',
                gap: '14px',
                alignItems: 'start'
              }}
            >
              {/* Left Column: Profile Card (same width as card underneath) + News Feed + Upcoming Events */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
                <div
                  style={{
                    ...cardStyle,
                    width: '100%'
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => triggerTabNavigation('Your Public Profile')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        triggerTabNavigation('Your Public Profile');
                      }
                    }}
                    style={{
                      height: '68px',
                      width: '100%',
                      cursor: 'pointer',
                      background: isHomeCoverUrl
                        ? `url("${homeCoverValue}") center/cover no-repeat`
                        : homeCoverValue
                    }}
                  />

                  <div
                    style={{
                      padding: '12px 20px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        minWidth: 0
                      }}
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerTabNavigation('Your Public Profile');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            triggerTabNavigation('Your Public Profile');
                          }
                        }}
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '12px',
                          backgroundColor: dashboardData.teacher.avatarBg || '#7E22CE',
                          color: '#FFFFFF',
                          border: '3px solid #FFFFFF',
                          boxShadow: '0 3px 10px rgba(15, 23, 42, 0.14)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.05rem',
                          fontWeight: '700',
                          marginTop: '-26px',
                          overflow: 'hidden',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                      >
                        {dashboardData.teacher.avatarImage ? (
                          <img
                            src={dashboardData.teacher.avatarImage}
                            alt={dashboardData.teacher.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          dashboardData.teacher.initials
                        )}
                      </div>

                      <div style={{ paddingTop: '2px', minWidth: 0 }}>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: '1.04rem',
                            fontWeight: '700',
                            lineHeight: 1.25,
                            color: 'var(--hb-ink)'
                          }}
                        >
                          {dashboardData.teacher.name}
                        </h2>
                        <div
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--hb-muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {dashboardData.teacher.email}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: '10px',
                        flexShrink: 0
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClassFilter(null);
                          setSelectedClassId(null);
                          triggerTabNavigation('Classes');
                        }}
                        style={compactStatPillStyle}
                      >
                        <strong style={{ color: 'var(--hb-leaf)', fontSize: '0.98rem', fontVariantNumeric: 'tabular-nums' }}>
                          {dashboardData.teacher.stats.classes}
                        </strong>
                        <span style={{ fontSize: '0.7rem', color: 'var(--hb-muted)' }}>Classes</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => triggerTabNavigation('Assignments')}
                        style={compactStatPillStyle}
                      >
                        <strong style={{ color: 'var(--hb-accent)', fontSize: '0.98rem', fontVariantNumeric: 'tabular-nums' }}>
                          {dashboardData.teacher.stats.assignments}
                        </strong>
                        <span style={{ fontSize: '0.7rem', color: 'var(--hb-muted)' }}>
                          Assignments
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClassFilter(null);
                          setSelectedClassId(null);
                          triggerTabNavigation('Students');
                        }}
                        style={compactStatPillStyle}
                      >
                        <strong style={{ color: '#991B1B', fontSize: '0.98rem', fontVariantNumeric: 'tabular-nums' }}>
                          {dashboardData.teacher.stats.students}
                        </strong>
                        <span style={{ fontSize: '0.7rem', color: 'var(--hb-muted)' }}>Students</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* News Feed Card */}
                <div style={{ ...cardStyle, padding: '16px 20px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '10px'
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: '700' }}>News Feed</h3>
                    <button
                      type="button"
                      onClick={() => triggerTabNavigation('News Feed')}
                      style={cardActionLinkStyle}
                    >
                      View all
                    </button>
                  </div>

                  {homeNewsFeed.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--hb-muted)' }}>
                      No recent news feed items yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {homeNewsFeed.map((item, idx) => (
                        <div
                          key={item.id ?? idx}
                          style={{
                            paddingBottom: idx < homeNewsFeed.length - 1 ? '10px' : 0,
                            borderBottom:
                              idx < homeNewsFeed.length - 1 ? '1px solid var(--hb-border)' : 'none'
                          }}
                        >
                          <div style={{ fontWeight: '700', fontSize: '0.86rem' }}>
                            {item.title || item.headline || 'Update'}
                          </div>
                          {item.date && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--hb-muted)', marginTop: '2px' }}>
                              {item.date}
                            </div>
                          )}
                          {item.summary && (
                            <div style={{ fontSize: '0.8rem', marginTop: '4px', lineHeight: 1.4 }}>
                              {item.summary}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upcoming Events Card underneath News Feed */}
                <div style={{ ...cardStyle, padding: '16px 20px' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '10px'
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: '700' }}>
                      Upcoming Events
                    </h3>
                    <button
                      type="button"
                      onClick={() => triggerTabNavigation('Calendar')}
                      style={cardActionLinkStyle}
                    >
                      Calendar
                    </button>
                  </div>

                  {homeEvents.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--hb-muted)' }}>
                      No upcoming events scheduled.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {homeEvents.map((ev, idx) => (
                        <div
                          key={ev.id ?? idx}
                          style={{
                            paddingBottom: idx < homeEvents.length - 1 ? '8px' : 0,
                            borderBottom:
                              idx < homeEvents.length - 1 ? '1px solid var(--hb-border)' : 'none'
                          }}
                        >
                          <div style={{ fontWeight: '700', fontSize: '0.84rem' }}>
                            {ev.title || ev.name || 'Event'}
                          </div>
                          {ev.date && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--hb-muted)', marginTop: '1px' }}>
                              {ev.date}
                            </div>
                          )}
                          {ev.meta && (
                            <div style={{ fontSize: '0.78rem', marginTop: '1px' }}>{ev.meta}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Classes + Attendance + Behavior moved up */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
                {/* Classes summary card */}
                <div style={{ ...cardStyle, padding: '14px 18px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto 36px',
                      gap: '10px',
                      alignItems: 'center',
                      marginBottom: '8px'
                    }}
                  >
                    <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700' }}>Classes</h4>
                    <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--hb-muted)' }}>
                      Students
                    </span>
                    <span
                      title="Flags / Alerts"
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        color: 'var(--hb-muted)',
                        textAlign: 'right'
                      }}
                    >
                      Alerts
                    </span>
                  </div>

                  {homeClasses.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--hb-muted)' }}>
                      No classes listed yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      {homeClasses.map((cls) => (
                        <div
                          key={cls.rowKey}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr auto 36px',
                            gap: '10px',
                            alignItems: 'center',
                            fontSize: '0.82rem',
                            padding: '4px 8px',
                            margin: '0 -8px',
                            borderRadius: '8px'
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenSpecificClass(cls);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              textAlign: 'left',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              cursor: 'pointer',
                              fontWeight: '600',
                              fontSize: '0.82rem',
                              color: 'var(--hb-ink)'
                            }}
                          >
                            {cls.name}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenClassStudents(cls);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '2px 4px',
                              fontWeight: '700',
                              fontSize: '0.82rem',
                              fontVariantNumeric: 'tabular-nums',
                              textAlign: 'right',
                              cursor: 'pointer',
                              color: 'var(--hb-leaf)'
                            }}
                          >
                            {cls.studentsCount}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenClassStudents(cls);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '2px 4px',
                              fontSize: '0.76rem',
                              fontWeight: '700',
                              fontVariantNumeric: 'tabular-nums',
                              color: Number(cls.flagsCount) > 0 ? '#991B1B' : 'var(--hb-muted)',
                              textAlign: 'right',
                              cursor: 'pointer'
                            }}
                          >
                            {cls.flagsCount}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attendance T / Y / W summary card */}
                <SummaryLogCard
                  title="Attendance"
                  rows={homeAttendance}
                  onRowClick={() => triggerTabNavigation('AttendanceLog')}
                />

                {/* Behavior T / Y / W summary card */}
                <SummaryLogCard
                  title="Behavior"
                  rows={homeBehavior}
                  onRowClick={() => triggerTabNavigation('BehaviorLog')}
                />
              </div>
            </div>
          )}

          {activeTab === 'Students' && (
            <StudentsTab
              initialClassFilter={selectedClassFilter}
              initialClassId={selectedClassId}
              selectionKey={classSelectionKey}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              tabResetKey={tabResetKey}
            />
          )}

          {activeTab === 'Classes' && (
            <ClassesTab
              initialClassFilter={selectedClassFilter}
              initialClassId={selectedClassId}
              selectionKey={classSelectionKey}
              onNavigateToStudents={(classTarget) => {
                if (classTarget && typeof classTarget === 'object') {
                  handleOpenClassStudents(classTarget);
                } else {
                  setSelectedClassFilter(classTarget || null);
                  setSelectedClassId(null);
                  setClassSelectionKey((prev) => prev + 1);
                  triggerTabNavigation('Students');
                }
              }}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              tabResetKey={tabResetKey}
            />
          )}

          {activeTab === 'Assignments' && (
            <AssignmentsTab
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              tabResetKey={tabResetKey}
            />
          )}

          {activeTab === 'AttendanceLog' && (
            <AttendanceLogTab
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
            />
          )}

          {activeTab === 'BehaviorLog' && (
            <BehaviorLogTab
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
            />
          )}

          {isPortalAccountsTab && (
            <PortalAccountsTab
              key={`${activeTab}-${tabResetKey}`}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              onNavigateCommunicationsSubView={(subItem) => {
                if (subItem === 'Portal Accounts') {
                  triggerTabNavigation('Portal Account Management');
                } else {
                  triggerTabNavigation(subItem);
                }
              }}
            />
          )}

          {isProfileTab && (
            <PublicProfileTab
              key={`${activeTab}-${tabResetKey}`}
              teacher={dashboardData.teacher}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              onNavigateTab={(subItem) => {
                if (subItem === 'Portal Accounts') {
                  triggerTabNavigation('Portal Account Management');
                } else {
                  triggerTabNavigation(subItem);
                }
              }}
              onProfileSaved={(savedPayload) => {
                if (savedPayload) {
                  setDashboardData((prev) => ({
                    ...prev,
                    teacher: {
                      ...prev.teacher,
                      name: savedPayload.sharedName || prev.teacher.name,
                      email: savedPayload.email || prev.teacher.email,
                      initials: savedPayload.initials || prev.teacher.initials,
                      avatarBg: savedPayload.avatarBg || prev.teacher.avatarBg,
                      avatarImage:
                        savedPayload.avatarImage !== undefined
                          ? savedPayload.avatarImage
                          : prev.teacher.avatarImage,
                      coverImage: savedPayload.coverImage || prev.teacher.coverImage
                    }
                  }));
                }
                setDashboardRefreshKey((prev) => prev + 1);
              }}
            />
          )}

          {isEmailTab && (
            <EmailTab
              key={`${activeTab}-${tabResetKey}`}
              teacher={dashboardData.teacher}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
              onNavigateTab={(subItem) => {
                if (subItem === 'Portal Accounts') {
                  triggerTabNavigation('Portal Account Management');
                } else {
                  triggerTabNavigation(subItem);
                }
              }}
            />
          )}

          {isOptionsTab && (
            <TeacherOptionsWorkspace
              key={`${activeTab}-${tabResetKey}`}
              initialSection={activeTab}
              teacherUsername={currentUsername}
              tenantId={activeTenantId}
            />
          )}

          {activeTab !== 'Home' &&
            activeTab !== 'Students' &&
            activeTab !== 'Classes' &&
            activeTab !== 'Assignments' &&
            activeTab !== 'AttendanceLog' &&
            activeTab !== 'BehaviorLog' &&
            !isPortalAccountsTab &&
            !isProfileTab &&
            !isEmailTab &&
            !isOptionsTab && (
              <div style={{ padding: '28px' }}>
                <div style={{ ...cardStyle, padding: '24px' }}>
                  <h2 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', fontWeight: '700' }}>
                    {activeTab}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--hb-muted)' }}>
                    {activeTab} module view is initialized and ready.
                  </p>
                </div>
              </div>
            )}
        </main>
      </div>
    </div>
  );
}

const cardStyle = {
  backgroundColor: 'var(--hb-surface)',
  borderRadius: 'var(--hb-radius-card)',
  border: '1px solid var(--hb-border)',
  boxShadow: 'var(--hb-shadow)',
  overflow: 'hidden'
};

const compactStatPillStyle = {
  background: 'var(--hb-bg)',
  border: '1px solid var(--hb-border)',
  borderRadius: '10px',
  padding: '6px 11px',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '2px',
  minWidth: '62px'
};

const cardActionLinkStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  cursor: 'pointer',
  fontSize: '0.78rem',
  fontWeight: '600',
  color: 'var(--hb-accent)'
};

const logColHeaderStyle = {
  fontSize: '0.74rem',
  fontWeight: '700',
  color: 'var(--hb-muted)',
  textAlign: 'center'
};

const railGroupButtonStyle = {
  width: '100%',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '9px 12px',
  borderRadius: '10px',
  border: 'none',
  cursor: 'pointer',
  fontSize: '0.9rem',
  fontWeight: '500',
  backgroundColor: 'transparent',
  color: 'var(--hb-ink)'
};

const railSubmenuStyle = {
  marginTop: '4px',
  marginLeft: '8px',
  paddingLeft: '8px',
  borderLeft: '2px solid var(--hb-border)',
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  maxHeight: '240px',
  overflowY: 'auto'
};

const submenuItemStyle = {
  padding: '6px 10px',
  fontSize: '0.82rem',
  borderRadius: '8px',
  cursor: 'pointer'
};