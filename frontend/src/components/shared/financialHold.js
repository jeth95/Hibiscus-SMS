const STORAGE_KEY = 'hibiscus_financial_holds_v1';

const normalizeKey = (val = '') =>
  String(val ?? '')
    .trim()
    .toLowerCase();

const isTruthyHoldValue = (val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const cleaned = val.trim().toLowerCase();
    return (
      cleaned === 'true' ||
      cleaned === '1' ||
      cleaned === 'yes' ||
      cleaned === 'hold' ||
      cleaned === 'active'
    );
  }
  return false;
};

const extractHoldFromStudent = (student) => {
  if (!student || typeof student !== 'object') return null;

  const candidateFlags = [
    student.financial_hold,
    student.financialHold,
    student.tuitionHold,
    student.tuition_hold,
    student.hasHold,
    student.has_hold,
    student.onHold,
    student.on_hold,
    student.blocked,
    student.gradeHold,
    student.grade_hold,
    student.holdStatus,
    student.hold_status
  ];

  if (candidateFlags.some(isTruthyHoldValue)) {
    return {
      hasHold: true,
      reason:
        student.holdReason ||
        student.hold_reason ||
        student.financialHoldReason ||
        student.financial_hold_reason ||
        student.tuitionHoldReason ||
        student.tuition_hold_reason ||
        'Tuition balance due'
    };
  }

  return null;
};

export function readLocalHoldsMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function setStudentFinancialHold({
  tenantId = 'mrwoo',
  teacherUsername = 'mrwoo',
  studentKeys = [],
  hasHold = false,
  reason = 'Tuition balance due'
}) {
  try {
    const map = readLocalHoldsMap();
    const scope = `${normalizeKey(tenantId)}::${normalizeKey(teacherUsername)}`;
    if (!map[scope]) map[scope] = {};

    (Array.isArray(studentKeys) ? studentKeys : [])
      .map(normalizeKey)
      .filter(Boolean)
      .forEach((k) => {
        if (hasHold) {
          map[scope][k] = { hasHold: true, reason };
        } else {
          delete map[scope][k];
        }
      });

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event('hibiscus:data-changed'));
  } catch {
    // ignore storage errors
  }
}

export async function resolveStudentFinancialHold({
  apiBase = 'http://localhost:8080/api',
  tenantId = 'mrwoo',
  teacherUsername = 'mrwoo',
  studentId = null,
  studentUserId = null,
  studentName = '',
  studentKeys = [],
  student = null,
  studentRecord = null,
  checkApi = false
}) {
  const effectiveStudent = student || studentRecord || null;
  const cleanTenant = String(tenantId || teacherUsername || 'mrwoo').trim();
  const cleanOwner = String(teacherUsername || 'mrwoo').trim().toLowerCase() || 'mrwoo';

  // 1. Check hold flag directly on matched student object (from DB / /api/students)
  const studentObjHold = extractHoldFromStudent(effectiveStudent);
  if (studentObjHold) {
    return studentObjHold;
  }

  const allKeys = Array.from(
    new Set(
      [
        ...(Array.isArray(studentKeys) ? studentKeys : []),
        studentId,
        studentUserId,
        studentName,
        effectiveStudent?.id,
        effectiveStudent?.studentId,
        effectiveStudent?.student_id,
        effectiveStudent?.userId,
        effectiveStudent?.user_id,
        effectiveStudent?.username,
        effectiveStudent?.email
      ]
        .map(normalizeKey)
        .filter(Boolean)
    )
  );

  // 2. Local override check: exact scope first, then any scope in hibiscus_financial_holds_v1
  const map = readLocalHoldsMap();
  const scope = `${normalizeKey(cleanTenant)}::${normalizeKey(cleanOwner)}`;
  const scopedHolds = map[scope] || {};

  for (const key of allKeys) {
    const entry = scopedHolds[key];
    if (entry && (entry.hasHold || isTruthyHoldValue(entry))) {
      return {
        hasHold: true,
        reason:
          typeof entry === 'object'
            ? entry.reason || 'Grades withheld due to tuition balance'
            : 'Grades withheld due to tuition balance'
      };
    }
  }

  for (const [scopeKey, bucket] of Object.entries(map)) {
    if (scopeKey === scope || !bucket || typeof bucket !== 'object') continue;
    for (const key of allKeys) {
      const entry = bucket[key];
      if (entry && (entry.hasHold || isTruthyHoldValue(entry))) {
        return {
          hasHold: true,
          reason:
            typeof entry === 'object'
              ? entry.reason || 'Grades withheld due to tuition balance'
              : 'Grades withheld due to tuition balance'
        };
      }
    }
  }

  // 3. Optional backend endpoint check (only when checkApi is explicitly true)
  if (checkApi && allKeys.length > 0) {
    const primaryKey = encodeURIComponent(allKeys[0]);
    const qs = `tenantId=${encodeURIComponent(cleanTenant)}&teacherUsername=${encodeURIComponent(cleanOwner)}`;
    try {
      const res = await fetch(`${apiBase}/financial-hold/${primaryKey}?${qs}`, {
        headers: { 'X-Tenant-Id': cleanTenant }
      });
      if (res.ok) {
        const data = await res.json();
        const active = isTruthyHoldValue(
          data?.hasHold ?? data?.hold ?? data?.tuitionHold ?? data?.blocked
        );
        if (active) {
          return {
            hasHold: true,
            reason: data?.reason || data?.message || 'Grades withheld due to tuition balance'
          };
        }
      }
    } catch {
      // ignore network errors
    }
  }

  return { hasHold: false, reason: '' };
}