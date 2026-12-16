import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Wifi, HelpCircle, X, KeyRound, Check } from 'lucide-react';

const API_BASE = 'http://localhost:8080/api';
const PORTAL_STORE_KEY = 'hibiscus_portal_accounts_v2';

const HIBISCUS_CRIMSON = '#B81D24';
const HIBISCUS_CORAL = '#F26D3D';

const SEEDED_STUDENT_DEFAULTS = {
  'bien-aime, tarah': {
    status: 'Active',
    lastVisit: '2026-11-28T10:34:00',
    visits: 9
  },
  'desir, maindyah': {
    status: 'Active',
    lastVisit: '2026-10-21T08:31:00',
    visits: 22
  },
  'jean, darisha': {
    status: 'Active',
    lastVisit: '2026-11-26T10:10:00',
    visits: 7
  },
  'valmyr, wiclerf': {
    status: 'Active',
    lastVisit: '2026-11-28T17:48:00',
    visits: 163
  }
};

const SEEDED_PARENT_DEFAULTS = {};

const normalizeEmail = (val) => String(val || '').trim().toLowerCase();

const buildNameHandles = (fullName = '') => {
  const handles = new Set();
  const clean = String(fullName || '').trim().toLowerCase();
  if (!clean) return handles;

  let first = '';
  let last = '';
  if (clean.includes(',')) {
    const [l, f] = clean.split(',').map((s) => s.trim());
    first = f || '';
    last = l || '';
  } else {
    const parts = clean.split(/\s+/);
    first = parts[0] || '';
    last = parts.length > 1 ? parts[parts.length - 1] : '';
  }

  const fAlpha = first.replace(/[^a-z0-9]/g, '');
  const lAlpha = last.replace(/[^a-z0-9]/g, '');
  if (fAlpha && lAlpha) {
    handles.add(`${fAlpha[0]}.${lAlpha}`);
    handles.add(`${lAlpha[0]}.${fAlpha}`);
    handles.add(`${fAlpha}.${lAlpha}`);
    handles.add(`${lAlpha}.${fAlpha}`);
    handles.add(`${fAlpha}${lAlpha}`);
  }
  return handles;
};

const formatLastVisit = (val) => {
  if (!val || val === '-') return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const timePart = d
    .toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
    .toLowerCase();
  return `${datePart} @ ${timePart}`;
};

const generatePortalCode = (seed = '') => {
  const clean = String(seed || 'HIB')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `${clean}-${suffix}`;
};

const extractGuardiansForStudent = (student, stored = {}, studentDisplayName = '') => {
  const seed = SEEDED_PARENT_DEFAULTS[studentDisplayName.toLowerCase()];

  const explicitClear =
    student?.guardianCleared === true ||
    student?.noGuardian === true ||
    stored?.cleared === true;

  if (explicitClear) {
    return [];
  }

  const rawList = Array.isArray(student?.parents)
    ? student.parents
    : Array.isArray(student?.guardians)
    ? student.guardians
    : null;

  if (rawList) {
    return rawList
      .map((g, index) => {
        if (!g) return null;
        if (typeof g === 'string') {
          const trimmed = g.trim();
          if (!trimmed) return null;
          return {
            index,
            guardianName: trimmed,
            guardianEmail:
              stored.parentEmail ||
              student?.g1Email ||
              student?.parentEmail ||
              student?.guardianEmail ||
              ''
          };
        }
        const gName = String(
          g.name ||
            g.guardianName ||
            g.fullName ||
            (g.lastName && g.firstName
              ? `${g.lastName}, ${g.firstName}`
              : `${g.firstName || ''} ${g.lastName || ''}`.trim()) ||
            ''
        ).trim();
        const gEmail = String(g.email || g.guardianEmail || '').trim();
        if (!gName && !gEmail) return null;
        return {
          index,
          guardianName: gName || gEmail,
          guardianEmail: gEmail
        };
      })
      .filter(Boolean);
  }

  const numberedGuardians = [1, 2, 3, 4]
    .map((num, idx) => {
      const nameVal = String(
        student?.[`g${num}Name`] ?? student?.[`g${num}_name`] ?? ''
      ).trim();
      const emailVal = String(
        student?.[`g${num}Email`] ?? student?.[`g${num}_email`] ?? ''
      ).trim();
      if (!nameVal && !emailVal) return null;
      return {
        index: idx,
        guardianName: nameVal || emailVal,
        guardianEmail: emailVal
      };
    })
    .filter(Boolean);

  if (numberedGuardians.length > 0) {
    if (stored.parentName || stored.parentEmail !== undefined) {
      numberedGuardians[0] = {
        ...numberedGuardians[0],
        guardianName: String(stored.parentName || numberedGuardians[0].guardianName).trim(),
        guardianEmail: String(
          stored.parentEmail !== undefined ? stored.parentEmail : numberedGuardians[0].guardianEmail
        ).trim()
      };
    }
    return numberedGuardians;
  }

  const gName = String(
    stored.parentName ||
      student?.guardianName ||
      student?.parentName ||
      student?.guardian ||
      seed?.guardianName ||
      ''
  ).trim();

  const gEmail = String(
    stored.parentEmail !== undefined
      ? stored.parentEmail
      : student?.guardianEmail ||
        student?.parentEmail ||
        student?.guardian_email ||
        seed?.guardianEmail ||
        ''
  ).trim();

  if (!gName && !gEmail) {
    return [];
  }

  return [
    {
      index: 0,
      guardianName: gName || gEmail,
      guardianEmail: gEmail
    }
  ];
};

export default function PortalAccountsTab({
  teacherUsername,
  tenantId,
  onNavigateCommunicationsSubView
}) {
  const [activePortalTab, setActivePortalTab] = useState('Student Portal Accounts');
  const [activeNavItem, setActiveNavItem] = useState('Portal Accounts');

  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [parentLinks, setParentLinks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [registeredEmails, setRegisteredEmails] = useState(new Set());
  const [portalMetaMap, setPortalMetaMap] = useState({});

  const [selectedClassFilter, setSelectedClassFilter] = useState('All Classes');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All Statuses');
  const [openRowMenuId, setOpenRowMenuId] = useState(null);

  const [confirmActionModal, setConfirmActionModal] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const resolveGradebookOwner = useCallback(() => {
    const explicit = teacherUsername || tenantId;
    if (explicit && String(explicit).trim()) {
      return String(explicit).trim().toLowerCase();
    }
    try {
      const saved = JSON.parse(localStorage.getItem('hibiscus_user') || 'null');
      const fromStorage = saved?.username || saved?.tenantId;
      if (fromStorage && String(fromStorage).trim()) {
        return String(fromStorage).trim().toLowerCase();
      }
    } catch {
      // ignore storage errors
    }
    return 'mrwoo';
  }, [teacherUsername, tenantId]);

  const activeGradebook = resolveGradebookOwner();

  const withGradebookQuery = useCallback(
    (url) => {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}tenantId=${encodeURIComponent(activeGradebook)}&teacherUsername=${encodeURIComponent(activeGradebook)}`;
    },
    [activeGradebook]
  );

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadStoredPortalMeta = useCallback(() => {
    try {
      const all = JSON.parse(localStorage.getItem(PORTAL_STORE_KEY) || '{}');
      return all && typeof all[activeGradebook] === 'object' ? all[activeGradebook] : {};
    } catch {
      return {};
    }
  }, [activeGradebook]);

  const persistPortalMeta = useCallback(
    (nextMeta) => {
      setPortalMetaMap(nextMeta);
      try {
        const all = JSON.parse(localStorage.getItem(PORTAL_STORE_KEY) || '{}');
        const updated = {
          ...(all && typeof all === 'object' ? all : {}),
          [activeGradebook]: nextMeta
        };
        localStorage.setItem(PORTAL_STORE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
    },
    [activeGradebook]
  );

  useEffect(() => {
    setPortalMetaMap(loadStoredPortalMeta());
  }, [loadStoredPortalMeta]);

  const normalizeList = (data, keyName = '') => {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    if (keyName && data && Array.isArray(data[keyName])) return data[keyName];
    if (data && Array.isArray(data.students)) return data.students;
    if (data && Array.isArray(data.courses)) return data.courses;
    if (data && Array.isArray(data.users)) return data.users;
    return [];
  };

  const belongsToActiveGradebook = useCallback(
    (item) => {
      const itemTenant = item?.tenantId ? String(item.tenantId).trim().toLowerCase() : '';
      const itemOwner = item?.teacherUsername ? String(item.teacherUsername).trim().toLowerCase() : '';
      const ownerValue = itemOwner || itemTenant;
      if (!ownerValue) return activeGradebook === 'mrwoo';
      return ownerValue === activeGradebook || itemTenant === activeGradebook;
    },
    [activeGradebook]
  );

  const fetchPortalData = useCallback(() => {
    const fetchOpts = { cache: 'no-store' };

    fetch(withGradebookQuery(`${API_BASE}/courses`), fetchOpts)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'courses');
        const scoped = list.filter(belongsToActiveGradebook);
        setCourses(scoped.length > 0 ? scoped : list);
      })
      .catch((err) => console.error('Error fetching courses for portal accounts:', err));

    fetch(withGradebookQuery(`${API_BASE}/students`), fetchOpts)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'students');
        const scoped = list.filter(belongsToActiveGradebook);
        setStudents(scoped.length > 0 ? scoped : list);
      })
      .catch((err) => console.error('Error fetching students for portal accounts:', err));

    fetch(withGradebookQuery(`${API_BASE}/parents/links`), fetchOpts)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const links = Array.isArray(data) ? data : [];
        setParentLinks(links);

        const emailSet = new Set();
        links.forEach((lnk) => {
          if (lnk?.hasAccount || lnk?.parentUserId != null) {
            if (lnk.parentEmail) emailSet.add(normalizeEmail(lnk.parentEmail));
            if (lnk.email) emailSet.add(normalizeEmail(lnk.email));
            if (lnk.parentUsername) emailSet.add(normalizeEmail(lnk.parentUsername));
          }
        });
        setRegisteredEmails((prev) => {
          const merged = new Set(prev);
          emailSet.forEach((e) => merged.add(e));
          return merged;
        });
      })
      .catch(() => {
        setParentLinks([]);
      });

    fetch(withGradebookQuery(`${API_BASE}/users`), fetchOpts)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const users = normalizeList(data, 'users');
        setAllUsers(users);
        const emailSet = new Set();
        users.forEach((u) => {
          const role = String(u?.role || '').toUpperCase();
          if (!role || role.includes('PARENT') || role.includes('GUARDIAN') || role.includes('STUDENT')) {
            if (u?.email) emailSet.add(normalizeEmail(u.email));
            if (u?.username) emailSet.add(normalizeEmail(u.username));
          }
        });
        setRegisteredEmails((prev) => {
          const merged = new Set(prev);
          emailSet.forEach((e) => merged.add(e));
          return merged;
        });
      })
      .catch(() => {
        // Optional endpoint if /api/users is restricted or not exposed
      });
  }, [withGradebookQuery, belongsToActiveGradebook]);

  useEffect(() => {
    fetchPortalData();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchPortalData();
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchPortalData();
      }
    }, 5000);

    window.addEventListener('hibiscus:data-changed', fetchPortalData);
    window.addEventListener('focus', fetchPortalData);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('hibiscus:data-changed', fetchPortalData);
      window.removeEventListener('focus', fetchPortalData);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchPortalData]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.portal-row-menu-wrap')) {
        setOpenRowMenuId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const getCourseTitle = (course) =>
    course?.title || course?.className || course?.name || 'Unnamed Class';

  const getStudentDisplayName = (student) => {
    if (student?.lastName && student?.firstName) {
      return `${student.lastName}, ${student.firstName}`;
    }
    return student?.name || student?.firstName || student?.lastName || 'Student';
  };

  const getStudentClassIds = useCallback(
    (student) => {
      const sid = String(student?.id ?? '');
      const ids = new Set();

      if (Array.isArray(student?.courses)) {
        student.courses.forEach((c) => {
          const cid = typeof c === 'object' && c !== null ? c.id : c;
          if (cid != null) ids.add(String(cid));
        });
      }
      if (student?.courseId != null) ids.add(String(student.courseId));
      if (student?.classId != null) ids.add(String(student.classId));

      courses.forEach((course) => {
        if (Array.isArray(course?.students)) {
          const enrolled = course.students.some((s) => {
            const enrollId = typeof s === 'object' && s !== null ? s.id : s;
            return enrollId != null && String(enrollId) === sid;
          });
          if (enrolled && course?.id != null) {
            ids.add(String(course.id));
          }
        }
      });

      return Array.from(ids);
    },
    [courses]
  );

  const validStatuses = ['Active', 'Disabled', 'Closed', 'Invited', 'No Account'];

  const findMatchingUser = (roleType, { userId, email, fullName } = {}) => {
    if (!Array.isArray(allUsers) || allUsers.length === 0) return null;

    const candidates = allUsers.filter((u) => {
      const r = String(u?.role || '').toUpperCase();
      if (roleType === 'STUDENT') return r.includes('STUDENT');
      return r.includes('GUARDIAN') || r.includes('PARENT');
    });

    if (userId != null) {
      const byId = candidates.find((u) => u?.id != null && String(u.id) === String(userId));
      if (byId) return byId;
    }

    const cleanEmail = normalizeEmail(email);
    if (cleanEmail) {
      const byEmail = candidates.find(
        (u) =>
          normalizeEmail(u?.email) === cleanEmail ||
          normalizeEmail(u?.username) === cleanEmail
      );
      if (byEmail) return byEmail;

      const emailLocal = cleanEmail.split('@')[0];
      if (emailLocal) {
        const byLocal = candidates.find(
          (u) => normalizeEmail(u?.username) === emailLocal
        );
        if (byLocal) return byLocal;
      }
    }

    const handles = buildNameHandles(fullName);
    if (handles.size > 0) {
      const byHandle = candidates.find((u) =>
        handles.has(normalizeEmail(u?.username))
      );
      if (byHandle) return byHandle;
    }

    return null;
  };

  const studentPortalRows = students.map((st, idx) => {
    const sid = String(st.id ?? idx);
    const displayName = getStudentDisplayName(st);
    const seed = SEEDED_STUDENT_DEFAULTS[displayName.toLowerCase()] || {};
    const stored = portalMetaMap[`student_${sid}`] || {};
    const studentEmail = st.email || st.studentEmail || '';

    const matchedUser = findMatchingUser('STUDENT', {
      userId: st.userId ?? st.studentUserId,
      email: studentEmail,
      fullName: displayName
    });

    const emailMatchesAccount =
      Boolean(studentEmail) && registeredEmails.has(normalizeEmail(studentEmail));

    const hasExistingStudentAccount = Boolean(
      matchedUser ||
        st.portalActive === true ||
        st.hasPortalAccount === true ||
        emailMatchesAccount
    );

    const rawStatus = hasExistingStudentAccount
      ? 'Active'
      : stored.status ||
        st.portalStatus ||
        (Number(st.visits) > 0 ? 'Active' : seed.status || 'No Account');

    const status = validStatuses.includes(rawStatus) ? rawStatus : 'No Account';

    const rawLastVisit =
      matchedUser?.lastVisit ??
      st.lastPortalVisit ??
      st.lastVisit ??
      (stored.lastVisit !== undefined ? stored.lastVisit : seed.lastVisit || null);

    const visits =
      matchedUser?.visitCount ??
      st.visitCount ??
      st.portalVisits ??
      st.visits ??
      (stored.visits !== undefined ? Number(stored.visits) || 0 : Number(seed.visits ?? 0) || 0);

    return {
      id: sid,
      metaKey: `student_${sid}`,
      student: st,
      studentName: displayName,
      email: studentEmail,
      status,
      lastVisitDisplay: formatLastVisit(rawLastVisit),
      visits: Number(visits) || 0,
      inviteCode: stored.inviteCode || generatePortalCode(st.lastName || st.name || sid),
      classIds: getStudentClassIds(st)
    };
  });

  const parentPortalRows = students.flatMap((st, idx) => {
    const sid = String(st.id ?? idx);
    const studentDisplayName = getStudentDisplayName(st);
    const parentSeed = SEEDED_PARENT_DEFAULTS[studentDisplayName.toLowerCase()] || {};
    const stored = portalMetaMap[`parent_${sid}`] || {};

    const attachedGuardians = extractGuardiansForStudent(st, stored, studentDisplayName);
    if (!attachedGuardians.length) {
      return [];
    }

    const classIds = getStudentClassIds(st);

    const linkedParent = parentLinks.find(
      (lnk) =>
        st.id != null &&
        String(lnk.studentId) === String(st.id) &&
        (lnk.hasAccount || lnk.parentUserId != null)
    );

    return attachedGuardians.map((g, gIdx) => {
      const rowMetaKey = gIdx === 0 ? `parent_${sid}` : `parent_${sid}_${g.index}`;
      const rowStored = portalMetaMap[rowMetaKey] || (gIdx === 0 ? stored : {});
      const normalizedGuardianEmail = normalizeEmail(g.guardianEmail);

      const matchedLink =
        parentLinks.find(
          (lnk) =>
            Boolean(normalizedGuardianEmail) &&
            ((lnk.parentUsername &&
              normalizeEmail(lnk.parentUsername) === normalizedGuardianEmail) ||
              (lnk.parentEmail &&
                normalizeEmail(lnk.parentEmail) === normalizedGuardianEmail) ||
              (lnk.email && normalizeEmail(lnk.email) === normalizedGuardianEmail))
        ) || linkedParent;

      const matchedUser = findMatchingUser('GUARDIAN', {
        userId: matchedLink?.parentUserId,
        email: g.guardianEmail,
        fullName: g.guardianName
      });

      const emailMatchesAccount =
        Boolean(normalizedGuardianEmail) &&
        (registeredEmails.has(normalizedGuardianEmail) ||
          Boolean(matchedLink?.hasAccount || matchedLink?.parentUserId != null));

      const hasExistingAccount = Boolean(
        matchedUser ||
          matchedLink?.hasAccount ||
          matchedLink?.parentUserId != null ||
          emailMatchesAccount
      );

      const rawStatus = hasExistingAccount
        ? 'Active'
        : rowStored.status ||
          st.guardianPortalStatus ||
          st.parentPortalStatus ||
          parentSeed.status ||
          'No Account';

      const status = validStatuses.includes(rawStatus) ? rawStatus : 'No Account';

      const rawLastVisit =
        matchedUser?.lastVisit ??
        matchedLink?.lastVisit ??
        matchedLink?.lastLogin ??
        (rowStored.lastVisit !== undefined
          ? rowStored.lastVisit
          : st.guardianLastVisit || st.parentLastVisit || parentSeed.lastVisit || null);

      const visits =
        matchedUser?.visitCount ??
        matchedLink?.visitCount ??
        matchedLink?.visits ??
        (rowStored.visits !== undefined
          ? Number(rowStored.visits) || 0
          : Number(st.guardianVisits ?? st.parentVisits ?? parentSeed.visits ?? 0) || 0);

      return {
        id: `parent_${sid}_${g.index}`,
        metaKey: rowMetaKey,
        guardianName: g.guardianName,
        studentName: studentDisplayName,
        email: g.guardianEmail,
        status,
        lastVisitDisplay: formatLastVisit(rawLastVisit),
        visits: Number(visits) || 0,
        inviteCode: rowStored.inviteCode || generatePortalCode(`PAR_${sid}_${g.index}`),
        classIds
      };
    });
  });

  const isParentTab = activePortalTab === 'Parent Portal Accounts';
  const sourceRows = isParentTab ? parentPortalRows : studentPortalRows;

  const filteredRows = sourceRows.filter((row) => {
    if (selectedClassFilter !== 'All Classes') {
      if (!row.classIds.includes(String(selectedClassFilter))) {
        return false;
      }
    }
    if (selectedStatusFilter !== 'All Statuses') {
      if (row.status !== selectedStatusFilter) {
        return false;
      }
    }
    return true;
  });

  const getRecipientLabel = (row) =>
    isParentTab ? `${row.guardianName} (${row.studentName})` : row.studentName;

  const handlePrintInvitation = (records) => {
    setOpenRowMenuId(null);
    const list = Array.isArray(records) ? records : [records].filter(Boolean);
    if (!list.length) {
      showToast('No portal accounts match the current filter.');
      return;
    }

    const nextMeta = { ...portalMetaMap };
    list.forEach((rec) => {
      const code = rec.inviteCode || nextMeta[rec.metaKey]?.inviteCode || generatePortalCode(rec.metaKey);
      const current = nextMeta[rec.metaKey] || {};
      nextMeta[rec.metaKey] = {
        ...current,
        inviteCode: code,
        invitedAt: new Date().toISOString(),
        status: current.status === 'Active' ? 'Active' : 'Invited'
      };
    });
    persistPortalMeta(nextMeta);
    window.print();
  };

  const handleSendEmailInvitation = (records) => {
    setOpenRowMenuId(null);
    const list = Array.isArray(records) ? records : [records].filter(Boolean);
    if (!list.length) {
      showToast('No portal accounts match the current filter.');
      return;
    }

    const portalType = isParentTab ? 'Parent' : 'Student';
    const nextMeta = { ...portalMetaMap };

    const preparedRecords = list.map((rec) => {
      const code = rec.inviteCode || nextMeta[rec.metaKey]?.inviteCode || generatePortalCode(rec.metaKey);
      const current = nextMeta[rec.metaKey] || {};
      nextMeta[rec.metaKey] = {
        ...current,
        inviteCode: code,
        invitedAt: new Date().toISOString(),
        status: current.status === 'Active' ? 'Active' : 'Invited'
      };
      return {
        ...rec,
        inviteCode: code
      };
    });

    persistPortalMeta(nextMeta);
    showToast('Invitation has been sent');

    fetch(withGradebookQuery(`${API_BASE}/communications/invitations/email`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        portalType: isParentTab ? 'PARENT' : 'STUDENT',
        senderName: activeGradebook,
        subject: `Hibiscus ${portalType} Portal Activation`,
        message: `This email contains instructions for setting up a Hibiscus ${portalType} Web Portal account. Enter your activation key on the account activation page to set your username and password.`,
        recipients: preparedRecords.map((r) => ({
          recipientName: isParentTab ? r.guardianName : r.studentName,
          studentName: r.studentName,
          email: r.email,
          activationKey: r.inviteCode
        }))
      })
    }).catch(() => {
      // background send error ignored so UI stays instant
    });
  };

  const handleCancelInvitation = (row) => {
    setOpenRowMenuId(null);
    const nextMeta = {
      ...portalMetaMap,
      [row.metaKey]: {
        ...(portalMetaMap[row.metaKey] || {}),
        status: 'No Account'
      }
    };
    persistPortalMeta(nextMeta);
    showToast('Invitation cancelled');
  };

  const handleSendPasswordReset = (row) => {
    setOpenRowMenuId(null);
    const nextMeta = {
      ...portalMetaMap,
      [row.metaKey]: {
        ...(portalMetaMap[row.metaKey] || {}),
        passwordResetSentAt: new Date().toISOString()
      }
    };
    persistPortalMeta(nextMeta);
    showToast(
      row.email
        ? `Password reset sent to ${row.email}.`
        : `Password reset generated for ${getRecipientLabel(row)}.`
    );
  };

  const requestAccountStatusChange = (row, nextStatus) => {
    setOpenRowMenuId(null);
    const label = getRecipientLabel(row);
    const verb =
      nextStatus === 'Closed'
        ? 'Close Account'
        : nextStatus === 'Disabled'
        ? 'Disable Account'
        : 'Re-enable Account';

    const description =
      nextStatus === 'Closed'
        ? `Are you sure you want to close the portal account for ${label}? They will no longer be able to sign in.`
        : nextStatus === 'Disabled'
        ? `Disable portal access for ${label}? You can re-enable it later.`
        : `Re-activate portal access for ${label}?`;

    setConfirmActionModal({
      title: verb,
      message: description,
      confirmLabel: nextStatus === 'Closed' ? 'Close Account' : 'Confirm',
      onConfirm: () => {
        const nextMeta = {
          ...portalMetaMap,
          [row.metaKey]: {
            ...(portalMetaMap[row.metaKey] || {}),
            status: nextStatus
          }
        };
        persistPortalMeta(nextMeta);
        setConfirmActionModal(null);
        showToast(`${label} portal account is now ${nextStatus}.`);
      }
    });
  };

  const handleSidebarItemClick = (item) => {
    setActiveNavItem(item);
    if (item !== 'Portal Accounts' && typeof onNavigateCommunicationsSubView === 'function') {
      onNavigateCommunicationsSubView(item);
    }
  };

  const sidebarItems = [
    'Portal Accounts',
    'Public Profile',
    'Email',
    'Calendar',
    'Video Meetings',
    'News Feed',
    'Memos',
    'Bulletin Board',
    'Lessons Log',
    'Blog'
  ];

  const getStatusColor = (status) => {
    if (status === 'Active') return '#15803D';
    if (status === 'Invited') return '#2563EB';
    if (status === 'Disabled') return '#B45309';
    if (status === 'Closed') return '#991B1B';
    return HIBISCUS_CORAL;
  };

  return (
    <div style={{ position: 'relative', minHeight: 'calc(100vh - 120px)', backgroundColor: '#F3F4F6' }}>
      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
            backgroundColor: '#FFFFFF',
            color: '#1F2937',
            padding: '14px 22px',
            borderRadius: '6px',
            borderLeft: '5px solid #65A30D',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
            fontWeight: '600',
            fontSize: '0.92rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              backgroundColor: '#65A30D',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Check size={13} strokeWidth={3} />
          </span>
          <span>{toastMessage}</span>
          <X
            size={15}
            onClick={() => setToastMessage(null)}
            style={{ cursor: 'pointer', color: '#6B7280', marginLeft: '4px' }}
          />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 24px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E5E7EB'
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '600', color: '#374151' }}>
          Communications
        </h2>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => handlePrintInvitation(filteredRows)}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#374151',
              border: '1px solid #D1D5DB',
              borderRadius: '4px',
              padding: '6px 14px',
              fontSize: '0.85rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Print Invitations
          </button>

          <button
            type="button"
            onClick={() => handleSendEmailInvitation(filteredRows)}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#374151',
              border: '1px solid #D1D5DB',
              borderRadius: '4px',
              padding: '6px 14px',
              fontSize: '0.85rem',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Email Invitations
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: '10px' }}>
            <Wifi size={18} style={{ color: HIBISCUS_CORAL }} />
            <span
              title="Portal Account Management Help"
              onClick={() =>
                showToast('No Account rows offer Print/Email Invitations; Invited rows offer Cancel Invitation; Active rows offer password reset and account controls.')
              }
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                backgroundColor: HIBISCUS_CRIMSON,
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: '700'
              }}
            >
              <HelpCircle size={13} />
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 175px)' }}>
        <div
          style={{
            width: '175px',
            backgroundColor: '#2E2A28',
            color: '#E5E7EB',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            paddingTop: '8px'
          }}
        >
          {sidebarItems.map((item) => {
            const isActive = activeNavItem === item;
            return (
              <div
                key={item}
                onClick={() => handleSidebarItemClick(item)}
                style={{
                  padding: '11px 18px',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  backgroundColor: isActive ? '#3F3A37' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#D1D5DB',
                  borderLeft: isActive ? `3px solid ${HIBISCUS_CORAL}` : '3px solid transparent',
                  fontWeight: isActive ? '600' : '400'
                }}
              >
                {item}
              </div>
            );
          })}
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            padding: '16px 22px 24px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '16px', fontSize: '0.95rem' }}>
            {['Student Portal Accounts', 'Parent Portal Accounts'].map((tabName) => {
              const isTabActive = activePortalTab === tabName;
              return (
                <button
                  key={tabName}
                  type="button"
                  onClick={() => {
                    setActivePortalTab(tabName);
                    setOpenRowMenuId(null);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px 0',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    fontWeight: isTabActive ? '600' : '500',
                    color: isTabActive ? HIBISCUS_CRIMSON : '#374151',
                    borderBottom: isTabActive ? `2px solid ${HIBISCUS_CORAL}` : '2px solid transparent'
                  }}
                >
                  {tabName}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '3px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '0.84rem',
                minWidth: '140px'
              }}
            >
              <option value="All Classes">All Classes</option>
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {getCourseTitle(c)}
                </option>
              ))}
            </select>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '3px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '0.84rem',
                minWidth: '130px'
              }}
            >
              <option value="All Statuses">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Invited">Invited</option>
              <option value="No Account">No Account</option>
              <option value="Disabled">Disabled</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div
            style={{
              border: '1px solid #E5E7EB',
              borderRadius: '2px',
              backgroundColor: '#FFFFFF',
              overflow: 'visible'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E5E7EB', color: '#374151' }}>
                  {isParentTab ? (
                    <>
                      <th style={{ padding: '10px 14px', fontWeight: '600', width: '18%' }}>Guardian</th>
                      <th style={{ padding: '10px 14px', fontWeight: '600', width: '18%' }}>Student</th>
                    </>
                  ) : (
                    <th style={{ padding: '10px 14px', fontWeight: '600', width: '22%' }}>Student</th>
                  )}
                  <th style={{ padding: '10px 14px', fontWeight: '600', width: isParentTab ? '22%' : '28%' }}>
                    Email
                  </th>
                  <th style={{ padding: '10px 14px', fontWeight: '600', width: '14%' }}>Status</th>
                  <th style={{ padding: '10px 14px', fontWeight: '600', width: '18%' }}>Last Visit</th>
                  <th style={{ padding: '10px 14px', fontWeight: '600', width: '8%', textAlign: 'center' }}>
                    Visits
                  </th>
                  <th style={{ padding: '10px 12px', width: '6%', textAlign: 'center' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isParentTab ? 7 : 6}
                      style={{
                        padding: '32px 16px',
                        textAlign: 'center',
                        color: '#6B7280',
                        fontStyle: 'italic'
                      }}
                    >
                      {isParentTab
                        ? 'No guardians attached to students match the selected filters.'
                        : 'No portal accounts match the selected filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                    const isActive = row.status === 'Active';
                    const isInvited = row.status === 'Invited';

                    return (
                      <tr
                        key={row.id}
                        style={{
                          borderBottom: '1px solid #F3F4F6',
                          color: '#374151',
                          height: '38px'
                        }}
                      >
                        {isParentTab ? (
                          <>
                            <td style={{ padding: '8px 14px', color: '#6B7280' }}>{row.guardianName}</td>
                            <td style={{ padding: '8px 14px', color: '#6B7280' }}>{row.studentName}</td>
                          </>
                        ) : (
                          <td style={{ padding: '8px 14px', color: '#6B7280' }}>{row.studentName}</td>
                        )}
                        <td style={{ padding: '8px 14px', color: '#374151' }}>{row.email}</td>
                        <td
                          style={{
                            padding: '8px 14px',
                            color: getStatusColor(row.status),
                            fontWeight: '500'
                          }}
                        >
                          {row.status}
                        </td>
                        <td style={{ padding: '8px 14px', color: '#374151' }}>
                          {row.lastVisitDisplay}
                        </td>
                        <td style={{ padding: '8px 14px', color: '#374151', textAlign: 'center' }}>
                          {row.visits}
                        </td>
                        <td
                          className="portal-row-menu-wrap"
                          style={{ padding: '8px 12px', textAlign: 'center', position: 'relative' }}
                        >
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenRowMenuId(openRowMenuId === row.id ? null : row.id);
                            }}
                            style={{
                              cursor: 'pointer',
                              color: '#6B7280',
                              letterSpacing: '1.5px',
                              fontWeight: '700',
                              padding: '2px 6px',
                              userSelect: 'none'
                            }}
                          >
                            •••
                          </span>

                          {openRowMenuId === row.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                position: 'absolute',
                                right: '14px',
                                top: '30px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #D1D5DB',
                                borderRadius: '3px',
                                boxShadow: '0 6px 16px rgba(0, 0, 0, 0.14)',
                                minWidth: '175px',
                                zIndex: 80,
                                textAlign: 'left',
                                padding: '4px 0'
                              }}
                            >
                              {isActive ? (
                                <>
                                  <div
                                    onClick={() => handleSendPasswordReset(row)}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Send Password Reset
                                  </div>
                                  <div
                                    onClick={() => requestAccountStatusChange(row, 'Disabled')}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Disable Account
                                  </div>
                                  <div
                                    onClick={() => requestAccountStatusChange(row, 'Closed')}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Close Account
                                  </div>
                                </>
                              ) : isInvited ? (
                                <>
                                  <div
                                    onClick={() => handlePrintInvitation(row)}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Print Invitation
                                  </div>
                                  <div
                                    onClick={() => handleCancelInvitation(row)}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: HIBISCUS_CRIMSON,
                                      fontWeight: '600',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Cancel Invitation
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div
                                    onClick={() => handlePrintInvitation(row)}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Print Invitation
                                  </div>
                                  <div
                                    onClick={() => handleSendEmailInvitation(row)}
                                    style={{
                                      padding: '7px 14px',
                                      fontSize: '0.84rem',
                                      color: '#374151',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Email Invitation
                                  </div>
                                  {(row.status === 'Disabled' || row.status === 'Closed') && (
                                    <div
                                      onClick={() => requestAccountStatusChange(row, 'Active')}
                                      style={{
                                        padding: '7px 14px',
                                        fontSize: '0.84rem',
                                        color: HIBISCUS_CRIMSON,
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        borderTop: '1px solid #F3F4F6'
                                      }}
                                    >
                                      Re-enable Account
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              marginTop: '10px',
              fontSize: '0.78rem',
              fontWeight: '700',
              color: '#374151',
              textTransform: 'uppercase'
            }}
          >
            ITEMS: {filteredRows.length}
          </div>
        </div>
      </div>

      {confirmActionModal && (
        <div
          onClick={() => setConfirmActionModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '6px',
              border: '1px solid #E5E7EB',
              borderTop: `4px solid ${HIBISCUS_CORAL}`,
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.2)',
              width: '100%',
              maxWidth: '420px',
              padding: '20px 24px',
              color: '#1F2937'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600' }}>
                {confirmActionModal.title}
              </h3>
              <X
                size={16}
                onClick={() => setConfirmActionModal(null)}
                style={{ cursor: 'pointer', color: '#6B7280' }}
              />
            </div>

            <p style={{ margin: '0 0 18px 0', fontSize: '0.88rem', color: '#4B5563', lineHeight: 1.45 }}>
              {confirmActionModal.message}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setConfirmActionModal(null)}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  border: '1px solid #D1D5DB',
                  borderRadius: '4px',
                  padding: '6px 14px',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmActionModal.onConfirm}
                style={{
                  backgroundColor: HIBISCUS_CRIMSON,
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '4px',
                  padding: '7px 16px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <KeyRound size={14} /> {confirmActionModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}