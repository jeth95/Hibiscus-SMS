import { useState, useEffect } from 'react';

const STORAGE_PREFIX = 'hibiscus_gradebook_options_v1';
export const OPTIONS_CHANGED_EVENT = 'hibiscus:options-changed';

export const DEFAULT_GRADE_LEVELS = [
  { id: 'gl-prek', code: 'Pre-K', description: 'Pre-K', canDelete: true },
  { id: 'gl-k', code: 'K', description: 'Kindergarten', canDelete: true },
  { id: 'gl-1', code: '1', description: '1st Grade', canDelete: true },
  { id: 'gl-2', code: '2', description: '2nd Grade', canDelete: true },
  { id: 'gl-3', code: '3', description: '3rd Grade', canDelete: true },
  { id: 'gl-4', code: '4', description: '4th Grade', canDelete: true },
  { id: 'gl-5', code: '5', description: '5th Grade', canDelete: true },
  { id: 'gl-6', code: '6', description: '6th Grade', canDelete: true },
  { id: 'gl-7', code: '7', description: '7th Grade', canDelete: true },
  { id: 'gl-8', code: '8', description: '8th Grade', canDelete: true },
  { id: 'gl-9', code: '9', description: '9th Grade', canDelete: true },
  { id: 'gl-10', code: '10', description: '10th Grade', canDelete: true },
  { id: 'gl-11', code: '11', description: '11th Grade', canDelete: true },
  { id: 'gl-12', code: '12', description: '12th Grade', canDelete: true }
];

export const DEFAULT_GRADEBOOK_OPTIONS = {
  gradeWeighting: true,
  gradingPeriods: {
    schoolYear: '2026 - 2027',
    periodCount: 3,
    periods: [
      { id: 'gp-3-1', name: 'Trimester 1', abbr: 'T1', startDate: '2026-09-01', endDate: '2026-11-13' },
      { id: 'gp-3-2', name: 'Trimester 2', abbr: 'T2', startDate: '2026-11-16', endDate: '2027-01-22' },
      { id: 'gp-3-3', name: 'Trimester 3', abbr: 'T3', startDate: '2027-01-25', endDate: '2027-04-02' }
    ],
    summaries: [
      { id: 'sum-1', name: 'Final', abbr: 'F', starts: 'Trimester 1', ends: 'Trimester 3', method: 'Average' }
    ]
  },
  gradeLevels: DEFAULT_GRADE_LEVELS,
  classPeriods: [
    { id: 'cp-1', name: 'Period 1', abbr: 'P1', startTime: '08:00', endTime: '08:50', active: true },
    { id: 'cp-2', name: 'Period 2', abbr: 'P2', startTime: '08:55', endTime: '09:45', active: true },
    { id: 'cp-3', name: 'Period 3', abbr: 'P3', startTime: '09:50', endTime: '10:40', active: true },
    { id: 'cp-4', name: 'Period 4', abbr: 'P4', startTime: '10:45', endTime: '11:35', active: true },
    { id: 'cp-5', name: 'Period 5', abbr: 'P5', startTime: '12:30', endTime: '13:20', active: true },
    { id: 'cp-6', name: 'Period 6', abbr: 'P6', startTime: '13:25', endTime: '14:15', active: true }
  ],
  gradeScales: [
    { id: 'gs-a', letter: 'A', minPercent: 90, maxPercent: 100, gpa: 4.0, color: '#2E5A36' },
    { id: 'gs-b', letter: 'B', minPercent: 80, maxPercent: 89.99, gpa: 3.0, color: '#3B82F6' },
    { id: 'gs-c', letter: 'C', minPercent: 70, maxPercent: 79.99, gpa: 2.0, color: '#F59E0B' },
    { id: 'gs-d', letter: 'D', minPercent: 60, maxPercent: 69.99, gpa: 1.0, color: '#F97316' },
    { id: 'gs-f', letter: 'F', minPercent: 0, maxPercent: 59.99, gpa: 0.0, color: '#DC2626' }
  ],
  gradingStandards: {
    enabled: false,
    calculationMethod: 'Decaying Average',
    levels: []
  },
  assignmentCategories: {
    useCategoryWeights: true,
    useWeightedCategories: true,
    categories: [
      { id: 'cat-1', name: 'Homework', abbr: 'HOME', weight: 20, color: '#3B82F6', dropLowest: 0, active: true },
      { id: 'cat-2', name: 'Classwork', abbr: 'CLAS', weight: 20, color: '#10B981', dropLowest: 0, active: true },
      { id: 'cat-3', name: 'Quizzes', abbr: 'QUIZ', weight: 25, color: '#F59E0B', dropLowest: 0, active: true },
      { id: 'cat-4', name: 'Tests & Exams', abbr: 'TEST', weight: 35, color: '#F26D3D', dropLowest: 0, active: true }
    ]
  },
  assignmentStatuses: [
    { id: 'st-1', code: 'M', label: 'Missing', scoreEffect: 'Zero', countInGrade: true, color: '#DC2626' },
    { id: 'st-2', code: 'L', label: 'Late', scoreEffect: 'Penalty', countInGrade: true, color: '#D97706' },
    { id: 'st-3', code: 'E', label: 'Excused', scoreEffect: 'Exempt', countInGrade: false, color: '#2563EB' },
    { id: 'st-4', code: 'I', label: 'Incomplete', scoreEffect: 'Zero', countInGrade: true, color: '#7C3AED' }
  ],
  assessmentCategories: {
    items: [
      { id: 'ac-1', description: 'Comes prepared with materials' },
      { id: 'ac-2', description: 'Contributes to discussions' },
      { id: 'ac-3', description: 'Demonstrates knowledge of concepts' },
      { id: 'ac-4', description: 'Effort' },
      { id: 'ac-5', description: 'Follows oral directions' },
      { id: 'ac-6', description: 'Follows written directions' },
      { id: 'ac-7', description: 'Participates' },
      { id: 'ac-8', description: 'Uses time wisely' },
      { id: 'ac-9', description: 'Works independently' },
      { id: 'ac-10', description: 'Works with others' }
    ],
    ratings: [
      { id: 'ar-1', code: '4', label: 'Exceeds Expectations', description: 'Consistently demonstrates strong habits' },
      { id: 'ar-2', code: '3', label: 'Meets Expectations', description: 'Generally demonstrates expected habits' },
      { id: 'ar-3', code: '2', label: 'Approaching Expectations', description: 'Occasionally demonstrates expected habits' },
      { id: 'ar-4', code: '1', label: 'Needs Improvement', description: 'Rarely demonstrates expected habits' }
    ]
  },
  behaviorLogOptions: {
    enablePoints: false,
    notifyParentsOnNegative: false,
    categories: []
  },
  studentProfileOptions: {
    visibleFields: {
      studentId: true,
      gradeLevel: true,
      email: true,
      guardianContact: true,
      attendanceSummary: true,
      behaviorSummary: true,
      medicalAlerts: true,
      teacherNotes: true
    },
    allowStudentPhotoUpload: false,
    allowParentContactEdit: false
  },
  preferences: {
    decimalPlaces: 2,
    roundingMode: 'Half Up (Standard)',
    defaultAssignmentPoints: 100,
    highlightFailingBelow: 60,
    defaultSortOrder: 'Last Name (A–Z)',
    showLetterGradesInGrid: true,
    showPercentagesInGrid: true,
    autoPublishNewAssignments: true
  }
};

const getStorageKey = (tenantId = 'mrwoo', teacherUsername = 'mrwoo') =>
  `${STORAGE_PREFIX}_${String(tenantId).toLowerCase()}_${String(teacherUsername).toLowerCase()}`;

function parseYesNoBoolean(val) {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (['yes', 'y', 'true', '1', 'on', 'enabled'].includes(clean)) return true;
    if (['no', 'n', 'false', '0', 'off', 'disabled'].includes(clean)) return false;
  }
  return undefined;
}

export function isCategoryWeightingEnabled(categoriesSection) {
  if (!categoriesSection) {
    return false;
  }

  // If a full options object (or object containing both gradeWeighting and assignmentCategories) is passed,
  // honor top-level gradeWeighting first when present.
  if (typeof categoriesSection === 'object' && !Array.isArray(categoriesSection)) {
    const topFlag = parseYesNoBoolean(
      categoriesSection.gradeWeighting ?? categoriesSection.grade_weighting
    );
    if (topFlag !== undefined) {
      return topFlag;
    }

    const catFlag = parseYesNoBoolean(
      categoriesSection.useCategoryWeights ?? categoriesSection.useWeightedCategories
    );
    if (catFlag !== undefined) {
      return catFlag;
    }
  }

  if (Array.isArray(categoriesSection)) {
    return false;
  }

  return false;
}

export function getActiveWeightTotal(categoriesSection) {
  const list = Array.isArray(categoriesSection)
    ? categoriesSection
    : Array.isArray(categoriesSection?.categories)
    ? categoriesSection.categories
    : [];

  return list
    .filter((c) => c && c.active !== false)
    .reduce((sum, c) => {
      const w = Number(c.weight);
      return sum + (Number.isFinite(w) ? w : 0);
    }, 0);
}

export function validateAssignmentCategoriesSection(sectionValue) {
  const useWeights = isCategoryWeightingEnabled(sectionValue);

  if (!useWeights) {
    return { valid: true, totalWeight: getActiveWeightTotal(sectionValue), message: '' };
  }

  const totalWeight = getActiveWeightTotal(sectionValue);
  const roundedTotal = Math.round(totalWeight * 100) / 100;

  if (Math.abs(roundedTotal - 100) > 0.01) {
    return {
      valid: false,
      totalWeight: roundedTotal,
      message: `Active Weight Total is ${roundedTotal}% (Should equal 100%). Cannot save until active weights equal 100%.`
    };
  }

  return { valid: true, totalWeight: roundedTotal, message: '' };
}

/**
 * Computes a student's or class's percentage across items:
 * each item can have { category, earned, possible, dropLowest? }.
 * When category weighting is active, computes each active category's percentage
 * (dropping the lowest N items by percentage if dropLowest > 0) and normalizes
 * across categories that have scored items so ungraded categories don't penalize scores.
 */
export function calculateWeightedGradePercentage(items = [], categoriesSection = null) {
  const validItems = (Array.isArray(items) ? items : []).filter((item) => {
    const possible = Number(item?.possible);
    const earned = Number(item?.earned);
    return Number.isFinite(possible) && possible > 0 && Number.isFinite(earned);
  });

  if (!validItems.length) return null;

  const useWeights = isCategoryWeightingEnabled(categoriesSection);
  const categoriesList = Array.isArray(categoriesSection)
    ? categoriesSection
    : Array.isArray(categoriesSection?.categories)
    ? categoriesSection.categories
    : [];

  if (!useWeights || categoriesList.length === 0) {
    const totalEarned = validItems.reduce((acc, it) => acc + Number(it.earned), 0);
    const totalPossible = validItems.reduce((acc, it) => acc + Number(it.possible), 0);
    return totalPossible > 0 ? (totalEarned / totalPossible) * 100 : null;
  }

  const grouped = new Map();
  validItems.forEach((item) => {
    const catName = String(item.category || '').trim().toLowerCase() || 'uncategorized';
    if (!grouped.has(catName)) grouped.set(catName, []);
    grouped.get(catName).push(item);
  });

  let weightedSum = 0;
  let weightSum = 0;

  grouped.forEach((catItems, catKey) => {
    const catMeta = categoriesList.find(
      (c) => c && String(c.name || '').trim().toLowerCase() === catKey
    );
    if (!catMeta || catMeta.active === false) return;

    const weight = Number(catMeta.weight);
    if (!Number.isFinite(weight) || weight <= 0) return;

    const dropCount = Math.max(0, parseInt(catMeta?.dropLowest ?? 0, 10) || 0);
    const sorted = [...catItems].sort(
      (a, b) => Number(a.earned) / Number(a.possible) - Number(b.earned) / Number(b.possible)
    );
    const kept = dropCount > 0 && dropCount < sorted.length ? sorted.slice(dropCount) : sorted;

    const earned = kept.reduce((acc, it) => acc + Number(it.earned), 0);
    const possible = kept.reduce((acc, it) => acc + Number(it.possible), 0);
    if (possible <= 0) return;

    const catPct = (earned / possible) * 100;
    weightedSum += catPct * weight;
    weightSum += weight;
  });

  if (weightSum > 0) {
    return weightedSum / weightSum;
  }

  const totalEarned = validItems.reduce((acc, it) => acc + Number(it.earned), 0);
  const totalPossible = validItems.reduce((acc, it) => acc + Number(it.possible), 0);
  return totalPossible > 0 ? (totalEarned / totalPossible) * 100 : null;
}

function syncWeightingFlags(optionsObj) {
  const mergedCategoriesSection = {
    ...DEFAULT_GRADEBOOK_OPTIONS.assignmentCategories,
    ...(optionsObj?.assignmentCategories && typeof optionsObj.assignmentCategories === 'object'
      ? optionsObj.assignmentCategories
      : {})
  };

  const parsedTop = parseYesNoBoolean(
    optionsObj?.gradeWeighting ?? optionsObj?.grade_weighting
  );
  const parsedCat = parseYesNoBoolean(
    mergedCategoriesSection.useCategoryWeights ??
      mergedCategoriesSection.useWeightedCategories
  );

  const syncedFlag =
    parsedTop !== undefined
      ? parsedTop
      : parsedCat !== undefined
      ? parsedCat
      : DEFAULT_GRADEBOOK_OPTIONS.gradeWeighting;

  return {
    ...DEFAULT_GRADEBOOK_OPTIONS,
    ...optionsObj,
    gradeWeighting: syncedFlag,
    assignmentCategories: {
      ...mergedCategoriesSection,
      useCategoryWeights: syncedFlag,
      useWeightedCategories: syncedFlag
    }
  };
}

export function loadGradebookOptions(tenantId = 'mrwoo', teacherUsername = 'mrwoo') {
  try {
    const raw = localStorage.getItem(getStorageKey(tenantId, teacherUsername));
    if (!raw) return syncWeightingFlags(DEFAULT_GRADEBOOK_OPTIONS);
    const parsed = JSON.parse(raw);
    return syncWeightingFlags(parsed);
  } catch {
    return syncWeightingFlags(DEFAULT_GRADEBOOK_OPTIONS);
  }
}

export function saveGradebookOptionsSection(
  tenantId = 'mrwoo',
  teacherUsername = 'mrwoo',
  sectionKey,
  sectionValue
) {
  const current = loadGradebookOptions(tenantId, teacherUsername);
  let normalizedValue = sectionValue;

  if (sectionKey === 'assignmentCategories') {
    const syncedFlag = isCategoryWeightingEnabled(sectionValue);
    normalizedValue = Array.isArray(sectionValue)
      ? sectionValue
      : {
          ...(sectionValue && typeof sectionValue === 'object' ? sectionValue : {}),
          useCategoryWeights: syncedFlag,
          useWeightedCategories: syncedFlag
        };

    const validation = validateAssignmentCategoriesSection(normalizedValue);
    if (!validation.valid) {
      return {
        ok: false,
        error: validation.message,
        totalWeight: validation.totalWeight,
        options: current
      };
    }
  }

  let updated = {
    ...current,
    [sectionKey]: normalizedValue
  };

  if (sectionKey === 'gradeWeighting' || sectionKey === 'grade_weighting') {
    const flag = Boolean(parseYesNoBoolean(sectionValue));
    updated = {
      ...updated,
      gradeWeighting: flag,
      assignmentCategories: {
        ...updated.assignmentCategories,
        useCategoryWeights: flag,
        useWeightedCategories: flag
      }
    };
  } else if (sectionKey === 'assignmentCategories') {
    const flag = isCategoryWeightingEnabled(normalizedValue);
    updated = {
      ...updated,
      gradeWeighting: flag
    };
  }

  updated = syncWeightingFlags(updated);
  localStorage.setItem(getStorageKey(tenantId, teacherUsername), JSON.stringify(updated));

  window.dispatchEvent(
    new CustomEvent(OPTIONS_CHANGED_EVENT, {
      detail: { tenantId, teacherUsername, sectionKey, options: updated }
    })
  );

  fetch('http://localhost:8080/api/teacher/options', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Tenant-Id': tenantId
    },
    body: JSON.stringify({
      tenantId,
      teacherUsername,
      options: updated
    })
  }).catch(() => {});

  return {
    ok: true,
    options: updated
  };
}

export function setGradeWeightingEnabled(
  tenantId = 'mrwoo',
  teacherUsername = 'mrwoo',
  enabled
) {
  return saveGradebookOptionsSection(
    tenantId,
    teacherUsername,
    'gradeWeighting',
    Boolean(enabled)
  );
}

export function useGradebookOptions(tenantId = 'mrwoo', teacherUsername = 'mrwoo') {
  const [options, setOptions] = useState(() => loadGradebookOptions(tenantId, teacherUsername));

  useEffect(() => {
    setOptions(loadGradebookOptions(tenantId, teacherUsername));

    const handleOptionsChanged = (e) => {
      const detail = e?.detail;
      if (!detail) {
        setOptions(loadGradebookOptions(tenantId, teacherUsername));
        return;
      }

      const eventKey = getStorageKey(
        detail.tenantId ?? tenantId,
        detail.teacherUsername ?? teacherUsername
      );
      const hookKey = getStorageKey(tenantId, teacherUsername);
      const sameTenant =
        detail.tenantId &&
        tenantId &&
        String(detail.tenantId).toLowerCase() === String(tenantId).toLowerCase();

      if (eventKey === hookKey || sameTenant) {
        setOptions(loadGradebookOptions(tenantId, teacherUsername));
      }
    };

    const handleStorage = (e) => {
      if (!e.key || e.key === getStorageKey(tenantId, teacherUsername)) {
        setOptions(loadGradebookOptions(tenantId, teacherUsername));
      }
    };

    window.addEventListener(OPTIONS_CHANGED_EVENT, handleOptionsChanged);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(OPTIONS_CHANGED_EVENT, handleOptionsChanged);
      window.removeEventListener('storage', handleStorage);
    };
  }, [tenantId, teacherUsername]);

  return options;
}
