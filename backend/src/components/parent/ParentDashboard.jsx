import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  HIBISCUS_COLORS,
  cardStyle,
  scoreToLetterGrade,
  formatTermScoreCell,
  normalizeList,
  getStudentLabel,
  parseDueDateMs
} from '../shared/HibiscusTheme';
import { resolveStudentFinancialHold } from '../shared/financialHold';
import {
  useGradebookOptions,
  calculateWeightedGradePercentage
} from '../teacher/options/gradebookOptionsStore';
import ParentPortalChrome from './ParentPortalChrome';
import StudentClassesTab from '../student/StudentClassesTab';
import StudentAssignmentsTab from '../student/StudentAssignmentsTab';
import StudentTeachersTab from '../student/StudentTeachersTab';
import StudentMoreTab from '../student/StudentMoreTab';

const API_BASE = 'http://localhost:8080/api';

const normalizePersonKey = (val = '') =>
  String(val ?? '')
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isPlaceholderTeacherName = (val = '') => {
  const clean = String(val || '').trim().toLowerCase();
  return !clean || clean === 'teacher' || clean === 'default';
};

const buildInitials = (label = '') => {
  if (isPlaceholderTeacherName(label)) return 'TC';
  const parts = String(label || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'TC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const unwrapSessionUser = (raw) => {
  if (!raw || typeof raw !== 'object') return {};
  if (raw.user && typeof raw.user === 'object') return { ...raw, ...raw.user };
  if (raw.data && typeof raw.data === 'object') return { ...raw, ...raw.data };
  if (raw.account && typeof raw.account === 'object') return { ...raw, ...raw.account };
  return raw;
};

const readStoredSession = () => {
  const keys = ['hibiscus_session_v1', 'hibiscus_user', 'user', 'currentUser'];
  for (const key of keys) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return unwrapSessionUser(parsed);
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  return {};
};

const extractGuardianDisplayName = (obj, username = '', fallbackName = '') => {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanFallback = String(fallbackName || '').trim();
  const isUsable = (val) => {
    const s = String(val || '').trim();
    if (!s) return false;
    if (cleanUser && s.toLowerCase() === cleanUser) return false;
    if (s.toLowerCase() === 'guardian') return false;
    return true;
  };

  if (!obj || typeof obj !== 'object') {
    return isUsable(cleanFallback) ? cleanFallback : 'Guardian';
  }

  const nested =
    obj.guardian || obj.parent || obj.profile || obj.user || obj.account || null;

  const first = String(
    obj.firstName || obj.first_name || nested?.firstName || nested?.first_name || ''
  ).trim();
  const last = String(
    obj.lastName || obj.last_name || nested?.lastName || nested?.last_name || ''
  ).trim();
  const joined = first && last ? `${first} ${last}` : last || first || '';
  if (isUsable(joined)) return joined;

  const candidates = [
    obj.guardianName,
    obj.guardian_name,
    obj.parentName,
    obj.parent_name,
    obj.displayName,
    obj.display_name,
    obj.fullName,
    obj.full_name,
    obj.name,
    nested?.guardianName,
    nested?.guardian_name,
    nested?.parentName,
    nested?.parent_name,
    nested?.fullName,
    nested?.full_name,
    nested?.name
  ];

  for (const c of candidates) {
    if (isUsable(c)) return String(c).trim();
  }

  return isUsable(cleanFallback) ? cleanFallback : 'Guardian';
};

const fetchTeacherFromDashboard = async (handle, tenantId = '') => {
  const cleanHandle = String(handle || '').trim().toLowerCase();
  const cleanTenant = String(tenantId || cleanHandle).trim();
  if (!cleanHandle || cleanHandle === 'default') return null;

  const params = new URLSearchParams();
  if (cleanTenant && cleanTenant.toLowerCase() !== 'default_school') {
    params.set('tenantId', cleanTenant);
  }
  params.set('teacherUsername', cleanHandle);

  try {
    const res = await fetch(`${API_BASE}/teacher/dashboard?${params.toString()}`, {
      headers:
        cleanTenant && cleanTenant.toLowerCase() !== 'default_school'
          ? { 'X-Tenant-Id': cleanTenant }
          : {}
    });
    if (!res.ok) return null;
    const data = await res.json();
    const t = data?.teacher;
    if (!t || typeof t !== 'object') return null;

    const first = String(t.firstName || t.first_name || '').trim();
    const last = String(t.lastName || t.last_name || '').trim();
    const rawName = String(
      (first && last ? `${first} ${last}` : t.name || t.fullName || t.full_name || '') || ''
    ).trim();
    const name = isPlaceholderTeacherName(rawName) ? '' : rawName;
    const rawEmail = String(t.email || t.teacherEmail || '').trim();
    const email = rawEmail.toLowerCase().endsWith('@hibiscus.edu') ? '' : rawEmail;
    return { name, email };
  } catch {
    return null;
  }
};

const extractTeacherInfoFromCourse = (course, fallbackName = '', fallbackEmail = '') => {
  let name = '';
  let email = '';

  if (course?.teacher && typeof course.teacher === 'object') {
    const tObj = course.teacher;
    name = String(
      (tObj.firstName && tObj.lastName
        ? `${tObj.firstName} ${tObj.lastName}`
        : tObj.name || tObj.fullName || tObj.full_name || tObj.displayName || '') || ''
    ).trim();
    email = String(tObj.email || tObj.teacherEmail || tObj.teacher_email || '').trim();
  }

  if (!name) {
    name = String(
      course?.teacherName ||
        course?.teacher_name ||
        course?.instructorName ||
        course?.instructor ||
        (typeof course?.teacher === 'string' ? course.teacher : '') ||
        ''
    ).trim();
  }

  if (!email) {
    email = String(
      course?.teacherEmail ||
        course?.teacher_email ||
        course?.instructorEmail ||
        ''
    ).trim();
  }

  const rawHandle = String(
    course?.teacherUsername ||
      course?.teacher_username ||
      course?.ownerUsername ||
      course?.owner_username ||
      course?.teacher?.username ||
      ''
  )
    .trim()
    .toLowerCase();
  const handle = rawHandle === 'default' ? '' : rawHandle;

  const cleanName = !isPlaceholderTeacherName(name)
    ? name
    : !isPlaceholderTeacherName(fallbackName)
    ? fallbackName
    : 'Teacher';

  return {
    name: cleanName,
    email: email || fallbackEmail || '',
    handle
  };
};

const extractStudentKeys = (st, fallbackName = '', fallbackId = null) =>
  Array.from(
    new Set(
      [
        st?.id,
        st?.studentId,
        st?.student_id,
        st?.userId,
        st?.user_id,
        st?.username,
        st?.email,
        fallbackId,
        getStudentLabel(st),
        fallbackName
      ]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map((v) => String(v).trim())
    )
  );

const isStudentRowHeld = (st) => {
  const raw = st?.financial_hold ?? st?.financialHold ?? st?.hasHold ?? st?.hold;
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw === 1;
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    return clean === '1' || clean === 'true' || clean === 'yes' || clean === 'hold';
  }
  return false;
};

const resolveCategoryName = (assignment, categoriesSection) => {
  const rawCat =
    assignment?.category?.name ??
    assignment?.categoryName ??
    assignment?.category_name ??
    assignment?.category ??
    '';
  const rawId = assignment?.category?.id ?? assignment?.categoryId ?? assignment?.category_id;
  const list = Array.isArray(categoriesSection?.categories)
    ? categoriesSection.categories
    : Array.isArray(categoriesSection)
    ? categoriesSection
    : [];

  if (rawId != null) {
    const byId = list.find((c) => c && String(c.id) === String(rawId));
    if (byId?.name) return byId.name;
  }

  const clean = String(rawCat || '').trim();
  if (!clean) return '';

  const byExactOrAbbr = list.find(
    (c) =>
      c &&
      (String(c.name || '').trim().toLowerCase() === clean.toLowerCase() ||
        String(c.abbr || '').trim().toLowerCase() === clean.toLowerCase())
  );
  return byExactOrAbbr?.name || clean;
};

const extractScoreItemForKeys = (assignment, keys = [], categoriesSection = null) => {
  if (!assignment || !Array.isArray(keys) || keys.length === 0) return null;

  const maxPts =
    Number(assignment?.maxScore) > 0
      ? Number(assignment.maxScore)
      : Number(assignment?.pointsPossible) > 0
      ? Number(assignment.pointsPossible)
      : Number(assignment?.totalPoints) > 0
      ? Number(assignment.totalPoints)
      : null;

  const category = resolveCategoryName(assignment, categoriesSection);

  const toItem = (rawVal, customMax = null) => {
    if (rawVal === undefined || rawVal === null) return null;
    const str = String(rawVal).trim();
    if (str === '' || str === '—' || str === '-') return null;
    const isPct = str.endsWith('%');
    const cleaned = isPct ? str.slice(0, -1).trim() : str;
    const num = Number(cleaned);
    if (Number.isNaN(num)) return null;
    const effectiveMax = customMax && customMax > 0 ? customMax : maxPts;

    if (isPct) {
      return {
        category,
        earned: effectiveMax ? (num / 100) * effectiveMax : num,
        possible: effectiveMax || 100,
        pct: num
      };
    }
    if (effectiveMax && effectiveMax > 0) {
      return {
        category,
        earned: num,
        possible: effectiveMax,
        pct: (num / effectiveMax) * 100
      };
    }
    return {
      category,
      earned: num,
      possible: 100,
      pct: num
    };
  };

  const normalizedKeySet = new Set(
    keys.map((k) => normalizePersonKey(k)).filter(Boolean)
  );
  const exactLowerKeys = keys
    .map((k) => String(k ?? '').trim().toLowerCase())
    .filter(Boolean);

  if (
    assignment.scores &&
    typeof assignment.scores === 'object' &&
    !Array.isArray(assignment.scores)
  ) {
    const exactLowerMap = {};
    const normMap = {};
    Object.entries(assignment.scores).forEach(([k, v]) => {
      const low = String(k ?? '').trim().toLowerCase();
      const norm = normalizePersonKey(k);
      if (low) exactLowerMap[low] = v;
      if (norm) normMap[norm] = v;
    });

    for (const k of exactLowerKeys) {
      if (Object.prototype.hasOwnProperty.call(exactLowerMap, k)) {
        const item = toItem(exactLowerMap[k]);
        if (item && !Number.isNaN(item.pct)) return item;
      }
    }

    for (const nk of normalizedKeySet) {
      if (Object.prototype.hasOwnProperty.call(normMap, nk)) {
        const item = toItem(normMap[nk]);
        if (item && !Number.isNaN(item.pct)) return item;
      }
    }
  }

  const scoreLists = [
    assignment.scores,
    assignment.grades,
    assignment.studentScores,
    assignment.studentGrades,
    assignment.entries
  ].filter(Array.isArray);

  for (const arr of scoreLists) {
    for (const entry of arr) {
      if (!entry || typeof entry !== 'object') continue;
      const entryExact = [
        entry.studentId,
        entry.student_id,
        entry.student?.id,
        entry.id,
        entry.username,
        entry.email
      ]
        .map((v) => String(v ?? '').trim().toLowerCase())
        .filter(Boolean);

      const entryNorm = [
        entry.studentId,
        entry.student_id,
        entry.student?.id,
        entry.id,
        entry.username,
        entry.email,
        entry.studentName,
        entry.name,
        `${entry.lastName || ''} ${entry.firstName || ''}`,
        `${entry.firstName || ''} ${entry.lastName || ''}`
      ]
        .map((v) => normalizePersonKey(v))
        .filter(Boolean);

      const matched =
        entryExact.some((ek) => exactLowerKeys.includes(ek)) ||
        entryNorm.some((en) => normalizedKeySet.has(en));

      if (matched) {
        const entryMax = Number(entry.maxScore) > 0 ? Number(entry.maxScore) : maxPts;
        const item = toItem(
          entry.rawScore ??
            entry.score ??
            entry.points ??
            entry.pointsEarned ??
            entry.earned ??
            entry.totalScore ??
            entry.grade,
          entryMax
        );
        if (item && !Number.isNaN(item.pct)) return item;
      }
    }
  }

  return null;
};

const buildStudentProfileRows = (st, fallbackName = '') => {
  const first = st?.firstName ?? st?.first_name ?? '';
  const last = st?.lastName ?? st?.last_name ?? '';
  const formattedName =
    (last && first ? `${last}, ${first}` : first || last) ||
    getStudentLabel(st) ||
    fallbackName ||
    '';

  const street1 = st?.streetAddress1 ?? st?.street_address1 ?? st?.address1 ?? '';
  const street2 = st?.streetAddress2 ?? st?.street_address2 ?? st?.address2 ?? '';
  const city = st?.city ?? '';
  const state = st?.state ?? '';
  const zip = st?.zipCode ?? st?.zip_code ?? st?.zip ?? '';
  const country = st?.country ?? '';

  const addressParts = [
    [street1, street2].filter(Boolean).join(', '),
    [city, state, zip].filter(Boolean).join(', '),
    country
  ].filter(Boolean);

  return [
    { label: 'Name', value: formattedName },
    { label: 'Nickname', value: st?.nickname ?? '' },
    { label: 'Gender', value: st?.gender ?? '' },
    { label: 'Birthdate', value: st?.birthdate ?? st?.birthDate ?? st?.dob ?? '' },
    {
      label: 'Grade Level',
      value: st?.gradeLevel ?? st?.grade_level ?? st?.grade ?? ''
    },
    { label: 'Email', value: st?.email ?? '' },
    {
      label: 'Phone',
      value: st?.phone ?? st?.mobilePhone ?? st?.mobile_phone ?? st?.homePhone ?? ''
    },
    { label: 'Address', value: st?.address ?? addressParts.join(' · ') }
  ];
};

function ParentStudentProfileView({ card, onBack }) {
  const rows = buildStudentProfileRows(card?.rawStudent, card?.name);

  return (
    <main style={{ padding: '14px 24px 32px', maxWidth: '1040px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px'
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: '0.98rem',
            fontWeight: '600',
            color: HIBISCUS_COLORS.charcoal
          }}
        >
          Student Profile
        </h2>
        <button
          type="button"
          onClick={onBack}
          style={{
            backgroundColor: HIBISCUS_COLORS.cardBg,
            border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
            borderRadius: '5px',
            padding: '5px 12px',
            fontSize: '0.8rem',
            fontWeight: '600',
            color: HIBISCUS_COLORS.charcoal,
            cursor: 'pointer'
          }}
        >
          Back to Home
        </button>
      </div>

      <div
        style={{
          backgroundColor: HIBISCUS_COLORS.cardBg,
          border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
          borderTop: `3px solid ${HIBISCUS_COLORS.leafGreen}`,
          borderRadius: '6px',
          overflow: 'hidden'
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '0.84rem'
          }}
        >
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.label}
                style={{
                  borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
                }}
              >
                <td
                  style={{
                    width: '170px',
                    padding: '10px 14px',
                    fontWeight: '700',
                    color: HIBISCUS_COLORS.charcoal,
                    backgroundColor: HIBISCUS_COLORS.surfaceWarm,
                    borderRight: `1px solid ${HIBISCUS_COLORS.borderWarm}`
                  }}
                >
                  {row.label}
                </td>
                <td
                  style={{
                    padding: '10px 14px',
                    color: HIBISCUS_COLORS.textBody
                  }}
                >
                  {row.value || ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export default function ParentDashboard({
  parentUserId = null,
  guardianId = null,
  parentName = '',
  parentEmail = '',
  parentUsername = '',
  linkedStudents = [],
  studentId = null,
  studentName = '',
  teacherName = '',
  teacherEmail = '',
  termLabel = 'Trimester 2',
  termRange = 'November 16, 2026  to  January 22, 2027',
  tenantId = '',
  teacherUsername = '',
  onLogout
}) {
  const ownerKey = String(teacherUsername || '').trim().toLowerCase();
  const effectiveTenant = String(tenantId || ownerKey || 'default_school').trim();

  const gradebookOptions = useGradebookOptions(effectiveTenant, ownerKey);
  const categoriesSection = gradebookOptions?.assignmentCategories || null;

  const [activeNav, setActiveNav] = useState('Home');
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [selectedStudentId, setSelectedStudentId] = useState(studentId);
  const [profileStudentId, setProfileStudentId] = useState(null);

  const [displayGuardianName, setDisplayGuardianName] = useState(
    extractGuardianDisplayName(null, parentUsername, parentName)
  );
  const [childCards, setChildCards] = useState([]);
  const [, setClassesList] = useState([]);
  const [allAssignments, setAllAssignments] = useState([]);
  const [newsItems, setNewsItems] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [resolvedTeacher, setResolvedTeacher] = useState({
    name: !isPlaceholderTeacherName(teacherName) ? teacherName : 'Teacher',
    email: teacherEmail || ''
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLiveData, setIsLiveData] = useState(false);

  const referenceDate = new Date();
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(referenceDate);

  const startOfTodayMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  const loadParentPortalData = useCallback(async () => {
    setIsLoading(true);
    const queryParams = new URLSearchParams();
    if (effectiveTenant) queryParams.set('tenantId', effectiveTenant);
    if (ownerKey) queryParams.set('teacherUsername', ownerKey);
    const query = queryParams.toString();

    const storedSession = readStoredSession();

    const resolvedParentUserId =
      parentUserId ??
      storedSession?.parentUserId ??
      storedSession?.parent_user_id ??
      storedSession?.id ??
      storedSession?.userId ??
      storedSession?.user_id ??
      guardianId ??
      storedSession?.guardianId ??
      storedSession?.guardian_id ??
      null;

    const resolvedUsername = String(
      parentUsername || storedSession?.username || storedSession?.userName || ''
    ).trim();

    const resolvedEmail = String(
      parentEmail || storedSession?.email || ''
    ).trim();

    let nextGuardianName = extractGuardianDisplayName(
      storedSession,
      resolvedUsername,
      parentName
    );
    setDisplayGuardianName(nextGuardianName);

    try {
      const [studentsRes, coursesRes, assignmentsRes, billboardRes, guardiansRes] =
        await Promise.all([
          fetch(`${API_BASE}/students${query ? `?${query}` : ''}`).catch(() => null),
          fetch(`${API_BASE}/courses${query ? `?${query}` : ''}`).catch(() => null),
          fetch(`${API_BASE}/assignments${query ? `?${query}` : ''}`).catch(() => null),
          fetch(`${API_BASE}/billboard`, {
            headers: effectiveTenant ? { 'X-Tenant-Id': effectiveTenant } : {}
          }).catch(() => null),
          fetch(`${API_BASE}/guardians`).catch(() => null)
        ]);

      const guardiansList =
        guardiansRes && guardiansRes.ok
          ? normalizeList(await guardiansRes.json(), 'guardians')
          : [];

      const matchedGuardian = guardiansList.find((g) => {
        const gIds = [
          g?.id,
          g?.guardianId,
          g?.guardian_id,
          g?.userId,
          g?.user_id,
          g?.parentUserId,
          g?.parent_user_id
        ]
          .filter((v) => v !== undefined && v !== null)
          .map((v) => String(v).trim());
        const gUser = String(g?.username || '').trim().toLowerCase();
        const gEmail = String(g?.email || '').trim().toLowerCase();
        return (
          (resolvedParentUserId != null &&
            gIds.includes(String(resolvedParentUserId).trim())) ||
          (resolvedUsername && gUser === resolvedUsername.toLowerCase()) ||
          (resolvedEmail && gEmail === resolvedEmail.toLowerCase())
        );
      });

      const guardianFromApi = extractGuardianDisplayName(
        matchedGuardian,
        resolvedUsername,
        ''
      );
      if (guardianFromApi && guardianFromApi !== 'Guardian') {
        nextGuardianName = guardianFromApi;
        setDisplayGuardianName(guardianFromApi);
      }

      let rawChildrenLinks = [];
      if (resolvedParentUserId != null && String(resolvedParentUserId).trim() !== '') {
        const encodedId = encodeURIComponent(String(resolvedParentUserId).trim());
        const candidateUrls = [
          `${API_BASE}/parents/my-children?parentUserId=${encodedId}${
            effectiveTenant ? `&tenantId=${encodeURIComponent(effectiveTenant)}` : ''
          }`,
          `${API_BASE}/parents/my-children?parentUserId=${encodedId}&tenantId=default_school`,
          `${API_BASE}/parents/my-children?parentUserId=${encodedId}`
        ];

        for (const url of candidateUrls) {
          const res = await fetch(url, {
            headers: effectiveTenant ? { 'X-Tenant-Id': effectiveTenant } : {}
          }).catch(() => null);
          if (res && res.ok) {
            const parsed = normalizeList(await res.json(), 'links');
            if (parsed.length > 0) {
              rawChildrenLinks = parsed;
              break;
            }
          }
        }
      }

      const linkGuardianName = rawChildrenLinks
        .map((row) => extractGuardianDisplayName(row, resolvedUsername, ''))
        .find((name) => name && name !== 'Guardian');

      if (linkGuardianName) {
        nextGuardianName = linkGuardianName;
        setDisplayGuardianName(linkGuardianName);
      }

      let rawStudents =
        studentsRes && studentsRes.ok
          ? normalizeList(await studentsRes.json(), 'students')
          : [];

      const expectedStudentIds = new Set(
        rawChildrenLinks
          .map((row) => row?.studentId ?? row?.student_id ?? row?.id)
          .filter((v) => v !== undefined && v !== null)
          .map((v) => String(v).trim())
      );

      if (expectedStudentIds.size > 0) {
        const presentIds = new Set(
          rawStudents.map((st) => String(st?.id ?? st?.studentId ?? '').trim())
        );
        const missingAny = Array.from(expectedStudentIds).some((id) => !presentIds.has(id));
        if (missingAny) {
          const allStudentsRes = await fetch(`${API_BASE}/students`).catch(() => null);
          if (allStudentsRes && allStudentsRes.ok) {
            const extraStudents = normalizeList(await allStudentsRes.json(), 'students');
            const byId = new Map();
            [...rawStudents, ...extraStudents].forEach((st) => {
              const key = String(st?.id ?? st?.studentId ?? '');
              if (key && !byId.has(key)) byId.set(key, st);
            });
            rawStudents = Array.from(byId.values());
          }
        }
      }

      let rawCourses =
        coursesRes && coursesRes.ok
          ? normalizeList(await coursesRes.json(), 'courses')
          : [];
      let rawAssignments =
        assignmentsRes && assignmentsRes.ok
          ? normalizeList(await assignmentsRes.json(), 'assignments')
          : [];
      const rawBillboard =
        billboardRes && billboardRes.ok
          ? normalizeList(await billboardRes.json(), 'announcements')
          : [];

      if (rawAssignments.length === 0 && query) {
        const allAssignmentsRes = await fetch(`${API_BASE}/assignments`).catch(() => null);
        if (allAssignmentsRes && allAssignmentsRes.ok) {
          rawAssignments = normalizeList(await allAssignmentsRes.json(), 'assignments');
        }
      }

      setAllAssignments(rawAssignments);
      setIsLiveData(
        [studentsRes, coursesRes, assignmentsRes, billboardRes, guardiansRes].some(
          (r) => r && r.ok
        )
      );

      const explicitLinks = [
        ...(Array.isArray(linkedStudents) ? linkedStudents : []),
        ...rawChildrenLinks.flatMap((row) =>
          Array.isArray(row?.students)
            ? row.students
            : row?.student
            ? [row.student]
            : row?.studentId != null || row?.student_id != null
            ? [row.studentId ?? row.student_id]
            : []
        ),
        ...(studentId != null || studentName ? [{ id: studentId, name: studentName }] : [])
      ];

      const linkedKeySet = new Set(
        explicitLinks
          .flatMap((item) =>
            typeof item === 'object' && item !== null
              ? [
                  item.id,
                  item.studentId,
                  item.student_id,
                  item.userId,
                  item.user_id,
                  item.username,
                  item.email,
                  item.name,
                  getStudentLabel(item)
                ]
              : [item]
          )
          .map((v) => normalizePersonKey(v))
          .filter(Boolean)
      );

      const guardianNameNorm = normalizePersonKey(nextGuardianName);
      const guardianEmailLower = String(
        matchedGuardian?.email || resolvedEmail || ''
      )
        .trim()
        .toLowerCase();

      const guardianStudents =
        linkedKeySet.size > 0
          ? rawStudents.filter((st) => {
              const candidates = [
                st?.id,
                st?.studentId,
                st?.student_id,
                st?.userId,
                st?.user_id,
                st?.username,
                st?.email,
                getStudentLabel(st),
                `${st?.firstName || ''} ${st?.lastName || ''}`,
                `${st?.first_name || ''} ${st?.last_name || ''}`
              ]
                .map((v) => normalizePersonKey(v))
                .filter(Boolean);
              return candidates.some((c) => linkedKeySet.has(c));
            })
          : rawStudents.filter((st) => {
              const g1Email = String(st?.g1Email || '').trim().toLowerCase();
              const g1NameNorm = normalizePersonKey(st?.g1Name || '');
              return (
                (guardianEmailLower && g1Email === guardianEmailLower) ||
                (guardianNameNorm &&
                  guardianNameNorm !== 'guardian' &&
                  g1NameNorm === guardianNameNorm)
              );
            });

      if (nextGuardianName === 'Guardian') {
        const linkedGuardianNameFromStudent = guardianStudents
          .map((st) =>
            String(
              st?.g1Name || st?.g1_name || st?.guardianName || st?.guardian_name || ''
            ).trim()
          )
          .find(
            (n) =>
              n &&
              n.toLowerCase() !== 'guardian' &&
              n.toLowerCase() !== resolvedUsername.toLowerCase()
          );

        if (linkedGuardianNameFromStudent) {
          nextGuardianName = linkedGuardianNameFromStudent;
          setDisplayGuardianName(linkedGuardianNameFromStudent);
        } else {
          const linkedIdsSet = new Set(
            guardianStudents
              .map((st) => st?.id ?? st?.studentId)
              .filter((v) => v != null)
              .map((v) => String(v).trim())
          );
          const guardianByStudent = guardiansList.find((g) => {
            const gSid = g?.studentId ?? g?.student_id;
            return gSid != null && linkedIdsSet.has(String(gSid).trim());
          });
          const nameFromGuardianRow = extractGuardianDisplayName(
            guardianByStudent,
            resolvedUsername,
            ''
          );
          if (nameFromGuardianRow && nameFromGuardianRow !== 'Guardian') {
            nextGuardianName = nameFromGuardianRow;
            setDisplayGuardianName(nameFromGuardianRow);
          }
        }
      }

      const anyCourseHasRoster = rawCourses.some(
        (c) =>
          (Array.isArray(c?.students) && c.students.length > 0) ||
          (Array.isArray(c?.enrolledStudents) && c.enrolledStudents.length > 0) ||
          (Array.isArray(c?.studentIds) && c.studentIds.length > 0)
      );
      if (!anyCourseHasRoster && guardianStudents.length > 0) {
        const allCoursesRes = await fetch(`${API_BASE}/courses`).catch(() => null);
        if (allCoursesRes && allCoursesRes.ok) {
          const allCourses = normalizeList(await allCoursesRes.json(), 'courses');
          if (allCourses.length > 0) {
            rawCourses = allCourses;
          }
        }
      }

      const cards = await Promise.all(
        guardianStudents.map(async (st, sIdx) => {
          const sid = st?.id ?? st?.studentId ?? st?.student_id ?? `child-${sIdx}`;
          const label = getStudentLabel(st) || 'Student';
          const keys = extractStudentKeys(st, label, sid);
          const keySetLower = new Set(keys.map((k) => k.toLowerCase()));
          const keySetNorm = new Set(
            keys.map((k) => normalizePersonKey(k)).filter(Boolean)
          );

          const resolvedHold = await resolveStudentFinancialHold({
            apiBase: API_BASE,
            tenantId: effectiveTenant,
            teacherUsername: ownerKey,
            studentId: sid,
            studentName: label,
            studentKeys: keys
          });

          const holdStatus =
            resolvedHold.hasHold || isStudentRowHeld(st)
              ? {
                  hasHold: true,
                  reason: resolvedHold.reason || 'Tuition balance due'
                }
              : { hasHold: false, reason: '' };

          const courseHasRosterData = rawCourses.some(
            (c) =>
              (Array.isArray(c?.students) && c.students.length > 0) ||
              (Array.isArray(c?.enrolledStudents) && c.enrolledStudents.length > 0) ||
              (Array.isArray(c?.studentIds) && c.studentIds.length > 0)
          );

          const enrolledCourses = courseHasRosterData
            ? rawCourses.filter((c) => {
                const rosterEntries = [
                  ...(Array.isArray(c?.students) ? c.students : []),
                  ...(Array.isArray(c?.enrolledStudents) ? c.enrolledStudents : []),
                  ...(Array.isArray(c?.studentIds)
                    ? c.studentIds.map((id) => ({ id, studentId: id }))
                    : [])
                ];

                return rosterEntries.some((member) => {
                  if (member == null) return false;
                  if (typeof member !== 'object') {
                    const str = String(member).trim();
                    return (
                      keySetLower.has(str.toLowerCase()) ||
                      keySetNorm.has(normalizePersonKey(str))
                    );
                  }

                  const mExact = [
                    member?.id,
                    member?.studentId,
                    member?.student_id,
                    member?.userId,
                    member?.user_id,
                    member?.username,
                    member?.email
                  ]
                    .filter(
                      (v) => v !== undefined && v !== null && String(v).trim() !== ''
                    )
                    .map((v) => String(v).trim().toLowerCase());

                  const mNorm = [
                    member?.id,
                    member?.studentId,
                    member?.student_id,
                    member?.userId,
                    member?.user_id,
                    member?.username,
                    member?.email,
                    member?.name,
                    getStudentLabel(member),
                    `${member?.firstName || ''} ${member?.lastName || ''}`,
                    `${member?.lastName || ''} ${member?.firstName || ''}`
                  ]
                    .map((v) => normalizePersonKey(v))
                    .filter(Boolean);

                  return (
                    mExact.some((k) => keySetLower.has(k)) ||
                    mNorm.some((nk) => keySetNorm.has(nk))
                  );
                });
              })
            : [];

          const courseSummaries = await Promise.all(
            enrolledCourses
              .filter((c) => !c?.archived)
              .map(async (course, cIdx) => {
                const cId = course?.id;
                const cTitle =
                  course?.title || course?.courseCode || `Class ${cIdx + 1}`;
                const cTitleLower = cTitle.trim().toLowerCase();
                const courseTeacher = extractTeacherInfoFromCourse(
                  course,
                  teacherName,
                  teacherEmail
                );

                let finalTeacherName = courseTeacher.name;
                let finalTeacherEmail = courseTeacher.email;
                const lookupHandle =
                  courseTeacher.handle ||
                  String(st?.teacherUsername || st?.tenantId || '').trim().toLowerCase() ||
                  (ownerKey !== 'default' ? ownerKey : '');
                const lookupTenant =
                  course?.tenantId ||
                  course?.tenant_id ||
                  st?.tenantId ||
                  effectiveTenant ||
                  lookupHandle;

                if (
                  (isPlaceholderTeacherName(finalTeacherName) || !finalTeacherEmail) &&
                  lookupHandle
                ) {
                  const dashTeacher = await fetchTeacherFromDashboard(
                    lookupHandle,
                    lookupTenant
                  );
                  if (dashTeacher?.name && isPlaceholderTeacherName(finalTeacherName)) {
                    finalTeacherName = dashTeacher.name;
                  }
                  if (!finalTeacherEmail && dashTeacher?.email) {
                    finalTeacherEmail = dashTeacher.email;
                  }
                }

                const courseAssignments = rawAssignments.filter((a) => {
                  const aCourseId =
                    a?.course?.id ?? a?.courseId ?? a?.course_id ?? a?.classId;
                  const aTitle = String(
                    a?.course?.title || a?.courseTitle || a?.className || ''
                  )
                    .trim()
                    .toLowerCase();
                  return (
                    (cId != null &&
                      aCourseId != null &&
                      String(cId) === String(aCourseId)) ||
                    (aTitle && aTitle === cTitleLower)
                  );
                });

                const items = [];
                if (!holdStatus.hasHold) {
                  courseAssignments.forEach((a) => {
                    if (a?.counts === false || String(a?.counts).toLowerCase() === 'no') {
                      return;
                    }
                    const scoreItem = extractScoreItemForKeys(a, keys, categoriesSection);
                    if (scoreItem && typeof scoreItem.pct === 'number' && !Number.isNaN(scoreItem.pct)) {
                      items.push(scoreItem);
                    }
                  });
                }

                const weightedPct = calculateWeightedGradePercentage(items, categoriesSection);
                const avgPct =
                  weightedPct !== null && weightedPct !== undefined && !Number.isNaN(weightedPct)
                    ? weightedPct
                    : items.length > 0
                    ? items.reduce((sum, n) => sum + n.pct, 0) / items.length
                    : null;
                const letter = avgPct !== null ? scoreToLetterGrade(avgPct) : '—';

                return {
                  id: cId ?? `${cTitle}-${cIdx}`,
                  studentId: sid,
                  studentName: label,
                  childId: sid,
                  childName: label,
                  childKeys: keys,
                  hasHold: holdStatus.hasHold,
                  name: cTitle,
                  teacherName: !isPlaceholderTeacherName(finalTeacherName)
                    ? finalTeacherName
                    : 'Teacher',
                  teacherEmail: finalTeacherEmail || '',
                  shortGrade: holdStatus.hasHold ? 'Hold' : letter,
                  grade: holdStatus.hasHold
                    ? 'Withheld'
                    : avgPct !== null
                    ? `${letter} (${avgPct.toFixed(2)}%)`
                    : letter,
                  t1: holdStatus.hasHold ? 'Hold' : formatTermScoreCell(avgPct),
                  t2: holdStatus.hasHold ? 'Hold' : '—',
                  t3: holdStatus.hasHold ? 'Hold' : '—'
                };
              })
          );

          return {
            id: sid,
            name: label,
            rawStudent: st,
            keys,
            holdStatus,
            classes: courseSummaries
          };
        })
      );

      setChildCards(cards);

      const firstEnrolledCourse = cards.flatMap((c) => c.classes)[0] || null;
      if (
        firstEnrolledCourse?.teacherName &&
        !isPlaceholderTeacherName(firstEnrolledCourse.teacherName)
      ) {
        setResolvedTeacher({
          name: firstEnrolledCourse.teacherName,
          email: firstEnrolledCourse.teacherEmail || teacherEmail || ''
        });
      } else {
        const fallbackHandle =
          ownerKey ||
          String(
            cards[0]?.rawStudent?.teacherUsername ||
              cards[0]?.rawStudent?.tenantId ||
              ''
          )
            .trim()
            .toLowerCase();
        const dashTeacher =
          fallbackHandle && fallbackHandle !== 'default'
            ? await fetchTeacherFromDashboard(fallbackHandle, effectiveTenant)
            : null;

        setResolvedTeacher({
          name:
            dashTeacher?.name ||
            (!isPlaceholderTeacherName(teacherName) ? teacherName : 'Teacher'),
          email: dashTeacher?.email || teacherEmail || ''
        });
      }

      const upcomingList = rawAssignments
        .filter((a) => {
          const dueMs = parseDueDateMs(a?.dueDate);
          return dueMs !== null && dueMs >= startOfTodayMs;
        })
        .sort(
          (a, b) =>
            (parseDueDateMs(a?.dueDate) ?? Number.MAX_SAFE_INTEGER) -
            (parseDueDateMs(b?.dueDate) ?? Number.MAX_SAFE_INTEGER)
        )
        .slice(0, 6)
        .map((a, idx) => ({
          id: a?.id ?? `ev-${idx}`,
          title: a?.title || `Assignment ${idx + 1}`,
          meta: `${a?.course?.title || a?.courseTitle || 'Class'} · Due ${a?.dueDate || ''}`
        }));

      setUpcomingEvents(upcomingList);

      setNewsItems(
        rawBillboard.slice(0, 8).map((b, idx) => ({
          id: b?.id ?? `news-${idx}`,
          title: b?.title || 'Announcement',
          date: b?.date || b?.createdAt || '',
          body: b?.body || b?.message || b?.content || ''
        }))
      );
    } catch {
      setIsLiveData(false);
    } finally {
      setIsLoading(false);
    }
  }, [
    effectiveTenant,
    ownerKey,
    parentUserId,
    guardianId,
    parentEmail,
    parentUsername,
    parentName,
    linkedStudents,
    studentId,
    studentName,
    teacherName,
    teacherEmail,
    startOfTodayMs,
    categoriesSection
  ]);

  useEffect(() => {
    loadParentPortalData();
    const onDataChanged = () => loadParentPortalData();
    window.addEventListener('hibiscus:data-changed', onDataChanged);
    return () => window.removeEventListener('hibiscus:data-changed', onDataChanged);
  }, [loadParentPortalData]);

  useEffect(() => {
    if (childCards.length === 0) {
      setClassesList([]);
      return;
    }
    const matched =
      selectedStudentId != null
        ? childCards.find((c) => String(c.id) === String(selectedStudentId))
        : null;
    const chosen = matched || childCards[0];
    if (matched == null && chosen?.id != null) {
      setSelectedStudentId(chosen.id);
    }
    setClassesList(chosen && !chosen.holdStatus?.hasHold ? chosen.classes || [] : []);
  }, [childCards, selectedStudentId]);

  const allChildrenClasses = useMemo(() => {
    return childCards.flatMap((card) =>
      (card.classes || []).map((cls, idx) => ({
        ...cls,
        rowKey: `${card.id}-${cls.id}-${idx}`,
        studentId: card.id,
        studentName: card.name,
        childId: card.id,
        childName: card.name,
        childKeys: card.keys,
        hasHold: Boolean(card.holdStatus?.hasHold),
        shortGrade: card.holdStatus?.hasHold ? 'Hold' : cls.shortGrade,
        grade: card.holdStatus?.hasHold ? 'Withheld' : cls.grade,
        t1: card.holdStatus?.hasHold ? 'Hold' : cls.t1,
        t2: card.holdStatus?.hasHold ? 'Hold' : cls.t2,
        t3: card.holdStatus?.hasHold ? 'Hold' : cls.t3
      }))
    );
  }, [childCards]);

  const allChildrenKeys = useMemo(() => {
    const set = new Set();
    childCards.forEach((card) => {
      if (!card.holdStatus?.hasHold) {
        (card.keys || []).forEach((k) => set.add(k));
      }
    });
    return Array.from(set);
  }, [childCards]);

  const allChildrenAssignments = useMemo(() => {
    if (childCards.length === 0) return allAssignments;

    const expanded = [];
    allAssignments.forEach((assignment, aIdx) => {
      const aCourseId = assignment?.course?.id ?? assignment?.courseId ?? assignment?.course_id;
      const aCourseTitle = String(
        assignment?.course?.title || assignment?.courseTitle || ''
      )
        .trim()
        .toLowerCase();

      const matchingChildren = childCards.filter((card) =>
        (card.classes || []).some(
          (cls) =>
            (cls.id != null &&
              aCourseId != null &&
              String(cls.id) === String(aCourseId)) ||
            (aCourseTitle && String(cls.name || '').trim().toLowerCase() === aCourseTitle)
        )
      );

      if (matchingChildren.length === 0) {
        expanded.push(assignment);
      } else {
        matchingChildren.forEach((card) => {
          const isHeld = Boolean(card.holdStatus?.hasHold);
          expanded.push({
            ...assignment,
            _childRowKey: `${assignment?.id ?? aIdx}-${card.id}`,
            studentId: card.id,
            studentName: card.name,
            childId: card.id,
            childName: card.name,
            childKeys: card.keys,
            hasHold: isHeld,
            score: isHeld ? null : assignment?.score,
            pointsEarned: isHeld ? null : assignment?.pointsEarned,
            grade: isHeld ? 'Hold' : assignment?.grade,
            letterGrade: isHeld ? 'Hold' : assignment?.letterGrade
          });
        });
      }
    });

    return expanded;
  }, [allAssignments, childCards]);

  const activeCard =
    childCards.find((c) => String(c.id) === String(selectedStudentId)) ||
    childCards[0] ||
    null;

  const profileCard =
    profileStudentId != null
      ? childCards.find((c) => String(c.id) === String(profileStudentId)) || null
      : null;

  const handleNavClick = (section) => {
    if (section === 'More') {
      setMoreOpen((prev) => !prev);
      return;
    }
    setActiveNav(section);
    setMoreOpen(false);
    setSelectedClassId(null);
    setProfileStudentId(null);
  };

  const handleStudentLinkClick = (card) => {
    if (!card) return;
    setSelectedStudentId(card.id);
    setClassesList(card.holdStatus?.hasHold ? [] : card.classes || []);
    setSelectedClassId(null);
    setMoreOpen(false);
    setProfileStudentId(card.id);
    setActiveNav('Home');
  };

  const handleSelectClass = (cls, card) => {
    if (!cls) return;
    const ownerCard =
      card ||
      childCards.find(
        (c) => String(c.id) === String(cls.childId ?? cls.studentId)
      ) ||
      activeCard;

    if (ownerCard?.id != null) {
      setSelectedStudentId(ownerCard.id);
      setClassesList(ownerCard.holdStatus?.hasHold ? [] : ownerCard.classes || []);
    }
    setProfileStudentId(null);
    setSelectedClassId(cls.id);
    setActiveNav('Classes');
    setMoreOpen(false);
  };

  const selectedClass =
    selectedClassId != null
      ? allChildrenClasses.find(
          (c) =>
            String(c.id) === String(selectedClassId) &&
            (activeCard?.id == null || String(c.childId) === String(activeCard.id))
        ) ||
        allChildrenClasses.find((c) => String(c.id) === String(selectedClassId)) ||
        null
      : null;

  const anyHoldActive = childCards.some((c) => c.holdStatus?.hasHold);

  const subheaderTitle = selectedClass
    ? `${selectedClass.name}  -  ${selectedClass.childName || activeCard?.name || 'Student'}`
    : profileCard
    ? 'Student Profile'
    : activeNav === 'Teachers'
    ? resolvedTeacher.name
    : activeNav === 'Home'
    ? displayGuardianName
    : activeNav;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: HIBISCUS_COLORS.surfaceWarm,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: HIBISCUS_COLORS.charcoal
      }}
    >
      <ParentPortalChrome
        activeNav={activeNav}
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
        onNavClick={handleNavClick}
        onLogout={onLogout}
        formattedDate={formattedDate}
        contextTitle={subheaderTitle}
        showBackButton={Boolean(selectedClass || profileCard || activeNav !== 'Home')}
        onBackClick={() => {
          if (selectedClass) {
            setSelectedClassId(null);
          } else if (profileCard) {
            setProfileStudentId(null);
          } else {
            setActiveNav('Home');
          }
        }}
        isLiveData={isLiveData}
        statusTooltip={
          isLiveData
            ? `Connected (${effectiveTenant}${ownerKey ? ` / ${ownerKey}` : ''})`
            : 'Backend API unreachable'
        }
      />

      {anyHoldActive && !selectedClass && !profileCard && activeNav === 'Home' && (
        <div
          style={{
            margin: '14px 24px 0',
            padding: '10px 16px',
            borderRadius: '6px',
            backgroundColor: '#FEF2F2',
            border: `1px solid ${HIBISCUS_COLORS.crimson}`,
            color: HIBISCUS_COLORS.crimson,
            fontSize: '0.84rem',
            fontWeight: '600'
          }}
        >
          Financial Hold Notice: Grades for students with an active tuition hold are withheld until tuition is cleared.
        </div>
      )}

      {profileCard ? (
        <ParentStudentProfileView
          card={profileCard}
          onBack={() => setProfileStudentId(null)}
        />
      ) : activeNav === 'Assignments' ? (
        <StudentAssignmentsTab
          classesList={allChildrenClasses}
          allAssignments={allChildrenAssignments}
          studentKeys={allChildrenKeys}
          childrenList={childCards}
          isLoading={isLoading}
          onSelectClass={(cls) => handleSelectClass(cls)}
        />
      ) : activeNav === 'Teachers' ? (
        <StudentTeachersTab
          classesList={allChildrenClasses}
          teacherName={resolvedTeacher.name}
          teacherEmail={resolvedTeacher.email}
          isLoading={isLoading}
          onBackHome={() => handleNavClick('Home')}
        />
      ) : activeNav === 'Classes' || selectedClass ? (
        <StudentClassesTab
          classesList={allChildrenClasses}
          allAssignments={allChildrenAssignments}
          childrenList={childCards}
          newsItems={newsItems}
          teacherName={resolvedTeacher.name}
          teacherEmail={resolvedTeacher.email}
          isLoading={isLoading}
          selectedClass={selectedClass}
          onSelectClass={(cls) => handleSelectClass(cls)}
        />
      ) : activeNav === 'Home' ? (
        <main
          style={{
            padding: '16px 24px 28px',
            display: 'grid',
            gridTemplateColumns: 'minmax(260px, 320px) 1fr 1fr',
            gap: '18px',
            alignItems: 'start'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {isLoading ? (
              <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '16px' }}>
                <p style={{ margin: 0, fontSize: '0.82rem', color: HIBISCUS_COLORS.textMuted }}>
                  Loading linked students...
                </p>
              </section>
            ) : childCards.length === 0 ? (
              <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '16px' }}>
                <h2 style={{ margin: '0 0 6px 0', fontSize: '0.96rem', fontWeight: '700' }}>
                  No Linked Students
                </h2>
                <p style={{ margin: 0, fontSize: '0.82rem', color: HIBISCUS_COLORS.textMuted }}>
                  No students are linked to this guardian account yet.
                </p>
              </section>
            ) : (
              childCards.map((card) => {
                const isSelected = String(card.id) === String(activeCard?.id);
                return (
                  <section
                    key={card.id}
                    style={{
                      ...cardStyle(HIBISCUS_COLORS.coral),
                      padding: '16px',
                      outline: isSelected ? `2px solid ${HIBISCUS_COLORS.coral}` : 'none'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleStudentLinkClick(card)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        margin: '0 0 10px 0',
                        fontSize: '0.96rem',
                        fontWeight: '700',
                        color: HIBISCUS_COLORS.charcoal,
                        cursor: 'pointer',
                        display: 'block',
                        textAlign: 'left'
                      }}
                    >
                      {card.name}
                    </button>

                    {card.holdStatus?.hasHold ? (
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.82rem',
                          color: HIBISCUS_COLORS.crimson,
                          fontWeight: '600'
                        }}
                      >
                        Grades withheld: {card.holdStatus.reason || 'Tuition balance due'}.
                      </p>
                    ) : card.classes.length === 0 ? (
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.82rem',
                          color: HIBISCUS_COLORS.textMuted
                        }}
                      >
                        No classes found.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px'
                        }}
                      >
                        {card.classes.map((cls) => (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => handleSelectClass(cls, card)}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              width: '100%',
                              background: 'none',
                              border: 'none',
                              padding: '3px 0',
                              cursor: 'pointer',
                              fontSize: '0.84rem',
                              color: HIBISCUS_COLORS.coral,
                              fontWeight: '500',
                              textAlign: 'left'
                            }}
                          >
                            <span>{cls.name}</span>
                            <strong style={{ color: HIBISCUS_COLORS.charcoal }}>
                              {cls.shortGrade}
                            </strong>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })
            )}

            <section
              style={{
                ...cardStyle(HIBISCUS_COLORS.leafGreen),
                overflow: 'hidden'
              }}
            >
              <div style={{ height: '64px', backgroundColor: '#DCFCE7' }} />
              <div style={{ padding: '14px 16px 18px' }}>
                <div
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    backgroundColor: HIBISCUS_COLORS.leafGreen,
                    border: `3px solid ${HIBISCUS_COLORS.cardBg}`,
                    color: '#FFFFFF',
                    fontWeight: '700',
                    fontSize: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '-48px',
                    marginBottom: '10px'
                  }}
                >
                  {buildInitials(resolvedTeacher.name)}
                </div>
                <div style={{ fontWeight: '700', fontSize: '0.94rem' }}>
                  {resolvedTeacher.name}
                </div>
                {resolvedTeacher.email && (
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: HIBISCUS_COLORS.textMuted,
                      marginTop: '2px'
                    }}
                  >
                    {resolvedTeacher.email}
                  </div>
                )}
              </div>
            </section>
          </div>

          <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '16px 18px' }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '0.96rem', fontWeight: '700' }}>
              News Feed
            </h2>
            {newsItems.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.82rem', color: HIBISCUS_COLORS.textMuted }}>
                This widget displays the most recent memos, bulletins, lesson log entries, and blog posts.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {newsItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      paddingBottom: '8px',
                      borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
                    }}
                  >
                    <div style={{ fontWeight: '600', fontSize: '0.85rem' }}>{item.title}</div>
                    {item.body && (
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: HIBISCUS_COLORS.textBody }}>
                        {item.body}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '16px 18px' }}>
            <h2 style={{ margin: '0 0 10px 0', fontSize: '0.96rem', fontWeight: '700' }}>
              Upcoming Events
            </h2>
            {upcomingEvents.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.82rem', color: HIBISCUS_COLORS.textMuted }}>
                No upcoming assignments due soon.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '6px',
                      backgroundColor: HIBISCUS_COLORS.surfaceWarm,
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`
                    }}
                  >
                    <div style={{ fontWeight: '600', fontSize: '0.83rem' }}>{ev.title}</div>
                    <div style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted }}>
                      {ev.meta}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      ) : (
        <StudentMoreTab
          activeSection={activeNav}
          studentId={activeCard?.id ?? studentId}
          studentName={activeCard?.name ?? studentName}
          studentRecord={activeCard?.rawStudent || null}
          studentKeys={allChildrenKeys}
          classesList={allChildrenClasses}
          allAssignments={allChildrenAssignments}
          newsItems={newsItems}
          upcomingEvents={upcomingEvents}
          tenantId={effectiveTenant}
          teacherUsername={ownerKey}
          termLabel={termLabel}
          termRange={termRange}
          onSelectMoreSection={handleNavClick}
          onBackHome={() => handleNavClick('Home')}
        />
      )}
    </div>
  );
}