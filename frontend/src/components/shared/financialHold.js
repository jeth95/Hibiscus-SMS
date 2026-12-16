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
    return cleaned === 'true' || cleaned === '1' || cleaned === 'yes' || cleaned === 'hold';
  }
  return false;
};

const extractHoldFromStudent = (student) => {
  if (!student || typeof student !== 'object') return null;

  const rawFlag =
    student.financial_hold ??
    student.financialHold ??
    student.tuitionHold ??
    student.tuition_hold ??
    student.hasHold ??
    student.onHold ??
    student.blocked;

  if (isTruthyHoldValue(rawFlag)) {
    return {
      hasHold: true,
      reason:
        student.holdReason ||
        student.financialHoldReason ||
        student.tuitionHoldReason ||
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
  studentName = '',
  studentKeys = [],
  student = null,
  checkApi = false
}) {
  const cleanTenant = String(tenantId || teacherUsername || 'mrwoo').trim();
  const cleanOwner = String(teacherUsername || 'mrwoo').trim().toLowerCase() || 'mrwoo';

  // 1. Check hold flag directly on matched student object (from DB / /api/students)
  const studentObjHold = extractHoldFromStudent(student);
  if (studentObjHold) {
    return studentObjHold;
  }

  const allKeys = Array.from(
    new Set(
      [
        ...(Array.isArray(studentKeys) ? studentKeys : []),
        studentId,
        studentName,
        student?.id,
        student?.studentId,
        student?.student_id,
        student?.username,
        student?.email
      ]
        .map(normalizeKey)
        .filter(Boolean)
    )
  );

  // 2. Local override check scoped by tenant + teacher + student keys
  const map = readLocalHoldsMap();
  const scope = `${normalizeKey(cleanTenant)}::${normalizeKey(cleanOwner)}`;
  const scopedHolds = map[scope] || {};

  for (const key of allKeys) {
    if (scopedHolds[key]?.hasHold) {
      return {
        hasHold: true,
        reason: scopedHolds[key]?.reason || 'Grades withheld due to tuition balance'
      };
    }
  }

  // 3. Optional backend endpoint check (disabled by default until endpoint exists)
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