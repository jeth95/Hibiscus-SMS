import { calculateWeightedGradePercentage } from '../teacher/options/gradebookOptionsStore';

const isYes = (val, defaultVal = true) => {
  if (val === undefined || val === null) return defaultVal;
  if (typeof val === 'boolean') return val;
  const normalized = String(val).trim().toLowerCase();
  if (['no', 'false', '0', 'off'].includes(normalized)) return false;
  if (['yes', 'true', '1', 'on'].includes(normalized)) return true;
  return defaultVal;
};

export function getClassFlags(course = {}) {
  return {
    showOnPortals: isYes(course.showOnPortals ?? course.portal, true),
    includeInGpaCalc: isYes(course.includeInGpaCalc ?? course.gpaCalc, true),
    includeOnReports: isYes(course.includeOnReports ?? course.onReports, true),
    useGradeWeighting: isYes(course.gradeWeighting ?? course.useCategoryWeights, true),
    dropScoresPolicy: isYes(course.dropScoresPolicy ?? course.dropLowestEnabled, false)
  };
}

const getItemPercentage = (item) => {
  if (!item) return null;
  if (typeof item.percentage === 'number' && Number.isFinite(item.percentage)) {
    return item.percentage;
  }
  const maxPts = Number(item.maxScore ?? item.pointsPossible ?? item.maxPoints ?? 100);
  const score = Number(item.score ?? item.rawScore);
  if (!Number.isFinite(score) || !Number.isFinite(maxPts) || maxPts <= 0) return null;
  return (score / maxPts) * 100;
};

const applyDropLowestToItems = (items = [], dropCount = 0) => {
  const valid = items
    .map((it) => ({ item: it, pct: getItemPercentage(it) }))
    .filter((entry) => entry.pct !== null);

  if (!valid.length) return [];
  const drops = Math.max(0, Math.min(Number(dropCount) || 0, valid.length - 1));
  if (!drops) return valid.map((e) => e.item);

  const sorted = [...valid].sort((a, b) => a.pct - b.pct);
  return sorted.slice(drops).map((e) => e.item);
};

const computeUnweightedAverage = (items = [], dropCount = 0) => {
  const filtered = items.filter((it) => it && it.counts !== false && it.counts !== 'No');
  const kept = applyDropLowestToItems(filtered, dropCount);
  const pcts = kept.map(getItemPercentage).filter((n) => n !== null);
  if (!pcts.length) return null;
  return pcts.reduce((sum, n) => sum + n, 0) / pcts.length;
};

/**
 * Computes a class percentage honoring:
 * - Grade Weighting ("No" -> unweighted average disregarding weights)
 * - Drop Scores Policy ("No" -> forces dropLowest = 0)
 */
export function calculateClassGradePercentage(items = [], course = {}, categoriesSection = null) {
  const flags = getClassFlags(course);
  const list = Array.isArray(items)
    ? items.filter((it) => it && it.counts !== false && it.counts !== 'No')
    : [];

  if (!list.length) return null;

  const rawCategories = Array.isArray(categoriesSection)
    ? categoriesSection
    : Array.isArray(categoriesSection?.categories)
    ? categoriesSection.categories
    : [];

  const defaultDrop = flags.dropScoresPolicy
    ? Math.max(
        1,
        ...rawCategories.map((c) => Number(c?.dropLowest ?? c?.dropCount ?? 0) || 0)
      )
    : 0;

  if (!flags.useGradeWeighting) {
    return computeUnweightedAverage(list, defaultDrop);
  }

  const effectiveCategoriesSection = {
    ...(typeof categoriesSection === 'object' && !Array.isArray(categoriesSection)
      ? categoriesSection
      : {}),
    useCategoryWeights: true,
    useWeightedCategories: true,
    categories: rawCategories.map((cat) => ({
      ...cat,
      dropLowest: flags.dropScoresPolicy ? Math.max(0, Number(cat?.dropLowest) || 0) : 0
    }))
  };

  if (typeof calculateWeightedGradePercentage === 'function') {
    const weighted = calculateWeightedGradePercentage(list, effectiveCategoriesSection);
    if (typeof weighted === 'number' && Number.isFinite(weighted)) {
      return weighted;
    }
  }

  return computeUnweightedAverage(list, flags.dropScoresPolicy ? defaultDrop : 0);
}

/**
 * Computes GPA across courses, skipping any class where Include in GPA Calc is "No".
 * Each entry in courseGrades should have: { course, gradePoints, credits? }
 */
export function calculateGpaExcludingOptedOut(courseGrades = []) {
  const eligible = (Array.isArray(courseGrades) ? courseGrades : []).filter((entry) => {
    const flags = getClassFlags(entry?.course);
    return flags.includeInGpaCalc && Number.isFinite(Number(entry?.gradePoints));
  });

  if (!eligible.length) return null;

  const hasCredits = eligible.some((e) => Number(e.credits) > 0);
  if (!hasCredits) {
    const sum = eligible.reduce((acc, e) => acc + Number(e.gradePoints), 0);
    return sum / eligible.length;
  }

  let totalQualityPoints = 0;
  let totalCredits = 0;

  eligible.forEach((e) => {
    const credits = Number(e.credits) > 0 ? Number(e.credits) : 1;
    totalQualityPoints += Number(e.gradePoints) * credits;
    totalCredits += credits;
  });

  return totalCredits > 0 ? totalQualityPoints / totalCredits : null;
}

/**
 * Filters classes for student/parent portal views.
 */
export function filterCoursesForPortal(courses = []) {
  return (Array.isArray(courses) ? courses : []).filter(
    (course) => getClassFlags(course).showOnPortals
  );
}

/**
 * Filters classes for report generation.
 */
export function filterCoursesForReports(courses = []) {
  return (Array.isArray(courses) ? courses : []).filter(
    (course) => getClassFlags(course).includeOnReports
  );
}