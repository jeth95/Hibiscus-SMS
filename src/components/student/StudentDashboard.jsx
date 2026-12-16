import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  HIBISCUS_COLORS,
  HibiscusBrandMark,
  scoreToLetterGrade,
  formatTermScoreCell,
  normalizeList,
  getStudentLabel,
  extractStudentScorePercent,
  parseDueDateMs
} from '../shared/HibiscusTheme';
import { resolveStudentFinancialHold } from '../shared/financialHold';
import {
  useGradebookOptions,
  calculateWeightedGradePercentage
} from '../teacher/options/gradebookOptionsStore';
import StudentHomeTab from './StudentHomeTab';
import StudentClassesTab from './StudentClassesTab';
import StudentAssignmentsTab from './StudentAssignmentsTab';
import StudentTeachersTab from './StudentTeachersTab';
import StudentMoreTab from './StudentMoreTab';

const API_BASE = 'http://localhost:8080/api';
const POLL_INTERVAL_MS = 5000;
const DEFAULT_COVER_BANNER = 'linear-gradient(125deg, #23533A 0%, #D9532F 60%, #E5A920 100%)';

const PRIMARY_NAV_ITEMS = ['Home', 'Classes', 'Assignments', 'Teachers'];
const MORE_NAV_ITEMS = [
  'Attendance',
  'Behavior',
  'Reports',
  'Calendar',
  'Video Meetings',
  'Memos',
  'Bulletins',
  'Lessons',
  'Blogs'
];

const normalizePersonKey = (val = '') =>
  String(val || '')
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeGradeValue = (val) => {
  if (val === undefined || val === null) return '';
  const match = String(val).trim().match(/\d+/);
  return match ? match[0] : String(val).trim().toLowerCase();
};

const extractCourseGrades = (course) => {
  if (!course || typeof course !== 'object') return [];
  const rawList = [
    ...(Array.isArray(course.grades) ? course.grades : []),
    ...(Array.isArray(course.gradeLevels) ? course.gradeLevels : []),
    ...(Array.isArray(course.allowedGrades) ? course.allowedGrades : []),
    course.grade,
    course.gradeLevel,
    course.grade_level,
    course.targetGrade
  ];
  return Array.from(
    new Set(rawList.map(normalizeGradeValue).filter(Boolean))
  );
};

const extractEntityFullName = (obj) => {
  if (!obj || typeof obj !== 'object') return '';
  if (typeof obj.sharedName === 'string' && obj.sharedName.trim()) {
    return obj.sharedName.trim();
  }

  const first = String(
    obj.firstName ?? obj.first_name ?? obj.givenName ?? ''
  ).trim();
  const last = String(
    obj.lastName ?? obj.last_name ?? obj.familyName ?? obj.surname ?? ''
  ).trim();
  if (first && last) return `${first} ${last}`;
  if (last) return last;
  if (first) return first;

  return String(
    obj.fullName ??
      obj.full_name ??
      obj.displayName ??
      obj.display_name ??
      obj.teacherName ??
      obj.teacher_name ??
      obj.name ??
      ''
  ).trim();
};

const extractTeacherEmailOnly = (obj) => {
  if (!obj || typeof obj !== 'object') return '';
  const raw = String(
    obj.teacherEmail ??
      obj.teacher_email ??
      obj.email ??
      obj.userEmail ??
      obj.user_email ??
      obj.contactEmail ??
      ''
  ).trim();
  if (!raw || raw.toLowerCase().endsWith('@hibiscus.edu')) return '';
  return raw;
};

const firstNonEmptyString = (...vals) => {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
};

const extractTeacherHandleFromStudent = (st) => {
  if (!st || typeof st !== 'object') return '';
  return firstNonEmptyString(
    st.teacherUsername,
    st.teacher_username,
    st.gradebookOwner,
    st.gradebook_owner,
    st.ownerUsername,
    st.owner_username,
    st.tenantId,
    st.tenant_id,
    st.teacher?.username,
    st.teacher?.teacherUsername
  ).toLowerCase();
};

const extractTeacherMediaAndProfile = (sourceObj = {}) => {
  if (!sourceObj || typeof sourceObj !== 'object') {
    return {
      initials: '',
      avatarUrl: '',
      coverUrl: '',
      coverColor: '',
      accentColor: '',
      bio: '',
      room: '',
      department: ''
    };
  }

  const profileNested =
    sourceObj.profile && typeof sourceObj.profile === 'object'
      ? sourceObj.profile
      : {};
  const cardNested =
    sourceObj.card && typeof sourceObj.card === 'object'
      ? sourceObj.card
      : {};

  const initials = firstNonEmptyString(
    sourceObj.initials,
    profileNested.initials,
    cardNested.initials
  );

  const avatarUrl = firstNonEmptyString(
    sourceObj.avatarImage,
    sourceObj.avatar_image,
    sourceObj.avatarUrl,
    sourceObj.avatar_url,
    sourceObj.avatar,
    sourceObj.profileImage,
    sourceObj.profile_image,
    sourceObj.profilePhoto,
    sourceObj.profile_photo,
    sourceObj.photoUrl,
    sourceObj.photo_url,
    sourceObj.photo,
    sourceObj.picture,
    sourceObj.imageUrl,
    sourceObj.image_url,
    profileNested.avatarImage,
    profileNested.avatarUrl,
    profileNested.avatar_url,
    profileNested.avatar,
    profileNested.profileImage,
    profileNested.profile_image,
    profileNested.photoUrl,
    profileNested.photo_url,
    profileNested.photo,
    cardNested.avatarImage,
    cardNested.avatarUrl,
    cardNested.avatar,
    cardNested.photo
  );

  const coverUrl = firstNonEmptyString(
    sourceObj.coverImage,
    sourceObj.cover_image,
    sourceObj.coverUrl,
    sourceObj.cover_url,
    sourceObj.coverPhoto,
    sourceObj.cover_photo,
    sourceObj.cover,
    sourceObj.bannerUrl,
    sourceObj.banner_url,
    sourceObj.bannerImage,
    sourceObj.banner_image,
    sourceObj.banner,
    sourceObj.headerImage,
    sourceObj.header_image,
    profileNested.coverImage,
    profileNested.coverUrl,
    profileNested.cover_url,
    profileNested.cover_image,
    profileNested.cover,
    profileNested.bannerUrl,
    profileNested.banner_url,
    profileNested.banner,
    cardNested.coverImage,
    cardNested.coverUrl,
    cardNested.cover,
    cardNested.bannerUrl,
    cardNested.banner
  );

  const coverColor = firstNonEmptyString(
    sourceObj.coverColor,
    sourceObj.cover_color,
    sourceObj.bannerColor,
    sourceObj.banner_color,
    profileNested.coverColor,
    profileNested.bannerColor,
    cardNested.coverColor,
    cardNested.bannerColor
  );

  const accentColor = firstNonEmptyString(
    sourceObj.avatarBg,
    sourceObj.avatar_bg,
    sourceObj.accentColor,
    sourceObj.accent_color,
    sourceObj.themeColor,
    profileNested.avatarBg,
    profileNested.accentColor,
    cardNested.avatarBg,
    cardNested.accentColor
  );

  const bio = firstNonEmptyString(
    sourceObj.bio,
    sourceObj.about,
    sourceObj.description,
    profileNested.bio,
    profileNested.about,
    cardNested.bio
  );

  const room = firstNonEmptyString(
    sourceObj.room,
    sourceObj.roomNumber,
    sourceObj.room_number,
    profileNested.room
  );

  const department = firstNonEmptyString(
    sourceObj.department,
    sourceObj.subject,
    profileNested.department
  );

  return {
    initials,
    avatarUrl,
    coverUrl,
    coverColor,
    accentColor,
    bio,
    room,
    department
  };
};

const readLocalTeacherProfileOverride = (handle = '', tenantId = '') => {
  const cleanHandle = String(handle || '').trim().toLowerCase();
  const cleanTenant = String(tenantId || '').trim().toLowerCase();
  const identifiers = Array.from(new Set([cleanHandle, cleanTenant].filter(Boolean)));

  let merged = {
    name: '',
    email: '',
    initials: '',
    avatarUrl: '',
    coverUrl: '',
    coverColor: '',
    accentColor: '',
    bio: '',
    room: '',
    department: ''
  };

  try {
    const ls = window.localStorage;
    if (!ls || identifiers.length === 0) return merged;

    // 1. Check exact hibiscus_public_profile_<tenant>_<handle> key(s) first
    const candidateProfileKeys = [];
    for (const t of identifiers) {
      for (const h of identifiers) {
        candidateProfileKeys.push(`hibiscus_public_profile_${t}_${h}`);
      }
    }

    for (const pk of Array.from(new Set(candidateProfileKeys))) {
      const rawProfile = ls.getItem(pk);
      if (!rawProfile) continue;
      try {
        const parsed = JSON.parse(rawProfile);
        if (parsed && typeof parsed === 'object') {
          const media = extractTeacherMediaAndProfile(parsed);
          merged = {
            name: firstNonEmptyString(merged.name, extractEntityFullName(parsed)),
            email: firstNonEmptyString(merged.email, extractTeacherEmailOnly(parsed)),
            initials: firstNonEmptyString(merged.initials, media.initials),
            avatarUrl: firstNonEmptyString(merged.avatarUrl, media.avatarUrl),
            coverUrl: firstNonEmptyString(merged.coverUrl, media.coverUrl),
            coverColor: firstNonEmptyString(merged.coverColor, media.coverColor),
            accentColor: firstNonEmptyString(merged.accentColor, media.accentColor),
            bio: firstNonEmptyString(merged.bio, media.bio),
            room: firstNonEmptyString(merged.room, media.room),
            department: firstNonEmptyString(merged.department, media.department)
          };
        }
      } catch {
        // Ignore malformed JSON
      }
    }

    // 2. Scan any remaining matching localStorage keys as fallback
    for (let i = 0; i < ls.length; i += 1) {
      const storageKey = ls.key(i);
      if (!storageKey) continue;
      const lowKey = storageKey.toLowerCase();
      if (!identifiers.some((id) => lowKey.includes(id))) continue;

      const raw = ls.getItem(storageKey);
      if (!raw) continue;

      if (raw.startsWith('data:image/') || raw.startsWith('http') || raw.startsWith('/')) {
        if (lowKey.includes('cover') || lowKey.includes('banner')) {
          merged.coverUrl = firstNonEmptyString(merged.coverUrl, raw);
        } else if (
          lowKey.includes('avatar') ||
          lowKey.includes('photo') ||
          lowKey.includes('profile')
        ) {
          merged.avatarUrl = firstNonEmptyString(merged.avatarUrl, raw);
        }
        continue;
      }

      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') continue;

        const candidateObjects = [
          parsed,
          parsed.teacher,
          parsed.profile,
          parsed.card,
          cleanHandle ? parsed[cleanHandle] : null,
          cleanTenant ? parsed[cleanTenant] : null
        ].filter((obj) => obj && typeof obj === 'object');

        for (const obj of candidateObjects) {
          const media = extractTeacherMediaAndProfile(obj);
          merged = {
            name: firstNonEmptyString(merged.name, extractEntityFullName(obj)),
            email: firstNonEmptyString(merged.email, extractTeacherEmailOnly(obj)),
            initials: firstNonEmptyString(merged.initials, media.initials),
            avatarUrl: firstNonEmptyString(merged.avatarUrl, media.avatarUrl),
            coverUrl: firstNonEmptyString(merged.coverUrl, media.coverUrl),
            coverColor: firstNonEmptyString(merged.coverColor, media.coverColor),
            accentColor: firstNonEmptyString(merged.accentColor, media.accentColor),
            bio: firstNonEmptyString(merged.bio, media.bio),
            room: firstNonEmptyString(merged.room, media.room),
            department: firstNonEmptyString(merged.department, media.department)
          };
        }
      } catch {
        // Ignore non-JSON values
      }
    }
  } catch {
    // Ignore storage errors
  }

  return merged;
};

const formatHandleFallbackName = (handle = '') => {
  const clean = String(handle || '').trim().toLowerCase();
  if (!clean) return '';
  if (clean === 'msaul' || clean === 'mr. saul' || clean === 'mr saul' || clean === 'm. saul') {
    return 'Mr. Saul';
  }
  if (clean === 'mrwoo' || clean === 'mr. woo' || clean === 'mr woo' || clean === 'm. woo') {
    return 'Mr. Woo';
  }
  if (/^mr\.?\s*[a-z]+$/i.test(clean)) {
    const rest = clean.replace(/^mr\.?\s*/i, '');
    return `Mr. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  if (/^ms\.?\s*[a-z]+$/i.test(clean)) {
    const rest = clean.replace(/^ms\.?\s*/i, '');
    return `Ms. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  if (/^mrs\.?\s*[a-z]+$/i.test(clean)) {
    const rest = clean.replace(/^mrs\.?\s*/i, '');
    return `Mrs. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  if (/^mr[a-z]+$/i.test(clean)) {
    const rest = clean.slice(2);
    return `Mr. ${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
  }
  return clean;
};

const resolveCanonicalTeacherName = (rawName, handle) => {
  const cleanHandle = String(handle || '').trim().toLowerCase();
  const cleanName = String(rawName || '').trim();
  if (!cleanName || cleanName.toLowerCase() === cleanHandle) {
    return formatHandleFallbackName(cleanHandle) || 'Assigned Teacher';
  }
  if (cleanName.toLowerCase() === 'm. saul' || cleanName.toLowerCase() === 'msaul') {
    return 'Mr. Saul';
  }
  return cleanName;
};

const fetchTeacherRecordByHandle = async (handle, tenantId = '') => {
  const cleanHandle = String(handle || '').trim().toLowerCase();
  const cleanTenant = String(tenantId || cleanHandle).trim();
  if (!cleanHandle && !cleanTenant) return null;

  const params = new URLSearchParams();
  if (cleanTenant) params.set('tenantId', cleanTenant);
  if (cleanHandle) params.set('teacherUsername', cleanHandle);

  try {
    const res = await fetch(`${API_BASE}/teacher/dashboard?${params.toString()}`, {
      cache: 'no-store',
      headers: cleanTenant ? { 'X-Tenant-Id': cleanTenant } : {}
    });
    if (!res.ok) return null;

    const data = await res.json();
    const t = data?.teacher && typeof data.teacher === 'object' ? data.teacher : {};
    const combinedSource = {
      ...data,
      ...t
    };
    const media = extractTeacherMediaAndProfile(combinedSource);

    return {
      name: resolveCanonicalTeacherName(
        firstNonEmptyString(t.sharedName, t.name, extractEntityFullName(t)),
        cleanHandle
      ),
      email: extractTeacherEmailOnly(combinedSource),
      ...media
    };
  } catch {
    return null;
  }
};

const matchStudentRecord = (st, targetIdStr, targetNameNorm) => {
  if (!st || typeof st !== 'object') return false;
  const candidateIds = [st?.id, st?.studentId, st?.student_id]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => String(v).trim());

  if (targetIdStr && candidateIds.includes(targetIdStr)) {
    return true;
  }

  if (!targetNameNorm) return false;

  const labelNorm = normalizePersonKey(getStudentLabel(st));
  const firstLastNorm = normalizePersonKey(
    `${st?.firstName || st?.first_name || ''} ${st?.lastName || st?.last_name || ''}`
  );
  const lastFirstNorm = normalizePersonKey(
    `${st?.lastName || st?.last_name || ''} ${st?.firstName || st?.first_name || ''}`
  );
  const usernameNorm = normalizePersonKey(st?.username || '');
  const email = String(st?.email || '').trim().toLowerCase();
  const emailPrefixNorm = normalizePersonKey(email.split('@')[0] || '');

  return (
    labelNorm === targetNameNorm ||
    firstLastNorm === targetNameNorm ||
    lastFirstNorm === targetNameNorm ||
    usernameNorm === targetNameNorm ||
    email === targetNameNorm ||
    emailPrefixNorm === targetNameNorm
  );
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

const extractRawScoreAndMax = (assignment, studentKeys = [], categoriesSection = null) => {
  if (!assignment || !Array.isArray(studentKeys) || studentKeys.length === 0) {
    return null;
  }

  const maxPts =
    Number(assignment.maxScore) > 0
      ? Number(assignment.maxScore)
      : Number(assignment.pointsPossible) > 0
      ? Number(assignment.pointsPossible)
      : 100;

  const category = resolveCategoryName(assignment, categoriesSection);

  if (
    assignment.scores &&
    typeof assignment.scores === 'object' &&
    !Array.isArray(assignment.scores)
  ) {
    const lowerMap = Object.entries(assignment.scores).reduce((acc, [k, v]) => {
      acc[String(k).trim().toLowerCase()] = v;
      return acc;
    }, {});

    for (const key of studentKeys) {
      const k = String(key ?? '').trim().toLowerCase();
      if (!k) continue;
      if (Object.prototype.hasOwnProperty.call(lowerMap, k)) {
        const raw = lowerMap[k];
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
          const num = Number(raw);
          if (!Number.isNaN(num)) {
            return {
              category,
              earned: num,
              possible: maxPts,
              pct: (num / maxPts) * 100
            };
          }
        }
      }
    }
  }

  const listCandidates = [
    assignment.scores,
    assignment.grades,
    assignment.studentScores
  ].find(Array.isArray);

  if (listCandidates) {
    const keySet = new Set(
      studentKeys.map((k) => String(k ?? '').trim().toLowerCase()).filter(Boolean)
    );
    for (const entry of listCandidates) {
      if (!entry || typeof entry !== 'object') continue;
      const entryKeys = [
        entry.studentId,
        entry.student_id,
        entry.id,
        entry.username,
        entry.email
      ]
        .map((v) => String(v ?? '').trim().toLowerCase())
        .filter(Boolean);

      if (entryKeys.some((ek) => keySet.has(ek))) {
        const raw = entry.score ?? entry.points ?? entry.earned ?? entry.grade;
        if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
          const num = Number(raw);
          if (!Number.isNaN(num)) {
            const itemMax = Number(entry.maxScore) > 0 ? Number(entry.maxScore) : maxPts;
            return {
              category,
              earned: num,
              possible: itemMax,
              pct: (num / itemMax) * 100
            };
          }
        }
      }
    }
  }

  for (const key of studentKeys) {
    const pct = extractStudentScorePercent(assignment, key);
    if (typeof pct === 'number' && !Number.isNaN(pct)) {
      return {
        category,
        earned: (pct / 100) * maxPts,
        possible: maxPts,
        pct
      };
    }
  }

  return null;
};

const computePeriodScore = (entries = [], categoriesSection = null) => {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  const weighted = calculateWeightedGradePercentage(entries, categoriesSection);
  if (weighted !== null && weighted !== undefined && !Number.isNaN(weighted)) {
    return weighted;
  }

  let totalEarned = 0;
  let totalMax = 0;
  let allHaveMax = true;

  for (const item of entries) {
    if (
      typeof item?.earned === 'number' &&
      !Number.isNaN(item.earned) &&
      typeof item?.possible === 'number' &&
      !Number.isNaN(item.possible) &&
      item.possible > 0
    ) {
      totalEarned += item.earned;
      totalMax += item.possible;
    } else {
      allHaveMax = false;
    }
  }

  if (allHaveMax && totalMax > 0) {
    return (totalEarned / totalMax) * 100;
  }

  const pcts = entries
    .map((item) => item?.pct)
    .filter((p) => typeof p === 'number' && !Number.isNaN(p));
  if (pcts.length === 0) return null;
  return pcts.reduce((sum, n) => sum + n, 0) / pcts.length;
};

export default function StudentDashboard({
  studentId = null,
  studentName = '',
  teacherName = '',
  teacherEmail = '',
  termLabel = 'Trimester 2',
  termRange = 'November 16, 2026  to  January 22, 2027',
  tenantId = '',
  teacherUsername = '',
  onNavigate,
  onLogout
}) {
  const propOwnerKey = String(
    teacherUsername ||
      (tenantId && String(tenantId).trim().toLowerCase() !== 'default_school'
        ? tenantId
        : '')
  )
    .trim()
    .toLowerCase();

  const propTenant =
    !tenantId || String(tenantId).trim().toLowerCase() === 'default_school'
      ? propOwnerKey
      : String(tenantId).trim();

  const sanitizedPropEmail = extractTeacherEmailOnly({ email: teacherEmail });

  const [activeNav, setActiveNav] = useState('Home');
  const [moreOpen, setMoreOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState(null);

  const [resolvedScope, setResolvedScope] = useState({
    ownerKey: propOwnerKey,
    tenantId: propTenant
  });

  const optionsOwner = resolvedScope.ownerKey || propOwnerKey || '';
  const optionsTenant = resolvedScope.tenantId || propTenant || optionsOwner;
  const gradebookOptions = useGradebookOptions(optionsTenant, optionsOwner);
  const categoriesSection = gradebookOptions?.assignmentCategories || null;

  const [activeStudentName, setActiveStudentName] = useState(studentName || '');
  const [resolvedStudentKeys, setResolvedStudentKeys] = useState([]);
  const [resolvedTeacher, setResolvedTeacher] = useState(() => {
    const localOverride = readLocalTeacherProfileOverride(propOwnerKey, propTenant);
    const resolvedName = resolveCanonicalTeacherName(
      firstNonEmptyString(localOverride.name, teacherName),
      propOwnerKey
    );
    const resolvedAvatar = localOverride.avatarUrl || '';
    const resolvedCover = localOverride.coverUrl || localOverride.coverColor || DEFAULT_COVER_BANNER;
    const resolvedAccent = localOverride.accentColor || HIBISCUS_COLORS.coral;
    return {
      sharedName: resolvedName,
      name: resolvedName,
      email: firstNonEmptyString(localOverride.email, sanitizedPropEmail),
      initials: localOverride.initials || '',
      avatarImage: resolvedAvatar,
      avatarUrl: resolvedAvatar,
      coverImage: resolvedCover,
      coverUrl: resolvedCover,
      coverColor: localOverride.coverColor,
      avatarBg: resolvedAccent,
      accentColor: resolvedAccent,
      bio: localOverride.bio,
      room: localOverride.room,
      department: localOverride.department
    };
  });
  const [classesList, setClassesList] = useState([]);
  const [allAssignments, setAllAssignments] = useState([]);
  const [newsItems, setNewsItems] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [financialHold, setFinancialHold] = useState({ hasHold: false, reason: '' });
  const [isLoading, setIsLoading] = useState(true);
  const hasLoadedOnceRef = useRef(false);
  const inFlightRef = useRef(false);

  const referenceDate = new Date();
  const startOfTodayMs = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  const loadStudentPortalData = useCallback(async ({ showSpinner = false } = {}) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (showSpinner || !hasLoadedOnceRef.current) {
      setIsLoading(true);
    }

    const targetNameNorm = normalizePersonKey(studentName);
    const targetIdStr = studentId != null ? String(studentId).trim() : '';

    try {
      let matchedStudent = null;

      const allStRes = await fetch(`${API_BASE}/students`, { cache: 'no-store' });
      if (allStRes.ok) {
        const allStudents = normalizeList(await allStRes.json(), 'students');
        matchedStudent = allStudents.find((st) =>
          matchStudentRecord(st, targetIdStr, targetNameNorm)
        );
      }

      const studentTeacherHandle = extractTeacherHandleFromStudent(matchedStudent);

      let activeOwner =
        studentTeacherHandle || propOwnerKey || resolvedScope.ownerKey || '';
      let activeTenant =
        studentTeacherHandle || propTenant || resolvedScope.tenantId || activeOwner;

      const query = new URLSearchParams();
      if (activeTenant) query.set('tenantId', activeTenant);
      if (activeOwner) query.set('teacherUsername', activeOwner);
      const queryStr = query.toString();

      const [coursesRes, assignmentsRes, billboardRes, dbTeacher] =
        await Promise.all([
          fetch(`${API_BASE}/courses${queryStr ? `?${queryStr}` : ''}`, { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []),
          fetch(`${API_BASE}/assignments${queryStr ? `?${queryStr}` : ''}`, { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []),
          fetch(`${API_BASE}/billboard`, {
            cache: 'no-store',
            headers: activeTenant ? { 'X-Tenant-Id': activeTenant } : {}
          })
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []),
          fetchTeacherRecordByHandle(activeOwner, activeTenant)
        ]);

      const rawCourses = normalizeList(coursesRes, 'courses');
      const assignmentsData = normalizeList(assignmentsRes, 'assignments');
      const billboardData = normalizeList(billboardRes, 'announcements');

      const scopedCourses = rawCourses.filter((c) => {
        const cTenant = String(c?.tenantId ?? c?.tenant_id ?? '').trim().toLowerCase();
        const cTeacher = String(
          c?.teacherUsername ?? c?.teacher_username ?? c?.teacher?.username ?? ''
        )
          .trim()
          .toLowerCase();

        if (activeOwner) {
          if (cTeacher && cTeacher !== activeOwner) return false;
          if (cTenant && cTenant !== activeOwner && cTenant !== activeTenant.toLowerCase()) {
            return false;
          }
        }
        return true;
      });

      const coursesData = scopedCourses.length > 0 ? scopedCourses : rawCourses;

      if (!activeOwner && coursesData.length > 0) {
        const inferredTeacher = String(
          coursesData[0]?.teacherUsername ??
            coursesData[0]?.teacher_username ??
            coursesData[0]?.teacher?.username ??
            coursesData[0]?.tenantId ??
            coursesData[0]?.tenant_id ??
            ''
        )
          .trim()
          .toLowerCase();
        if (inferredTeacher) {
          activeOwner = inferredTeacher;
          activeTenant = inferredTeacher;
        }
      }

      setResolvedScope({ ownerKey: activeOwner, tenantId: activeTenant });

      const scopedRawAssignments = assignmentsData.filter((a) => {
        const aTenant = String(a?.tenantId ?? a?.tenant_id ?? '').trim().toLowerCase();
        const aTeacher = String(
          a?.teacherUsername ?? a?.teacher_username ?? a?.teacher?.username ?? ''
        )
          .trim()
          .toLowerCase();

        if (activeOwner) {
          if (aTeacher && aTeacher !== activeOwner) return false;
          if (aTenant && aTenant !== activeOwner && aTenant !== activeTenant.toLowerCase()) {
            return false;
          }
        }
        return true;
      });

      const scopedAssignments =
        scopedRawAssignments.length > 0 ? scopedRawAssignments : assignmentsData;

      setAllAssignments(scopedAssignments);

      const localOverride = readLocalTeacherProfileOverride(activeOwner, activeTenant);

      let foundTeacherName = firstNonEmptyString(localOverride.name, dbTeacher?.name);
      let foundTeacherEmail = firstNonEmptyString(
        localOverride.email,
        dbTeacher?.email,
        sanitizedPropEmail
      );
      let foundInitials = firstNonEmptyString(localOverride.initials, dbTeacher?.initials);
      let foundAvatarUrl = firstNonEmptyString(localOverride.avatarUrl, dbTeacher?.avatarUrl);
      let foundCoverUrl = firstNonEmptyString(localOverride.coverUrl, dbTeacher?.coverUrl);
      let foundCoverColor = firstNonEmptyString(localOverride.coverColor, dbTeacher?.coverColor);
      let foundAccentColor = firstNonEmptyString(
        localOverride.accentColor,
        dbTeacher?.accentColor
      );
      let foundBio = firstNonEmptyString(localOverride.bio, dbTeacher?.bio);
      let foundRoom = firstNonEmptyString(localOverride.room, dbTeacher?.room);
      let foundDepartment = firstNonEmptyString(
        localOverride.department,
        dbTeacher?.department
      );

      for (const c of coursesData) {
        if (c?.teacher && typeof c.teacher === 'object') {
          const tObj = c.teacher;
          const tUsername = String(tObj.username || '').trim().toLowerCase();
          if (activeOwner && tUsername && tUsername !== activeOwner) continue;
          const full = extractEntityFullName(tObj);
          if (full && !foundTeacherName) {
            foundTeacherName = resolveCanonicalTeacherName(full, tUsername || activeOwner);
          }
          const cEmail = extractTeacherEmailOnly(tObj);
          if (cEmail && !foundTeacherEmail) {
            foundTeacherEmail = cEmail;
          }
          const cMedia = extractTeacherMediaAndProfile(tObj);
          if (!foundInitials && cMedia.initials) foundInitials = cMedia.initials;
          if (!foundAvatarUrl && cMedia.avatarUrl) foundAvatarUrl = cMedia.avatarUrl;
          if (!foundCoverUrl && cMedia.coverUrl) foundCoverUrl = cMedia.coverUrl;
          if (!foundCoverColor && cMedia.coverColor) foundCoverColor = cMedia.coverColor;
          if (!foundAccentColor && cMedia.accentColor) foundAccentColor = cMedia.accentColor;
          if (!foundBio && cMedia.bio) foundBio = cMedia.bio;
          if (!foundRoom && cMedia.room) foundRoom = cMedia.room;
          if (!foundDepartment && cMedia.department) foundDepartment = cMedia.department;
        }
      }

      if (!foundTeacherName) {
        foundTeacherName = resolveCanonicalTeacherName(teacherName, activeOwner);
      }

      const effectiveCover = foundCoverUrl || foundCoverColor || DEFAULT_COVER_BANNER;
      const effectiveAccent = foundAccentColor || HIBISCUS_COLORS.coral;

      const teacherProfilePayload = {
        sharedName: foundTeacherName,
        name: foundTeacherName,
        email: foundTeacherEmail,
        initials: foundInitials,
        avatarImage: foundAvatarUrl,
        avatarUrl: foundAvatarUrl,
        coverImage: effectiveCover,
        coverUrl: effectiveCover,
        coverColor: foundCoverColor,
        avatarBg: effectiveAccent,
        accentColor: effectiveAccent,
        bio: foundBio,
        room: foundRoom,
        department: foundDepartment
      };
      setResolvedTeacher(teacherProfilePayload);

      const studentKeys = Array.from(
        new Set(
          [
            matchedStudent?.id,
            matchedStudent?.studentId,
            matchedStudent?.student_id,
            matchedStudent?.username,
            matchedStudent?.email,
            studentId,
            studentName
          ]
            .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
            .map((v) => String(v).trim())
        )
      );

      setResolvedStudentKeys(studentKeys);

      const resolvedStudentId =
        matchedStudent?.id ?? matchedStudent?.studentId ?? studentId ?? null;
      const displayStudent =
        getStudentLabel(matchedStudent) || studentName || 'Student';
      setActiveStudentName(displayStudent);

      const holdStatus = await resolveStudentFinancialHold({
        apiBase: API_BASE,
        tenantId: activeTenant,
        teacherUsername: activeOwner,
        studentId: resolvedStudentId,
        studentName: displayStudent,
        studentKeys,
        student: matchedStudent
      });
      setFinancialHold(holdStatus);

      const studentKeySet = new Set(studentKeys.map((k) => k.toLowerCase()));
      const studentGradeNorm = normalizeGradeValue(
        matchedStudent?.grade ??
          matchedStudent?.gradeLevel ??
          matchedStudent?.grade_level
      );

      const hasAnyRosterData = coursesData.some(
        (c) =>
          (Array.isArray(c?.students) && c.students.length > 0) ||
          (Array.isArray(c?.studentIds) && c.studentIds.length > 0) ||
          (Array.isArray(c?.enrolledStudents) && c.enrolledStudents.length > 0)
      );

      const rosterMatchedCourses = coursesData.filter((c) => {
        const roster = [
          ...(Array.isArray(c?.students) ? c.students : []),
          ...(Array.isArray(c?.enrolledStudents) ? c.enrolledStudents : []),
          ...(Array.isArray(c?.studentIds)
            ? c.studentIds.map((id) => ({ id }))
            : [])
        ];

        const matchesRoster = roster.some((s) => {
          if (!s) return false;
          if (typeof s !== 'object') {
            return studentKeySet.has(String(s).trim().toLowerCase());
          }
          const sKeys = [s.id, s.studentId, s.student_id, s.username, s.email]
            .filter(
              (v) => v !== undefined && v !== null && String(v).trim() !== ''
            )
            .map((v) => String(v).trim().toLowerCase());
          return sKeys.some((k) => studentKeySet.has(k));
        });

        if (matchesRoster) return true;
        if (hasAnyRosterData) return false;

        const courseGrades = extractCourseGrades(c);
        if (studentGradeNorm && courseGrades.length > 0) {
          return courseGrades.includes(studentGradeNorm);
        }

        return false;
      });

      const enrolledCourses =
        rosterMatchedCourses.length > 0 ? rosterMatchedCourses : coursesData;

      const reportCardCourses = [];

      const builtClasses = enrolledCourses.map((course, idx) => {
        const cId = course?.id;
        const cTitle = course?.title || course?.courseCode || `Class ${idx + 1}`;
        const cTitleLower = cTitle.trim().toLowerCase();
        const cMedia =
          course?.teacher && typeof course.teacher === 'object'
            ? extractTeacherMediaAndProfile(course.teacher)
            : {};

        const cTeacherHandle = String(
          course?.teacher?.username || course?.teacherUsername || ''
        )
          .trim()
          .toLowerCase();
        const courseTeacher =
          activeOwner && cTeacherHandle && cTeacherHandle !== activeOwner
            ? foundTeacherName
            : course?.teacher && typeof course.teacher === 'object'
            ? resolveCanonicalTeacherName(
                firstNonEmptyString(localOverride.name, extractEntityFullName(course.teacher)),
                cTeacherHandle || activeOwner
              )
            : foundTeacherName;

        const courseAssignments = scopedAssignments.filter((a) => {
          const aCourseId = a?.course?.id ?? a?.courseId ?? a?.course_id;
          const aTitle = String(a?.course?.title || a?.courseTitle || '')
            .trim()
            .toLowerCase();
          return (
            (cId != null &&
              aCourseId != null &&
              String(cId) === String(aCourseId)) ||
            (aTitle && aTitle === cTitleLower)
          );
        });

        const allEntries = [];
        const t1Entries = [];
        const t2Entries = [];
        const t3Entries = [];

        if (!holdStatus.hasHold && studentKeys.length > 0) {
          courseAssignments.forEach((a) => {
            if (a?.counts === false) return;
            const extracted = extractRawScoreAndMax(a, studentKeys, categoriesSection);
            if (
              extracted &&
              typeof extracted.pct === 'number' &&
              !Number.isNaN(extracted.pct)
            ) {
              allEntries.push(extracted);
              const period = String(a?.gradingPeriod || a?.term || '')
                .trim()
                .toLowerCase();
              if (period.includes('1') || period.includes('t1'))
                t1Entries.push(extracted);
              else if (period.includes('2') || period.includes('t2'))
                t2Entries.push(extracted);
              else if (period.includes('3') || period.includes('t3'))
                t3Entries.push(extracted);
            }
          });
        }

        const rcMatch = reportCardCourses.find((rc) => {
          const rcId = rc?.courseId ?? rc?.course_id ?? rc?.id;
          const rcTitle = String(
            rc?.courseTitle || rc?.title || rc?.courseName || ''
          )
            .trim()
            .toLowerCase();
          return (
            (cId != null && rcId != null && String(cId) === String(rcId)) ||
            (rcTitle && rcTitle === cTitleLower)
          );
        });

        const computedAvg = computePeriodScore(allEntries, categoriesSection);
        const computedT1 = computePeriodScore(t1Entries, categoriesSection);
        const computedT2 = computePeriodScore(t2Entries, categoriesSection);
        const computedT3 = computePeriodScore(t3Entries, categoriesSection);

        const rcAvg = rcMatch?.average ?? rcMatch?.percentage ?? null;
        const rcT1 = rcMatch?.t1 ?? rcMatch?.trimester1 ?? null;
        const rcT2 = rcMatch?.t2 ?? rcMatch?.trimester2 ?? null;
        const rcT3 = rcMatch?.t3 ?? rcMatch?.trimester3 ?? null;

        const avgPct =
          computedAvg !== null
            ? computedAvg
            : rcAvg !== null && rcAvg !== undefined && !Number.isNaN(Number(rcAvg))
            ? Number(rcAvg)
            : null;

        const t1Avg =
          computedT1 !== null
            ? computedT1
            : rcT1 !== null && rcT1 !== undefined && !Number.isNaN(Number(rcT1))
            ? Number(rcT1)
            : null;

        const t2Avg =
          computedT2 !== null
            ? computedT2
            : rcT2 !== null && rcT2 !== undefined && !Number.isNaN(Number(rcT2))
            ? Number(rcT2)
            : null;

        const t3Avg =
          computedT3 !== null
            ? computedT3
            : rcT3 !== null && rcT3 !== undefined && !Number.isNaN(Number(rcT3))
            ? Number(rcT3)
            : null;

        const hasAvg =
          avgPct !== null && avgPct !== undefined && !Number.isNaN(Number(avgPct));
        const letter = hasAvg
          ? scoreToLetterGrade(Number(avgPct))
          : rcMatch?.grade || rcMatch?.letterGrade || '—';

        const clsAvatar = firstNonEmptyString(
          localOverride.avatarUrl,
          cMedia.avatarUrl,
          foundAvatarUrl
        );
        const clsCover = firstNonEmptyString(
          localOverride.coverUrl,
          cMedia.coverUrl,
          foundCoverUrl,
          foundCoverColor,
          DEFAULT_COVER_BANNER
        );
        const clsAvatarBg = firstNonEmptyString(
          localOverride.accentColor,
          cMedia.accentColor,
          foundAccentColor,
          HIBISCUS_COLORS.coral
        );

        return {
          id: cId ?? `${cTitle}-${idx}`,
          studentId: resolvedStudentId,
          name: cTitle,
          teacherName: courseTeacher,
          teacherEmail: foundTeacherEmail,
          teacherInitials: firstNonEmptyString(
            localOverride.initials,
            cMedia.initials,
            foundInitials
          ),
          teacherAvatarImage: clsAvatar,
          teacherAvatarUrl: clsAvatar,
          teacherCoverImage: clsCover,
          teacherCoverUrl: clsCover,
          teacherCoverColor: firstNonEmptyString(
            localOverride.coverColor,
            cMedia.coverColor,
            foundCoverColor
          ),
          teacherAvatarBg: clsAvatarBg,
          teacherAccentColor: clsAvatarBg,
          teacherBio: firstNonEmptyString(localOverride.bio, cMedia.bio, foundBio),
          shortGrade: holdStatus.hasHold ? 'Hold' : letter,
          grade: holdStatus.hasHold
            ? 'Withheld'
            : hasAvg
            ? `${letter} (${Number(avgPct).toFixed(2)}%)`
            : letter,
          t1: holdStatus.hasHold ? 'Hold' : formatTermScoreCell(t1Avg),
          t2: holdStatus.hasHold ? 'Hold' : formatTermScoreCell(t2Avg),
          t3: holdStatus.hasHold ? 'Hold' : formatTermScoreCell(t3Avg),
          archived: Boolean(course?.archived)
        };
      });

      setClassesList(builtClasses);

      const enrolledIds = new Set(builtClasses.map((c) => String(c.id).trim()));
      const enrolledTitles = new Set(
        builtClasses.map((c) => c.name.trim().toLowerCase())
      );
      const seenEventKeys = new Set();

      const upcomingList = scopedAssignments
        .filter((a) => {
          const aCourseId = a?.course?.id ?? a?.courseId ?? a?.course_id;
          const aTitle = String(a?.course?.title || a?.courseTitle || '')
            .trim()
            .toLowerCase();
          const inEnrolledClass =
            (aCourseId != null && enrolledIds.has(String(aCourseId).trim())) ||
            (aTitle && enrolledTitles.has(aTitle));
          if (!inEnrolledClass) return false;
          const dueMs = parseDueDateMs(a?.dueDate);
          return dueMs !== null && dueMs >= startOfTodayMs;
        })
        .sort(
          (a, b) =>
            (parseDueDateMs(a?.dueDate) ?? Number.MAX_SAFE_INTEGER) -
            (parseDueDateMs(b?.dueDate) ?? Number.MAX_SAFE_INTEGER)
        )
        .reduce((acc, a, idx) => {
          const clsName = a?.course?.title || a?.courseTitle || 'Class';
          const title = a?.title || `Assignment ${idx + 1}`;
          const dueDate = a?.dueDate || '';
          const key =
            a?.id != null
              ? `id-${a.id}`
              : `${clsName.toLowerCase()}|${title.toLowerCase()}|${dueDate}`;
          if (seenEventKeys.has(key)) return acc;
          seenEventKeys.add(key);
          acc.push({
            id: a?.id ?? `ev-${idx}`,
            title,
            meta: `${clsName} · Due ${dueDate}`
          });
          return acc;
        }, [])
        .slice(0, 6);

      setUpcomingEvents(upcomingList);

      setNewsItems(
        billboardData.slice(0, 8).map((b, idx) => ({
          id: b?.id ?? `news-${idx}`,
          title: b?.title || 'Announcement',
          date: b?.date || b?.createdAt || '',
          body: b?.body || b?.message || b?.content || ''
        }))
      );

      hasLoadedOnceRef.current = true;
    } catch {
      // Keep last known state on transient network errors
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }, [
    propOwnerKey,
    propTenant,
    resolvedScope.ownerKey,
    resolvedScope.tenantId,
    studentId,
    studentName,
    teacherName,
    sanitizedPropEmail,
    startOfTodayMs,
    categoriesSection
  ]);

  useEffect(() => {
    loadStudentPortalData({ showSpinner: true });

    const syncNow = () => loadStudentPortalData({ showSpinner: false });
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    const intervalId = window.setInterval(syncNow, POLL_INTERVAL_MS);
    window.addEventListener('hibiscus:data-changed', syncNow);
    window.addEventListener('hibiscus:teacher-profile-updated', syncNow);
    window.addEventListener('hibiscus:public-profile-updated', syncNow);
    window.addEventListener('storage', syncNow);
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('hibiscus:data-changed', syncNow);
      window.removeEventListener('hibiscus:teacher-profile-updated', syncNow);
      window.removeEventListener('hibiscus:public-profile-updated', syncNow);
      window.removeEventListener('storage', syncNow);
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [loadStudentPortalData]);

  const handleNavClick = (section) => {
    if (section === 'More') {
      setMoreOpen((prev) => !prev);
      return;
    }
    setActiveNav(section);
    setMoreOpen(false);
    setSelectedClassId(null);
    loadStudentPortalData({ showSpinner: false });
    if (typeof onNavigate === 'function') {
      onNavigate(section);
    }
  };

  const handleSelectClass = (cls) => {
    if (!cls) return;
    setSelectedClassId(cls.id);
    setActiveNav('Classes');
    setMoreOpen(false);
  };

  const selectedClass =
    selectedClassId != null
      ? classesList.find((c) => String(c.id) === String(selectedClassId)) || null
      : null;

  const isMoreSectionActive = MORE_NAV_ITEMS.includes(activeNav);
  const pageTitle = selectedClass
    ? selectedClass.name
    : activeNav === 'Classes'
    ? 'My Classes'
    : activeNav;

  return (
    <div
      data-hibiscus-app="true"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--hb-bg)',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: 'var(--hb-ink)',
        display: 'grid',
        gridTemplateColumns: '235px 1fr'
      }}
      onClick={() => setMoreOpen(false)}
    >
      <style>{`
        [data-hibiscus-app="true"] .hb-workspace-body > div > div:first-child :is(h1, h2) {
          display: none;
        }
        [data-hibiscus-app="true"] .hb-workspace-body table {
          background-color: #FFFFFF;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
          border: 1px solid var(--hb-border);
        }
      `}</style>

      {/* Left Navigation Rail */}
      <aside
        style={{
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid var(--hb-border)',
          padding: '22px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          height: '100vh',
          boxSizing: 'border-box'
        }}
      >
        <div>
          <div
            onClick={() => handleNavClick('Home')}
            style={{
              cursor: 'pointer',
              padding: '0 8px 16px',
              borderBottom: '1px solid var(--hb-border)'
            }}
          >
            <HibiscusBrandMark size={28} showTitle={true} title="Hibiscus" />
            <div
              style={{
                marginTop: '8px',
                fontSize: '0.76rem',
                fontWeight: '600',
                color: 'var(--hb-leaf)',
                backgroundColor: 'var(--hb-leaf-soft)',
                padding: '4px 10px',
                borderRadius: '8px'
              }}
            >
              Student Portal
            </div>
          </div>

          <nav style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {PRIMARY_NAV_ITEMS.map((tab) => {
              const active = activeNav === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNavClick(tab);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: active ? '700' : '500',
                    backgroundColor: active ? 'var(--hb-accent-soft)' : 'transparent',
                    color: active ? 'var(--hb-accent)' : 'var(--hb-ink)'
                  }}
                >
                  {tab}
                </button>
              );
            })}

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: isMoreSectionActive || moreOpen ? '700' : '500',
                  backgroundColor: isMoreSectionActive ? 'var(--hb-accent-soft)' : 'transparent',
                  color: isMoreSectionActive ? 'var(--hb-accent)' : 'var(--hb-ink)'
                }}
              >
                <span>More</span>
                <span>{moreOpen ? '▴' : '▾'}</span>
              </button>

              {moreOpen && (
                <div
                  style={{
                    marginTop: '4px',
                    marginLeft: '8px',
                    paddingLeft: '8px',
                    borderLeft: '2px solid var(--hb-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    maxHeight: '240px',
                    overflowY: 'auto'
                  }}
                >
                  {MORE_NAV_ITEMS.map((subItem) => {
                    const isSubSelected = activeNav === subItem;
                    return (
                      <div
                        key={subItem}
                        onClick={() => handleNavClick(subItem)}
                        style={{
                          padding: '6px 10px',
                          fontSize: '0.82rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontWeight: isSubSelected ? '700' : '400',
                          color: isSubSelected ? 'var(--hb-accent)' : 'var(--hb-ink)'
                        }}
                      >
                        {subItem}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>
        </div>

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
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '0.85rem',
                fontWeight: '700',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {activeStudentName || 'Student'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--hb-muted)' }}>
              {new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (typeof onLogout === 'function') onLogout();
              else handleNavClick('Logout');
            }}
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
            Logout
          </button>
        </div>
      </aside>

      {/* Right Column: White Page Title Header + Separated Workspace Body */}
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid var(--hb-border)',
            padding: '16px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {selectedClass && (
              <button
                type="button"
                onClick={() => setSelectedClassId(null)}
                style={{
                  background: 'var(--hb-accent-soft)',
                  border: '1px solid #F7C5B4',
                  borderRadius: '8px',
                  padding: '5px 11px',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  color: 'var(--hb-accent)'
                }}
              >
                ← Back
              </button>
            )}
            <h1
              style={{
                margin: 0,
                fontSize: '1.25rem',
                fontWeight: '700',
                letterSpacing: '-0.01em',
                color: 'var(--hb-ink)'
              }}
            >
              {pageTitle}
            </h1>
          </div>
        </header>

        {financialHold.hasHold && (
          <div
            style={{
              margin: '16px 28px 0',
              padding: '10px 16px',
              borderRadius: '10px',
              backgroundColor: '#FEF2F2',
              border: `1px solid ${HIBISCUS_COLORS.crimson}`,
              color: HIBISCUS_COLORS.crimson,
              fontSize: '0.84rem',
              fontWeight: '600'
            }}
          >
            Financial Hold: {financialHold.reason} Grades and scores are withheld until tuition is settled.
          </div>
        )}

        <div className="hb-workspace-body" style={{ flex: 1, padding: '8px 4px 24px' }}>
          {activeNav === 'Assignments' ? (
            <StudentAssignmentsTab
              classesList={classesList}
              allAssignments={financialHold.hasHold ? [] : allAssignments}
              studentKeys={financialHold.hasHold ? [] : resolvedStudentKeys}
              financialHold={financialHold}
              isLoading={isLoading}
              onSelectClass={handleSelectClass}
            />
          ) : activeNav === 'Teachers' ? (
            <StudentTeachersTab
              classesList={classesList}
              teacherName={resolvedTeacher.name}
              teacherEmail={resolvedTeacher.email}
              teacherProfile={resolvedTeacher}
              teacherAvatarUrl={resolvedTeacher.avatarUrl}
              teacherCoverUrl={resolvedTeacher.coverUrl}
              isLoading={isLoading}
              onBackHome={() => handleNavClick('Home')}
            />
          ) : activeNav === 'Classes' || selectedClass ? (
            <StudentClassesTab
              classesList={classesList}
              allAssignments={financialHold.hasHold ? [] : allAssignments}
              newsItems={newsItems}
              teacherName={resolvedTeacher.name}
              teacherEmail={resolvedTeacher.email}
              teacherProfile={resolvedTeacher}
              teacherAvatarUrl={resolvedTeacher.avatarUrl}
              teacherCoverUrl={resolvedTeacher.coverUrl}
              financialHold={financialHold}
              isLoading={isLoading}
              selectedClass={selectedClass}
              onSelectClass={handleSelectClass}
            />
          ) : activeNav === 'Home' ? (
            <StudentHomeTab
              teacherName={resolvedTeacher.name}
              teacherEmail={resolvedTeacher.email}
              teacherProfile={resolvedTeacher}
              teacherAvatarUrl={resolvedTeacher.avatarUrl}
              teacherCoverUrl={resolvedTeacher.coverUrl}
              termLabel={termLabel}
              termRange={termRange}
              classesList={classesList}
              financialHold={financialHold}
              newsItems={newsItems}
              upcomingEvents={upcomingEvents}
              isLoading={isLoading}
              onSelectClass={handleSelectClass}
              onNavigate={handleNavClick}
            />
          ) : (
            <StudentMoreTab
              activeSection={activeNav}
              studentId={studentId}
              studentName={activeStudentName}
              studentKeys={financialHold.hasHold ? [] : resolvedStudentKeys}
              classesList={classesList}
              allAssignments={financialHold.hasHold ? [] : allAssignments}
              financialHold={financialHold}
              newsItems={newsItems}
              upcomingEvents={upcomingEvents}
              tenantId={resolvedScope.tenantId}
              teacherUsername={resolvedScope.ownerKey}
              teacherProfile={resolvedTeacher}
              onSelectMoreSection={handleNavClick}
              onBackHome={() => handleNavClick('Home')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
