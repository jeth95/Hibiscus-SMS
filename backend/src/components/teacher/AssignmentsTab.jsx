import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Search,
  X,
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Plus
} from 'lucide-react';
import {
  useGradebookOptions,
  calculateWeightedGradePercentage
} from './options/gradebookOptionsStore';

const API_BASE = 'http://localhost:8080/api';

const toDateInputValue = (val) => {
  if (!val) return '';
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(str)) return str.replace(/\./g, '-');
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})[T\s]/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
};

const normalizeList = (data, keyName = '') => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (keyName && data && Array.isArray(data[keyName])) return data[keyName];
  if (data && Array.isArray(data.assignments)) return data.assignments;
  if (data && Array.isArray(data.courses)) return data.courses;
  if (data && Array.isArray(data.students)) return data.students;
  return [];
};

export default function AssignmentsTab({ teacherUsername, tenantId, tabResetKey = 0 }) {
  const [assignments, setAssignments] = useState([]);
  const [classesList, setClassesList] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [currentView, setCurrentView] = useState('list'); // 'list' | 'detail' | 'create'

  const [selectedClass, setSelectedClass] = useState('All Classes');
  const [selectedGradingPeriod, setSelectedGradingPeriod] = useState('All Grading Periods');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [searchTerm, setSearchTerm] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [detailSubTab, setDetailSubTab] = useState('Assignment Definition');
  const [formData, setFormData] = useState({});
  const [detailScoreRows, setDetailScoreRows] = useState({});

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
      // ignore storage parse error
    }
    return 'mrwoo';
  }, [teacherUsername, tenantId]);

  const resolvedTenant = resolveGradebookOwner();
  const resolvedTeacher =
    teacherUsername && String(teacherUsername).trim()
      ? String(teacherUsername).trim().toLowerCase()
      : resolvedTenant;
  const resolvedTenantId =
    tenantId && String(tenantId).trim()
      ? String(tenantId).trim().toLowerCase()
      : resolvedTenant;

  const gradebookOptions = useGradebookOptions(resolvedTenantId, resolvedTeacher);
  const categoriesSection = gradebookOptions?.assignmentCategories;

  const syncedPeriods = useMemo(() => {
    const list = gradebookOptions?.gradingPeriods?.periods;
    if (Array.isArray(list) && list.length > 0) {
      return list.map((p, idx) => ({
        id: p.id || `gp-${idx}`,
        name: p.name || `Term ${idx + 1}`,
        abbr: p.abbr || `T${idx + 1}`
      }));
    }
    return [
      { id: 'gp-1', name: 'Trimester 1', abbr: 'T1' },
      { id: 'gp-2', name: 'Trimester 2', abbr: 'T2' },
      { id: 'gp-3', name: 'Trimester 3', abbr: 'T3' }
    ];
  }, [gradebookOptions]);

  const syncedCategories = useMemo(() => {
    const raw = categoriesSection;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.categories) ? raw.categories : [];
    const activeOnly = list.filter((c) => c && c.active !== false && String(c.name || '').trim());
    if (activeOnly.length > 0) {
      return activeOnly.map((c, idx) => ({
        id: c.id || `cat-${idx}`,
        name: c.name,
        abbr: c.abbr || String(c.name).slice(0, 4).toUpperCase(),
        weight: Number(c.weight) || 0,
        dropLowest: Number(c.dropLowest) || 0
      }));
    }
    return [
      { id: 'cat-1', name: 'Homework', abbr: 'HOME', weight: 20, dropLowest: 0 },
      { id: 'cat-2', name: 'Quizzes', abbr: 'QUIZ', weight: 25, dropLowest: 0 },
      { id: 'cat-3', name: 'Tests', abbr: 'TEST', weight: 55, dropLowest: 0 }
    ];
  }, [categoriesSection]);

  const resolvePeriodByIndexOrMatch = useCallback(
    (rawValue, periodsList = syncedPeriods) => {
      if (!Array.isArray(periodsList) || periodsList.length === 0) {
        return { name: 'Trimester 1', abbr: 'T1' };
      }

      const trimmed = String(rawValue ?? '').trim();
      if (!trimmed) {
        return periodsList[0];
      }

      const direct = periodsList.find(
        (p) =>
          String(p.name || '').toLowerCase() === trimmed.toLowerCase() ||
          String(p.abbr || '').toLowerCase() === trimmed.toLowerCase()
      );
      if (direct) return direct;

      const numMatch =
        /^(?:trimester|quarter|semester|term)\s*(\d+)$/i.exec(trimmed) ||
        /^(?:t|q|s)\s*(\d+)$/i.exec(trimmed);

      if (numMatch) {
        const idx = Math.min(
          Math.max(0, parseInt(numMatch[1], 10) - 1),
          periodsList.length - 1
        );
        return periodsList[idx];
      }

      return periodsList[0];
    },
    [syncedPeriods]
  );

  const [createSubTab, setCreateSubTab] = useState('Assignment Definition');
  const [newAssignmentData, setNewAssignmentData] = useState({
    title: '',
    description: '',
    courseId: '',
    category: 'Select a Category',
    type: 'Standard',
    maxScore: '100',
    counts: true,
    dateAssigned: '',
    dueDate: '',
    gradingPeriod: syncedPeriods[0]?.name || 'Trimester 1',
    gradeScale: 'Same as Class',
    shareOnPortals: true,
    tenantId: resolvedTenant
  });
  const [createScoreRows, setCreateScoreRows] = useState({});
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);
  const importFileInputRef = useRef(null);
  const deletedIdsRef = useRef(new Set());
  const savedOverridesRef = useRef({});

  useEffect(() => {
    if (!syncedPeriods.length) return;

    Object.keys(savedOverridesRef.current).forEach((id) => {
      const ov = savedOverridesRef.current[id];
      if (!ov) return;
      const target = resolvePeriodByIndexOrMatch(ov.gradingPeriodFull || ov.grdPrd, syncedPeriods);
      if (target) {
        savedOverridesRef.current[id] = {
          ...ov,
          grdPrd: target.abbr,
          gradingPeriodFull: target.name
        };
      }
    });

    setAssignments((prev) => {
      if (!prev.length) return prev;
      let changed = false;

      const updated = prev.map((item) => {
        const currentLabel = item.gradingPeriodFull || item.grdPrd || '';
        const target = resolvePeriodByIndexOrMatch(currentLabel, syncedPeriods);
        if (!target) return item;

        if (item.grdPrd === target.abbr && item.gradingPeriodFull === target.name) {
          return item;
        }
        changed = true;
        return {
          ...item,
          grdPrd: target.abbr,
          gradingPeriodFull: target.name
        };
      });

      return changed ? updated : prev;
    });

    setFormData((prev) => {
      if (!prev || (!prev.gradingPeriodFull && !prev.grdPrd)) return prev;
      const target = resolvePeriodByIndexOrMatch(prev.gradingPeriodFull || prev.grdPrd, syncedPeriods);
      if (!target) return prev;
      if (prev.grdPrd === target.abbr && prev.gradingPeriodFull === target.name) return prev;
      return {
        ...prev,
        grdPrd: target.abbr,
        gradingPeriodFull: target.name
      };
    });
  }, [syncedPeriods, resolvePeriodByIndexOrMatch]);

  useEffect(() => {
    if (selectedGradingPeriod === 'All Grading Periods') return;
    const matchesAny = syncedPeriods.some(
      (p) => p.abbr === selectedGradingPeriod || p.name === selectedGradingPeriod
    );
    if (!matchesAny) {
      setSelectedGradingPeriod('All Grading Periods');
    }
  }, [syncedPeriods, selectedGradingPeriod]);

  useEffect(() => {
    if (selectedCategory === 'All Categories') return;
    const matchesAny = syncedCategories.some((c) => c.name === selectedCategory);
    if (!matchesAny) {
      setSelectedCategory('All Categories');
    }
  }, [syncedCategories, selectedCategory]);

  useEffect(() => {
    const firstName = syncedPeriods[0]?.name;
    if (!firstName) return;
    setNewAssignmentData((prev) => {
      const stillValid = syncedPeriods.some((p) => p.name === prev.gradingPeriod);
      return stillValid ? prev : { ...prev, gradingPeriod: firstName };
    });
  }, [syncedPeriods]);

  const notifyDashboardChange = useCallback(() => {
    window.dispatchEvent(new CustomEvent('hibiscus:data-changed'));
  }, []);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const resetToListView = useCallback(() => {
    setCurrentView('list');
    setSelectedAssignment(null);
    setOpenMenuId(null);
  }, []);

  useEffect(() => {
    if (tabResetKey > 0) {
      resetToListView();
    }
  }, [tabResetKey, resetToListView]);

  const closeNoticeModal = () => {
    const cb = noticeModal?.onClose;
    setNoticeModal(null);
    if (typeof cb === 'function') cb();
  };

  const withTenantQuery = useCallback(
    (url) => {
      if (!resolvedTenant) return url;
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}tenantId=${encodeURIComponent(resolvedTenant)}&teacherUsername=${encodeURIComponent(resolvedTenant)}`;
    },
    [resolvedTenant]
  );

  const getStudentDisplayName = (student) => {
    if (student?.lastName && student?.firstName) {
      return `${student.lastName}, ${student.firstName}`;
    }
    return student?.name || student?.firstName || student?.lastName || 'Student';
  };

  const scoreToLetterGrade = (pct) => {
    if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return '';
    const num = Number(pct);
    if (num >= 97) return 'A+';
    if (num >= 93) return 'A';
    if (num >= 90) return 'A-';
    if (num >= 87) return 'B+';
    if (num >= 83) return 'B';
    if (num >= 80) return 'B-';
    if (num >= 77) return 'C+';
    if (num >= 73) return 'C';
    if (num >= 70) return 'C-';
    if (num >= 67) return 'D+';
    if (num >= 60) return 'D';
    return 'F';
  };

  const computeMedian = (values) => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 !== 0) return sorted[mid];
    return (sorted[mid - 1] + sorted[mid]) / 2;
  };

  const computeRowTotalScore = (row) => {
    if (!row) return null;
    const hasRaw = row.rawScore !== '' && row.rawScore !== null && row.rawScore !== undefined;
    const hasBonus = row.bonus !== '' && row.bonus !== null && row.bonus !== undefined;
    const hasPenalty = row.penalty !== '' && row.penalty !== null && row.penalty !== undefined;
    if (!hasRaw && !hasBonus && !hasPenalty) return null;

    const raw = hasRaw ? Number(row.rawScore) : 0;
    const bonus = hasBonus ? Number(row.bonus) : 0;
    const penalty = hasPenalty ? Number(row.penalty) : 0;
    if (Number.isNaN(raw) || Number.isNaN(bonus) || Number.isNaN(penalty)) return null;
    return raw + bonus - penalty;
  };

  const extractScoresMap = (rowsObj) => {
    const map = {};
    Object.entries(rowsObj || {}).forEach(([sid, r]) => {
      const total = computeRowTotalScore(r);
      if (total !== null && !Number.isNaN(total)) {
        map[sid] = total;
      }
    });
    return map;
  };

  const computeAssignmentAvgPct = useCallback(
    (item) => {
      const possible = Number(item.value);
      if (!Number.isFinite(possible) || possible <= 0) {
        return item.avgPct || '100.00%';
      }
      const scoresObj = item.scores && typeof item.scores === 'object' ? item.scores : {};
      const detailsObj = item.scoreDetails && typeof item.scoreDetails === 'object' ? item.scoreDetails : {};

      const scoreEntries = Object.entries(scoresObj).filter(([sid, val]) => {
        const num = Number(val);
        const countsFlag = detailsObj[sid]?.counts !== false;
        return countsFlag && Number.isFinite(num);
      });

      if (!scoreEntries.length) {
        return item.avgPct || '100.00%';
      }

      const pct = calculateWeightedGradePercentage(
        scoreEntries.map(([, val]) => ({
          category: item.cat,
          earned: Number(val),
          possible
        })),
        categoriesSection
      );

      return pct !== null && Number.isFinite(pct) ? `${pct.toFixed(2)}%` : item.avgPct || '100.00%';
    },
    [categoriesSection]
  );

  const getStudentsForCourseId = useCallback(
    (courseId) => {
      if (courseId) {
        const matchedCourse = classesList.find((c) => String(c.id) === String(courseId));
        if (matchedCourse && Array.isArray(matchedCourse.students) && matchedCourse.students.length > 0) {
          return matchedCourse.students.map((s, idx) => {
            if (typeof s === 'object' && s !== null) {
              const found = studentsList.find((st) => String(st.id) === String(s.id));
              return { ...found, ...s };
            }
            return studentsList.find((st) => String(st.id) === String(s)) || { id: s ?? idx, name: `Student ${idx + 1}` };
          });
        }
      }
      return studentsList;
    },
    [classesList, studentsList]
  );

  const buildInitialRows = useCallback(
    (courseId, existingScores = {}, existingDetails = {}) => {
      const roster = getStudentsForCourseId(courseId);
      const next = {};
      roster.forEach((st, idx) => {
        const sid = String(st.id ?? idx);
        const prev = existingDetails[sid] || {};
        const rawVal =
          existingScores[sid] !== undefined && existingScores[sid] !== null
            ? String(existingScores[sid])
            : prev.rawScore ?? '';
        next[sid] = {
          status: prev.status || 'Completed On-time',
          submitted: toDateInputValue(prev.submitted || ''),
          rawScore: rawVal,
          bonus: prev.bonus ?? '',
          penalty: prev.penalty ?? '',
          counts: prev.counts !== undefined ? Boolean(prev.counts) : true,
          comments: prev.comments ?? ''
        };
      });
      return next;
    },
    [getStudentsForCourseId]
  );

  const normalizeGradingPeriodShort = useCallback(
    (gp) => resolvePeriodByIndexOrMatch(gp, syncedPeriods).abbr,
    [resolvePeriodByIndexOrMatch, syncedPeriods]
  );

  const mapRawAssignment = useCallback(
    (item) => {
      const courseLabel = item.course
        ? item.course.title || item.course.name || ''
        : item.courseName || item.className || item.class || '';
      const rawGp = item.gradingPeriod || item.grdPrd || syncedPeriods[0]?.name || 'Trimester 1';
      const resolvedPeriod = resolvePeriodByIndexOrMatch(rawGp, syncedPeriods);
      const rawType = item.type || 'Standard';
      const fallbackCat = syncedCategories[0]?.name || 'Homework';
      const mapped = {
        id: item.id,
        title: item.title || item.name || '',
        description: item.description || '',
        courseId: item.course?.id ?? item.courseId ?? '',
        class: courseLabel,
        cat: item.category || item.cat || fallbackCat,
        type: rawType === 'Extra Credit' || rawType === 'EC' ? 'EC' : 'S',
        typeFull: rawType === 'EC' ? 'Extra Credit' : rawType === 'S' ? 'Standard' : rawType,
        value: item.maxScore !== undefined && item.maxScore !== null ? item.maxScore : item.pointsPossible ?? 100,
        dateAssigned: toDateInputValue(item.dateAssigned || ''),
        dateDue: toDateInputValue(item.dueDate || item.dateDue || ''),
        grdPrd: resolvedPeriod.abbr,
        gradingPeriodFull: resolvedPeriod.name,
        gradeScale: item.gradeScale || 'Same as Class',
        counts: item.counts === false || item.counts === 'No' ? 'No' : 'Yes',
        portal: item.shareOnPortals === false || item.portal === 'No' ? 'No' : 'Yes',
        avgPct: item.avgPct || '100.00%',
        avgLetter: item.avgLetter || 'A+',
        scores: item.scores && typeof item.scores === 'object' ? item.scores : {},
        scoreDetails: item.scoreDetails && typeof item.scoreDetails === 'object' ? item.scoreDetails : {}
      };
      const override = savedOverridesRef.current[String(item.id)];
      if (!override) return mapped;

      const syncedOverridePeriod = resolvePeriodByIndexOrMatch(
        override.gradingPeriodFull || override.grdPrd,
        syncedPeriods
      );
      return {
        ...mapped,
        ...override,
        grdPrd: syncedOverridePeriod.abbr,
        gradingPeriodFull: syncedOverridePeriod.name
      };
    },
    [syncedPeriods, syncedCategories, resolvePeriodByIndexOrMatch]
  );

  const fetchAssignments = useCallback(() => {
    fetch(withTenantQuery(`${API_BASE}/assignments`))
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch assignments');
        return res.json();
      })
      .then((data) => {
        const list = normalizeList(data, 'assignments');
        const formatted = list
          .filter((item) => !deletedIdsRef.current.has(String(item.id)))
          .map(mapRawAssignment);
        setAssignments(formatted);
      })
      .catch((err) => {
        console.error('Error fetching assignments:', err);
      });
  }, [withTenantQuery, mapRawAssignment]);

  const fetchClasses = useCallback(() => {
    fetch(withTenantQuery(`${API_BASE}/courses`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setClassesList(normalizeList(data, 'courses'));
      })
      .catch((err) => console.error('Error fetching classes:', err));
  }, [withTenantQuery]);

  const fetchStudents = useCallback(() => {
    fetch(withTenantQuery(`${API_BASE}/students`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setStudentsList(normalizeList(data, 'students'));
      })
      .catch((err) => console.error('Error fetching students:', err));
  }, [withTenantQuery]);

  useEffect(() => {
    fetchAssignments();
    fetchClasses();
    fetchStudents();
  }, [fetchAssignments, fetchClasses, fetchStudents]);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (!e.target.closest('.assignment-menu-wrap')) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('click', onOutsideClick);
    return () => document.removeEventListener('click', onOutsideClick);
  }, []);

  const resetNewAssignmentForm = () => {
    const defaultCourseId = classesList[0]?.id ? String(classesList[0].id) : '';
    setNewAssignmentData({
      title: '',
      description: '',
      courseId: defaultCourseId,
      category: 'Select a Category',
      type: 'Standard',
      maxScore: '100',
      counts: true,
      dateAssigned: '',
      dueDate: '',
      gradingPeriod: syncedPeriods[0]?.name || 'Trimester 1',
      gradeScale: 'Same as Class',
      shareOnPortals: true,
      tenantId: resolvedTenant
    });
    setCreateScoreRows(buildInitialRows(defaultCourseId, {}, {}));
    setCreateSubTab('Assignment Definition');
  };

  const handleCreateAssignment = (addAnother = false) => {
    if (!newAssignmentData.title.trim()) {
      setNoticeModal({
        title: 'Missing Assignment Title',
        message: 'Please enter an Assignment Title before saving.',
        onClose: () => setCreateSubTab('Assignment Definition')
      });
      return;
    }

    const matchedCourse = classesList.find((c) => String(c.id) === String(newAssignmentData.courseId));
    const maxPts = parseFloat(newAssignmentData.maxScore);
    const resolvedMaxPts = Number.isNaN(maxPts) ? 100 : maxPts;
    const scoresMap = extractScoresMap(createScoreRows);
    const fallbackCategory = syncedCategories[0]?.name || 'Homework';

    const payload = {
      title: newAssignmentData.title.trim(),
      description: newAssignmentData.description,
      category:
        newAssignmentData.category === 'Select a Category' ? fallbackCategory : newAssignmentData.category,
      type: newAssignmentData.type,
      maxScore: resolvedMaxPts,
      pointsPossible: resolvedMaxPts,
      counts: newAssignmentData.counts,
      dateAssigned: toDateInputValue(newAssignmentData.dateAssigned) || null,
      dueDate: toDateInputValue(newAssignmentData.dueDate) || null,
      gradingPeriod: newAssignmentData.gradingPeriod,
      gradeScale: newAssignmentData.gradeScale,
      shareOnPortals: newAssignmentData.shareOnPortals,
      scores: scoresMap,
      scoreDetails: createScoreRows,
      course: matchedCourse ? { id: matchedCourse.id, title: matchedCourse.title || matchedCourse.name } : null,
      courseName: matchedCourse ? matchedCourse.title || matchedCourse.name : '',
      tenantId: resolvedTenant,
      teacherUsername: resolvedTenant
    };

    fetch(withTenantQuery(`${API_BASE}/assignments`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to create assignment');
        return res.json();
      })
      .then((created) => {
        if (created?.id != null) {
          const mapped = mapRawAssignment({ ...payload, ...created });
          savedOverridesRef.current[String(mapped.id)] = mapped;
          setAssignments((prev) => [...prev.filter((a) => String(a.id) !== String(mapped.id)), mapped]);
        } else {
          fetchAssignments();
        }
        notifyDashboardChange();
        showToast('Assignment saved successfully.');
        if (addAnother) {
          resetNewAssignmentForm();
        } else {
          setCurrentView('list');
        }
      })
      .catch((err) => {
        console.error('Error creating assignment:', err);
        setNoticeModal({
          title: 'Save Error',
          message: 'Failed to save assignment to database.'
        });
      });
  };

  const openAssignmentDetail = (assignment, initialTab = 'Assignment Definition') => {
    setOpenMenuId(null);
    setSelectedAssignment(assignment);
    setFormData({
      ...assignment,
      dateAssigned: toDateInputValue(assignment.dateAssigned || ''),
      dateDue: toDateInputValue(assignment.dateDue || '')
    });
    setDetailScoreRows(
      buildInitialRows(assignment.courseId, assignment.scores || {}, assignment.scoreDetails || {})
    );
    setDetailSubTab(initialTab);
    setCurrentView('detail');
  };

  const handleUpdateAssignment = (stayInView = false) => {
    if (!selectedAssignment || selectedAssignment.id == null) return;

    const matchedCourse = classesList.find((c) => String(c.id) === String(formData.courseId));
    const maxPts = parseFloat(formData.value);
    const resolvedMaxPts = Number.isNaN(maxPts) ? 100 : maxPts;
    const scoresMap = extractScoresMap(detailScoreRows);
    const resolvedClassTitle = matchedCourse
      ? matchedCourse.title || matchedCourse.name
      : formData.class || '';
    const resolvedCategory = formData.cat || syncedCategories[0]?.name || 'Homework';
    const resolvedTypeFull = formData.typeFull || 'Standard';
    const resolvedCounts = formData.counts !== 'No';
    const resolvedPortal = formData.portal !== 'No';
    const assignedDateStr = toDateInputValue(formData.dateAssigned) || '';
    const dueDateStr = toDateInputValue(formData.dateDue) || '';
    const gpFull = formData.gradingPeriodFull || syncedPeriods[0]?.name || 'Trimester 1';

    const updatedItemState = {
      ...selectedAssignment,
      ...formData,
      title: formData.title,
      description: formData.description ?? '',
      courseId: matchedCourse?.id ?? formData.courseId ?? '',
      class: resolvedClassTitle,
      cat: resolvedCategory,
      type: resolvedTypeFull === 'Extra Credit' ? 'EC' : 'S',
      typeFull: resolvedTypeFull,
      value: resolvedMaxPts,
      counts: resolvedCounts ? 'Yes' : 'No',
      portal: resolvedPortal ? 'Yes' : 'No',
      dateAssigned: assignedDateStr,
      dateDue: dueDateStr,
      grdPrd: normalizeGradingPeriodShort(gpFull),
      gradingPeriodFull: gpFull,
      gradeScale: formData.gradeScale || 'Same as Class',
      scores: scoresMap,
      scoreDetails: detailScoreRows
    };

    savedOverridesRef.current[String(selectedAssignment.id)] = updatedItemState;
    setSelectedAssignment(updatedItemState);
    setFormData(updatedItemState);
    setAssignments((prev) =>
      prev.map((a) => (String(a.id) === String(selectedAssignment.id) ? updatedItemState : a))
    );

    const payload = {
      title: updatedItemState.title,
      description: updatedItemState.description,
      category: resolvedCategory,
      cat: resolvedCategory,
      type: resolvedTypeFull,
      maxScore: resolvedMaxPts,
      pointsPossible: resolvedMaxPts,
      counts: resolvedCounts,
      dateAssigned: assignedDateStr || null,
      dueDate: dueDateStr || null,
      dateDue: dueDateStr || null,
      gradingPeriod: gpFull,
      grdPrd: normalizeGradingPeriodShort(gpFull),
      gradeScale: updatedItemState.gradeScale,
      shareOnPortals: resolvedPortal,
      portal: resolvedPortal ? 'Yes' : 'No',
      scores: scoresMap,
      scoreDetails: detailScoreRows,
      course: matchedCourse
        ? { id: matchedCourse.id, title: matchedCourse.title || matchedCourse.name }
        : undefined,
      courseId: matchedCourse?.id ?? formData.courseId ?? null,
      courseName: resolvedClassTitle,
      className: resolvedClassTitle,
      tenantId: resolvedTenant,
      teacherUsername: resolvedTenant
    };

    fetch(withTenantQuery(`${API_BASE}/assignments/${selectedAssignment.id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then((res) => (res.ok ? res.json().catch(() => payload) : payload))
      .then((saved) => {
        const merged = {
          ...updatedItemState,
          title: saved?.title ?? updatedItemState.title,
          description: saved?.description ?? updatedItemState.description,
          cat: saved?.category ?? saved?.cat ?? updatedItemState.cat,
          value:
            saved?.maxScore !== undefined && saved?.maxScore !== null
              ? saved.maxScore
              : saved?.pointsPossible !== undefined && saved?.pointsPossible !== null
              ? saved.pointsPossible
              : updatedItemState.value,
          dateAssigned: saved?.dateAssigned ? toDateInputValue(saved.dateAssigned) : updatedItemState.dateAssigned,
          dateDue: saved?.dueDate || saved?.dateDue ? toDateInputValue(saved.dueDate || saved.dateDue) : updatedItemState.dateDue,
          counts:
            saved?.counts !== undefined
              ? saved.counts === false || saved.counts === 'No'
                ? 'No'
                : 'Yes'
              : updatedItemState.counts,
          portal:
            saved?.shareOnPortals !== undefined
              ? saved.shareOnPortals === false
                ? 'No'
                : 'Yes'
              : updatedItemState.portal,
          class:
            saved?.course?.title || saved?.courseName || saved?.className || updatedItemState.class
        };
        savedOverridesRef.current[String(selectedAssignment.id)] = merged;
        setSelectedAssignment(merged);
        setFormData(merged);
        setAssignments((prev) =>
          prev.map((a) => (String(a.id) === String(selectedAssignment.id) ? merged : a))
        );
        notifyDashboardChange();
        showToast('Assignment updated successfully.');
        if (!stayInView) {
          setCurrentView('list');
        }
      })
      .catch((err) => {
        console.error('Error updating assignment:', err);
        notifyDashboardChange();
        showToast('Saved changes locally.');
        if (!stayInView) {
          setCurrentView('list');
        }
      });
  };

  const executeDeleteAssignment = (assignmentObj) => {
    if (!assignmentObj) return;
    const title = assignmentObj.title || 'this assignment';

    if (assignmentObj.id != null) {
      deletedIdsRef.current.add(String(assignmentObj.id));
      delete savedOverridesRef.current[String(assignmentObj.id)];
    }

    const removeFromState = () => {
      setAssignments((prev) => prev.filter((a) => String(a.id) !== String(assignmentObj.id)));
      if (currentView === 'detail') {
        setCurrentView('list');
        setSelectedAssignment(null);
      }
      notifyDashboardChange();
      showToast(`Deleted "${title}".`);
    };

    if (assignmentObj.id != null) {
      fetch(withTenantQuery(`${API_BASE}/assignments/${assignmentObj.id}`), {
        method: 'DELETE'
      })
        .then(() => removeFromState())
        .catch(() => removeFromState());
    } else {
      removeFromState();
    }
  };

  const handleDeleteAssignment = (assignmentObj) => {
    if (!assignmentObj) return;
    setOpenMenuId(null);
    const title = assignmentObj.title || 'this assignment';
    setConfirmModal({
      title: 'Delete Assignment',
      message: `Are you sure you want to delete "${title}"?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        setConfirmModal(null);
        executeDeleteAssignment(assignmentObj);
      }
    });
  };

  const handleCopyAssignment = (assignmentObj) => {
    if (!assignmentObj) return;
    setOpenMenuId(null);
    const maxPts = parseFloat(assignmentObj.value);
    const resolvedMaxPts = Number.isNaN(maxPts) ? 100 : maxPts;
    const payload = {
      title: `${assignmentObj.title} (Copy)`,
      description: assignmentObj.description || '',
      category: assignmentObj.cat || syncedCategories[0]?.name || 'Homework',
      type: assignmentObj.typeFull || 'Standard',
      maxScore: resolvedMaxPts,
      pointsPossible: resolvedMaxPts,
      counts: assignmentObj.counts !== 'No',
      dateAssigned: toDateInputValue(assignmentObj.dateAssigned) || null,
      dueDate: toDateInputValue(assignmentObj.dateDue) || null,
      gradingPeriod: assignmentObj.gradingPeriodFull || syncedPeriods[0]?.name || 'Trimester 1',
      gradeScale: assignmentObj.gradeScale || 'Same as Class',
      shareOnPortals: assignmentObj.portal !== 'No',
      scores: assignmentObj.scores || {},
      scoreDetails: assignmentObj.scoreDetails || {},
      course: assignmentObj.courseId ? { id: assignmentObj.courseId } : null,
      courseName: assignmentObj.class || '',
      tenantId: resolvedTenant,
      teacherUsername: resolvedTenant
    };

    fetch(withTenantQuery(`${API_BASE}/assignments`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((created) => {
        if (created?.id != null) {
          const mapped = mapRawAssignment({ ...payload, ...created });
          setAssignments((prev) => [...prev, mapped]);
        } else {
          fetchAssignments();
        }
        notifyDashboardChange();
        showToast('Assignment copied.');
      })
      .catch((err) => console.error('Error copying assignment:', err));
  };

  const handleImportScoresFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = String(event.target?.result || '');
      const roster = getStudentsForCourseId(formData.courseId);
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      setDetailScoreRows((prev) => {
        const next = { ...prev };
        lines.forEach((line, idx) => {
          const parts = line.split(',').map((p) => p.trim());
          if (parts.length < 2) return;
          const [key, scoreVal] = parts;
          if (Number.isNaN(Number(scoreVal))) return;
          const matched = roster.find(
            (st, rIdx) =>
              String(st.id ?? rIdx) === key ||
              getStudentDisplayName(st).toLowerCase() === key.toLowerCase()
          );
          const targetId = matched ? String(matched.id ?? roster.indexOf(matched)) : String(roster[idx]?.id ?? idx);
          next[targetId] = {
            status: 'Completed On-time',
            submitted: '',
            bonus: '',
            penalty: '',
            counts: true,
            comments: '',
            ...(next[targetId] || {}),
            rawScore: String(Number(scoreVal))
          };
        });
        return next;
      });
      setDetailSubTab('Student Scores');
      showToast('Scores imported.');
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const renderStudentScoresTable = (courseId, maxPtsValue, rowsState, setRowsState, categoryName = '') => {
    const roster = getStudentsForCourseId(courseId);
    const maxPts = parseFloat(maxPtsValue) || 100;

    const updateRow = (sid, field, value) => {
      setRowsState((prev) => ({
        ...prev,
        [sid]: {
          status: 'Completed On-time',
          submitted: '',
          rawScore: '',
          bonus: '',
          penalty: '',
          counts: true,
          comments: '',
          ...(prev[sid] || {}),
          [field]: value
        }
      }));
    };

    const totals = roster
      .map((st, idx) => {
        const sid = String(st.id ?? idx);
        const row = rowsState[sid];
        if (row && row.counts === false) return null;
        const total = computeRowTotalScore(row);
        return total !== null && !Number.isNaN(total) ? total : null;
      })
      .filter((v) => v !== null);

    const percentages = totals.map((val) => {
      const pct = calculateWeightedGradePercentage(
        [{ category: categoryName, earned: val, possible: maxPts }],
        categoriesSection
      );
      return pct !== null ? pct : (val / maxPts) * 100;
    });

    const maxScore = totals.length ? Math.max(...totals) : null;
    const minScore = totals.length ? Math.min(...totals) : null;
    const meanScore = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null;
    const medianScore = computeMedian(totals);

    const renderStat = (val) => {
      if (val === null || val === undefined || Number.isNaN(Number(val))) {
        return <span style={{ color: '#9CA3AF' }}>—</span>;
      }
      const weightedPct = calculateWeightedGradePercentage(
        [{ category: categoryName, earned: Number(val), possible: maxPts }],
        categoriesSection
      );
      const pct = weightedPct !== null ? weightedPct : (Number(val) / maxPts) * 100;
      return (
        <span style={{ display: 'inline-flex', gap: '12px', color: '#374151', fontSize: '0.84rem' }}>
          <span>{Number(val).toFixed(2)}</span>
          <span>{pct.toFixed(2)}%</span>
          <strong>{scoreToLetterGrade(pct)}</strong>
        </span>
      );
    };

    const avgWeightedPct = percentages.length
      ? percentages.reduce((a, b) => a + b, 0) / percentages.length
      : null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto', backgroundColor: '#FFFFFF' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                <th style={{ padding: '10px 12px', fontWeight: '600' }}>Student</th>
                <th style={{ padding: '10px 10px', fontWeight: '600' }}>Status</th>
                <th style={{ padding: '10px 10px', fontWeight: '600' }}>Submitted</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '96px' }}>Raw Score</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '82px' }}>Bonus</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '82px' }}>Penalty</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '92px' }}>Total Score</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '125px' }}>Grade</th>
                <th style={{ padding: '10px 10px', fontWeight: '600', width: '74px' }}>Counts</th>
                <th style={{ padding: '10px 12px', fontWeight: '600', width: '170px' }}>Comments</th>
              </tr>
            </thead>
            <tbody>
              {roster.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ padding: '20px', color: '#52606D', fontStyle: 'italic' }}>
                    No students found.
                  </td>
                </tr>
              ) : (
                roster.map((st, idx) => {
                  const sid = String(st.id ?? idx);
                  const row = rowsState[sid] || {
                    status: 'Completed On-time',
                    submitted: '',
                    rawScore: '',
                    bonus: '',
                    penalty: '',
                    counts: true,
                    comments: ''
                  };
                  const totalVal = computeRowTotalScore(row);
                  const pctVal =
                    totalVal !== null && !Number.isNaN(totalVal)
                      ? calculateWeightedGradePercentage(
                          [{ category: categoryName, earned: totalVal, possible: maxPts }],
                          categoriesSection
                        ) ?? (totalVal / maxPts) * 100
                      : null;

                  return (
                    <tr key={sid} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                      <td style={{ padding: '9px 12px', fontWeight: '500', whiteSpace: 'nowrap' }}>
                        {getStudentDisplayName(st)}
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <select
                          value={row.status}
                          onChange={(e) => updateRow(sid, 'status', e.target.value)}
                          style={{ padding: '5px 8px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.82rem', backgroundColor: '#FFFFFF' }}
                        >
                          <option value="Completed On-time">Completed On-time</option>
                          <option value="Late">Late</option>
                          <option value="Missing">Missing</option>
                          <option value="Excused">Excused</option>
                        </select>
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <input
                            type="date"
                            value={toDateInputValue(row.submitted)}
                            onChange={(e) => updateRow(sid, 'submitted', e.target.value)}
                            style={{ padding: '5px 7px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.82rem', color: '#1F2933' }}
                          />
                          {row.submitted && (
                            <X
                              size={13}
                              onClick={() => updateRow(sid, 'submitted', '')}
                              style={{ cursor: 'pointer', color: '#52606D' }}
                            />
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <input
                          type="number"
                          step="any"
                          value={row.rawScore}
                          onChange={(e) => updateRow(sid, 'rawScore', e.target.value)}
                          style={{ width: '80px', padding: '5px 7px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.84rem', color: '#B81D24', fontWeight: '600' }}
                        />
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <input
                          type="number"
                          step="any"
                          value={row.bonus}
                          onChange={(e) => updateRow(sid, 'bonus', e.target.value)}
                          style={{ width: '68px', padding: '5px 7px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.84rem' }}
                        />
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <input
                          type="number"
                          step="any"
                          value={row.penalty}
                          onChange={(e) => updateRow(sid, 'penalty', e.target.value)}
                          style={{ width: '68px', padding: '5px 7px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.84rem' }}
                        />
                      </td>
                      <td style={{ padding: '8px 10px', fontWeight: '500' }}>
                        {totalVal !== null ? totalVal.toFixed(2) : ''}
                      </td>
                      <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                        {pctVal !== null ? (
                          <span>
                            {pctVal.toFixed(2)}% <strong>{scoreToLetterGrade(pctVal)}</strong>
                          </span>
                        ) : (
                          ''
                        )}
                      </td>
                      <td style={{ padding: '8px 10px' }}>
                        <span
                          onClick={() => updateRow(sid, 'counts', !row.counts)}
                          style={{ color: row.counts ? '#2E5A36' : '#B81D24', fontWeight: '600', cursor: 'pointer', fontSize: '0.83rem' }}
                        >
                          {row.counts ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <input
                          type="text"
                          value={row.comments}
                          onChange={(e) => updateRow(sid, 'comments', e.target.value)}
                          style={{ width: '100%', padding: '5px 8px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.82rem', boxSizing: 'border-box' }}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto', backgroundColor: '#FFFFFF' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#334E68' }}>
                <th style={{ padding: '8px 14px', width: '140px' }}></th>
                <th style={{ padding: '8px 14px', fontWeight: '600' }}>Max Score</th>
                <th style={{ padding: '8px 14px', fontWeight: '600' }}>Min Score</th>
                <th style={{ padding: '8px 14px', fontWeight: '600' }}>Mean Score</th>
                <th style={{ padding: '8px 14px', fontWeight: '600' }}>Median Score</th>
                <th style={{ padding: '8px 14px', fontWeight: '600' }}>Weighted Avg</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: '10px 14px', fontWeight: '600', color: '#1F2933' }}>Overall</td>
                <td style={{ padding: '10px 14px' }}>{renderStat(maxScore)}</td>
                <td style={{ padding: '10px 14px' }}>{renderStat(minScore)}</td>
                <td style={{ padding: '10px 14px' }}>{renderStat(meanScore)}</td>
                <td style={{ padding: '10px 14px' }}>{renderStat(medianScore)}</td>
                <td style={{ padding: '10px 14px' }}>
                  {avgWeightedPct !== null ? (
                    <span>
                      {avgWeightedPct.toFixed(2)}% <strong>{scoreToLetterGrade(avgWeightedPct)}</strong>
                    </span>
                  ) : (
                    <span style={{ color: '#9CA3AF' }}>—</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <div style={{ padding: '9px 14px', backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', fontWeight: '600', fontSize: '0.85rem', color: '#1F2933' }}>
            Student Uploads
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
            <tbody>
              {roster.length === 0 ? (
                <tr>
                  <td style={{ padding: '12px 14px', color: '#52606D', fontStyle: 'italic' }}>No student uploads.</td>
                </tr>
              ) : (
                roster.map((st, idx) => (
                  <tr key={st.id ?? idx} style={{ borderBottom: '1px solid #FAF8F6' }}>
                    <td style={{ padding: '9px 14px', width: '220px', color: '#1F2933' }}>
                      {getStudentDisplayName(st)}
                    </td>
                    <td style={{ padding: '9px 14px', color: '#52606D' }}></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const filteredAssignments = assignments.filter((item) => {
    if (deletedIdsRef.current.has(String(item.id))) return false;
    const classMatch = selectedClass === 'All Classes' || item.class === selectedClass;
    const periodMatch =
      selectedGradingPeriod === 'All Grading Periods' ||
      item.grdPrd === selectedGradingPeriod ||
      item.gradingPeriodFull === selectedGradingPeriod;
    const catMatch = selectedCategory === 'All Categories' || item.cat === selectedCategory;
    const searchMatch = (item.title || '').toLowerCase().includes(searchTerm.toLowerCase());
    return classMatch && periodMatch && catMatch && searchMatch;
  });

  const currentDetailIndex = selectedAssignment
    ? filteredAssignments.findIndex((a) => String(a.id) === String(selectedAssignment.id))
    : -1;

  return (
    <div style={{ backgroundColor: '#FAF8F6', minHeight: 'calc(100vh - 120px)', position: 'relative' }}>
      <input
        ref={importFileInputRef}
        type="file"
        accept=".csv,.txt"
        onChange={handleImportScoresFile}
        style={{ display: 'none' }}
      />

      {currentView === 'list' && (
        <div style={{ padding: '20px 30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                style={{ padding: '6px 12px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.85rem', background: '#FFFFFF', color: '#1F2933' }}
              >
                <option value="All Classes">All Classes</option>
                {classesList.map((c) => (
                  <option key={c.id} value={c.title || c.name}>
                    {c.title || c.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedGradingPeriod}
                onChange={(e) => setSelectedGradingPeriod(e.target.value)}
                style={{ padding: '6px 12px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.85rem', background: '#FFFFFF', color: '#1F2933' }}
              >
                <option value="All Grading Periods">All Grading Periods</option>
                {syncedPeriods.map((gp) => (
                  <option key={gp.id} value={gp.abbr}>
                    {gp.abbr} ({gp.name})
                  </option>
                ))}
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{ padding: '6px 12px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.85rem', background: '#FFFFFF', color: '#1F2933' }}
              >
                <option value="All Categories">All Categories</option>
                {syncedCategories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={14} style={{ position: 'absolute', left: '8px', color: '#52606D' }} />
                <input
                  type="text"
                  placeholder="Search assignments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ padding: '6px 8px 6px 28px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.85rem', width: '220px', background: '#FFFFFF', color: '#1F2933' }}
                />
                {searchTerm && (
                  <X size={14} onClick={() => setSearchTerm('')} style={{ position: 'absolute', right: '8px', cursor: 'pointer', color: '#52606D' }} />
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  resetNewAssignmentForm();
                  setCurrentView('create');
                }}
                style={{
                  backgroundColor: '#F26D3D',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 14px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  boxShadow: '0 2px 6px rgba(242, 109, 61, 0.25)'
                }}
              >
                <Plus size={16} /> New Assignment
              </button>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '8px', border: '1px solid #E6DFD8', borderTop: '3px solid #F7B733', overflow: 'visible' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Assignment</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Grd Prd</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Due</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Type</th>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Class</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Cat</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Value</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Counts</th>
                  <th style={{ padding: '10px 10px', fontWeight: '600' }}>Portal</th>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Avg Grade</th>
                  <th style={{ padding: '10px 10px', textAlign: 'center', width: '56px' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan="11" style={{ textAlign: 'center', padding: '40px', color: '#52606D', fontStyle: 'italic' }}>
                      No assignments found in database. Click &quot;New Assignment&quot; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((item, idx) => {
                    const rowKey = item.id ?? idx;
                    return (
                      <tr key={rowKey} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                        <td
                          onClick={() => openAssignmentDetail(item, 'Assignment Definition')}
                          style={{ padding: '10px 15px', color: '#B81D24', cursor: 'pointer', fontWeight: '600' }}
                        >
                          {item.title}
                        </td>
                        <td style={{ padding: '10px 10px' }}>{item.grdPrd}</td>
                        <td style={{ padding: '10px 10px' }}>{item.dateDue}</td>
                        <td style={{ padding: '10px 10px' }}>{item.type}</td>
                        <td style={{ padding: '10px 15px' }}>{item.class}</td>
                        <td style={{ padding: '10px 10px' }}>{item.cat}</td>
                        <td style={{ padding: '10px 10px' }}>{Number(item.value || 0).toFixed(2)}</td>
                        <td style={{ padding: '10px 10px', color: item.counts === 'No' ? '#B81D24' : '#2E5A36', fontWeight: '600' }}>{item.counts}</td>
                        <td style={{ padding: '10px 10px' }}>{item.portal}</td>
                        <td style={{ padding: '10px 15px' }}>{computeAssignmentAvgPct(item)}</td>
                        <td
                          className="assignment-menu-wrap"
                          style={{ padding: '10px 10px', textAlign: 'center', color: '#52606D', position: 'relative' }}
                        >
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === rowKey ? null : rowKey);
                            }}
                            style={{ cursor: 'pointer', letterSpacing: '2px', fontWeight: 'bold', padding: '4px 6px' }}
                          >
                            •••
                          </span>

                          {openMenuId === rowKey && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                position: 'absolute',
                                right: '14px',
                                top: '34px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E6DFD8',
                                borderRadius: '6px',
                                boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
                                minWidth: '175px',
                                zIndex: 60,
                                textAlign: 'left',
                                overflow: 'hidden'
                              }}
                            >
                              <div
                                onClick={() => openAssignmentDetail(item, 'Student Scores')}
                                style={{ padding: '9px 14px', fontSize: '0.85rem', color: '#1F2933', cursor: 'pointer' }}
                              >
                                Edit / Enter Scores
                              </div>
                              <div
                                onClick={() => handleCopyAssignment(item)}
                                style={{ padding: '9px 14px', fontSize: '0.85rem', color: '#1F2933', cursor: 'pointer' }}
                              >
                                Copy
                              </div>
                              <div
                                onClick={() => handleDeleteAssignment(item)}
                                style={{ padding: '9px 14px', fontSize: '0.85rem', color: '#B81D24', fontWeight: '600', cursor: 'pointer' }}
                              >
                                Delete
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <div style={{ padding: '10px 15px', backgroundColor: '#FFFFFF', borderTop: '1px solid #E6DFD8', fontSize: '0.8rem', color: '#52606D', fontWeight: 'bold' }}>
              ITEMS: {filteredAssignments.length}
            </div>
          </div>
        </div>
      )}

      {currentView === 'create' && (
        <div style={{ padding: '18px 30px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2 style={{ fontSize: '1.15rem', color: '#1F2933', fontWeight: '600', margin: 0 }}>Create Assignment</h2>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => handleCreateAssignment(true)}
                style={{ backgroundColor: '#FFF5F0', color: '#B81D24', border: '1px solid #F26D3D', padding: '6px 14px', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: '600' }}
              >
                Save and Add Another
              </button>
              <button
                type="button"
                onClick={() => handleCreateAssignment(false)}
                style={{ backgroundColor: '#F26D3D', color: '#FFFFFF', border: 'none', padding: '7px 18px', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer', fontWeight: '600' }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('list')}
                style={{ backgroundColor: '#FFFFFF', color: '#334E68', border: '1px solid #E6DFD8', padding: '6px 16px', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <HelpCircle size={18} style={{ color: '#F26D3D', cursor: 'pointer', marginLeft: '4px' }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '25px', borderBottom: '1px solid #E6DFD8', marginBottom: '20px', fontSize: '0.9rem' }}>
            {['Assignment Definition', 'Supplemental Info', 'Student Scores'].map((tab) => (
              <span
                key={tab}
                onClick={() => setCreateSubTab(tab)}
                style={{
                  paddingBottom: '8px',
                  cursor: 'pointer',
                  fontWeight: createSubTab === tab ? '600' : 'normal',
                  color: createSubTab === tab ? '#B81D24' : '#52606D',
                  borderBottom: createSubTab === tab ? '2px solid #F26D3D' : 'none',
                  marginBottom: '-1px'
                }}
              >
                {tab}
              </span>
            ))}
          </div>

          {createSubTab === 'Assignment Definition' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '950px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Assignment Title</label>
                <input
                  type="text"
                  value={newAssignmentData.title}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, title: e.target.value })}
                  style={{ padding: '7px 10px', border: '1px solid #F26D3D', borderRadius: '6px', background: '#FFF5F0', outline: 'none', fontSize: '0.9rem', width: '100%', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'start', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68', paddingTop: '6px' }}>Description</label>
                <textarea
                  rows="2"
                  value={newAssignmentData.description}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, description: e.target.value })}
                  style={{ padding: '7px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.9rem', width: '100%', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Class</label>
                <select
                  value={newAssignmentData.courseId}
                  onChange={(e) => {
                    const nextCourseId = e.target.value;
                    setNewAssignmentData({ ...newAssignmentData, courseId: nextCourseId });
                    setCreateScoreRows(buildInitialRows(nextCourseId, {}, createScoreRows));
                  }}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', background: '#FFFFFF', outline: 'none', fontSize: '0.85rem', width: '240px' }}
                >
                  <option value="">Select a Class</option>
                  {classesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Category</label>
                <select
                  value={newAssignmentData.category}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, category: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', background: '#FFFFFF', outline: 'none', fontSize: '0.85rem', width: '240px', color: newAssignmentData.category === 'Select a Category' ? '#52606D' : '#1F2933' }}
                >
                  <option value="Select a Category">Select a Category</option>
                  {syncedCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Type</label>
                <select
                  value={newAssignmentData.type}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, type: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', background: '#FFFFFF', outline: 'none', fontSize: '0.85rem', width: '240px' }}
                >
                  <option value="Standard">Standard</option>
                  <option value="Extra Credit">Extra Credit</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Value (Points)</label>
                <input
                  type="text"
                  value={newAssignmentData.maxScore}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, maxScore: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.85rem', width: '120px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Counts?</label>
                <span
                  onClick={() => setNewAssignmentData({ ...newAssignmentData, counts: !newAssignmentData.counts })}
                  style={{ color: newAssignmentData.counts ? '#2E5A36' : '#B81D24', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', fontWeight: '600', width: 'fit-content' }}
                >
                  {newAssignmentData.counts ? 'Yes' : 'No'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Date Assigned</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="date"
                    value={toDateInputValue(newAssignmentData.dateAssigned)}
                    onChange={(e) => setNewAssignmentData({ ...newAssignmentData, dateAssigned: e.target.value })}
                    style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.85rem', width: '210px', color: '#1F2933' }}
                  />
                  {newAssignmentData.dateAssigned && (
                    <X size={14} onClick={() => setNewAssignmentData({ ...newAssignmentData, dateAssigned: '' })} style={{ cursor: 'pointer', color: '#52606D' }} />
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Date Due</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="date"
                    value={toDateInputValue(newAssignmentData.dueDate)}
                    onChange={(e) => setNewAssignmentData({ ...newAssignmentData, dueDate: e.target.value })}
                    style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.85rem', width: '210px', color: '#1F2933' }}
                  />
                  {newAssignmentData.dueDate && (
                    <X size={14} onClick={() => setNewAssignmentData({ ...newAssignmentData, dueDate: '' })} style={{ cursor: 'pointer', color: '#52606D' }} />
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Grading Period</label>
                <select
                  value={newAssignmentData.gradingPeriod}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, gradingPeriod: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', background: '#FFFFFF', outline: 'none', fontSize: '0.85rem', width: '240px' }}
                >
                  {syncedPeriods.map((gp) => (
                    <option key={gp.id} value={gp.name}>
                      {gp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Grade Scale</label>
                <select
                  value={newAssignmentData.gradeScale}
                  onChange={(e) => setNewAssignmentData({ ...newAssignmentData, gradeScale: e.target.value })}
                  style={{ padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', background: '#FFFFFF', outline: 'none', fontSize: '0.85rem', width: '240px' }}
                >
                  <option value="Same as Class">Same as Class</option>
                  <option value="Percents Only">Percents Only</option>
                  <option value="Letter Grades Only">Letter Grades Only</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', paddingBottom: '10px' }}>
                <label style={{ fontSize: '0.85rem', color: '#334E68' }}>Share On Portals?</label>
                <span
                  onClick={() => setNewAssignmentData({ ...newAssignmentData, shareOnPortals: !newAssignmentData.shareOnPortals })}
                  style={{ color: newAssignmentData.shareOnPortals ? '#2E5A36' : '#B81D24', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', fontWeight: '600', width: 'fit-content' }}
                >
                  {newAssignmentData.shareOnPortals ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          )}

          {createSubTab === 'Supplemental Info' && (
            <div style={{ padding: '20px', maxWidth: '720px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '600', color: '#334E68', marginBottom: '8px' }}>
                Supplemental Information
              </label>
              <textarea
                rows="5"
                placeholder="Add instructions or notes..."
                style={{ width: '100%', padding: '10px', border: '1px solid #E6DFD8', borderRadius: '6px', fontSize: '0.9rem' }}
              />
            </div>
          )}

          {createSubTab === 'Student Scores' &&
            renderStudentScoresTable(
              newAssignmentData.courseId,
              newAssignmentData.maxScore,
              createScoreRows,
              setCreateScoreRows,
              newAssignmentData.category === 'Select a Category' ? '' : newAssignmentData.category
            )}
        </div>
      )}

      {currentView === 'detail' && (
        <div style={{ padding: '14px 30px 28px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E6DFD8', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '25px', fontSize: '0.9rem' }}>
              {['Assignment Definition', 'Supplemental Info', 'Student Scores', 'Student Uploads'].map((tab) => (
                <span
                  key={tab}
                  onClick={() => setDetailSubTab(tab)}
                  style={{
                    paddingBottom: '10px',
                    cursor: 'pointer',
                    fontWeight: detailSubTab === tab ? '600' : '500',
                    color: detailSubTab === tab ? '#B81D24' : '#52606D',
                    borderBottom: detailSubTab === tab ? '2px solid #F26D3D' : '2px solid transparent',
                    marginBottom: '-1px'
                  }}
                >
                  {tab}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', paddingBottom: '8px' }}>
              <button
                type="button"
                onClick={() => importFileInputRef.current?.click()}
                style={{ backgroundColor: '#FFFFFF', color: '#334E68', border: '1px solid #E6DFD8', padding: '5px 12px', borderRadius: '6px', fontSize: '0.82rem', cursor: 'pointer', fontWeight: '500' }}
              >
                Import Scores
              </button>
              <button
                type="button"
                onClick={() => handleCopyAssignment(selectedAssignment)}
                style={{ backgroundColor: '#FFFFFF', color: '#334E68', border: '1px solid #E6DFD8', padding: '5px 12px', borderRadius: '6px', fontSize: '0.82rem', cursor: 'pointer', fontWeight: '500' }}
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => handleDeleteAssignment(selectedAssignment)}
                style={{ backgroundColor: '#FFFFFF', color: '#B81D24', border: '1px solid #E6DFD8', padding: '5px 12px', borderRadius: '6px', fontSize: '0.82rem', cursor: 'pointer', fontWeight: '600' }}
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => handleUpdateAssignment(false)}
                style={{ backgroundColor: '#F26D3D', color: '#FFFFFF', border: 'none', padding: '6px 16px', borderRadius: '6px', fontSize: '0.82rem', cursor: 'pointer', fontWeight: '600' }}
              >
                Done
              </button>
              <div style={{ display: 'flex', gap: '8px', marginLeft: '8px', color: '#52606D', alignItems: 'center' }}>
                <ArrowLeft
                  size={16}
                  style={{ cursor: currentDetailIndex > 0 ? 'pointer' : 'default', opacity: currentDetailIndex > 0 ? 1 : 0.4 }}
                  onClick={() => {
                    if (currentDetailIndex > 0) {
                      openAssignmentDetail(filteredAssignments[currentDetailIndex - 1], detailSubTab);
                    }
                  }}
                />
                <ArrowRight
                  size={16}
                  style={{
                    cursor: currentDetailIndex >= 0 && currentDetailIndex < filteredAssignments.length - 1 ? 'pointer' : 'default',
                    opacity: currentDetailIndex >= 0 && currentDetailIndex < filteredAssignments.length - 1 ? 1 : 0.4
                  }}
                  onClick={() => {
                    if (currentDetailIndex >= 0 && currentDetailIndex < filteredAssignments.length - 1) {
                      openAssignmentDetail(filteredAssignments[currentDetailIndex + 1], detailSubTab);
                    }
                  }}
                />
              </div>
            </div>
          </div>

          {detailSubTab === 'Assignment Definition' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '1050px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Assignment Title</label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{ width: '100%', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.9rem', fontWeight: '700', color: '#1F2933', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'start', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem', paddingTop: '6px' }}>Description</label>
                <textarea
                  rows="2"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.88rem', color: '#1F2933', resize: 'vertical', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Class</label>
                <select
                  value={formData.courseId || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const picked = classesList.find((c) => String(c.id) === String(nextId));
                    setFormData({
                      ...formData,
                      courseId: nextId,
                      class: picked ? picked.title || picked.name : formData.class
                    });
                  }}
                  style={{ width: '240px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', backgroundColor: '#FFFFFF', fontSize: '0.88rem', color: '#1F2933' }}
                >
                  {classesList.length > 0 ? (
                    classesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title || c.name}
                      </option>
                    ))
                  ) : (
                    <option value="">{formData.class || 'Select a Class'}</option>
                  )}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Category</label>
                <select
                  value={formData.cat || syncedCategories[0]?.name || 'Homework'}
                  onChange={(e) => setFormData({ ...formData, cat: e.target.value })}
                  style={{ width: '240px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', backgroundColor: '#FFFFFF', fontSize: '0.88rem', color: '#1F2933' }}
                >
                  {syncedCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Type</label>
                <select
                  value={formData.typeFull || 'Standard'}
                  onChange={(e) => setFormData({ ...formData, typeFull: e.target.value })}
                  style={{ width: '240px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', backgroundColor: '#FFFFFF', fontSize: '0.88rem', color: '#1F2933' }}
                >
                  <option value="Standard">Standard</option>
                  <option value="Extra Credit">Extra Credit</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Value (Points)</label>
                <input
                  type="text"
                  value={formData.value ?? 100}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  style={{ width: '120px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', outline: 'none', fontSize: '0.88rem', color: '#1F2933' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Counts?</label>
                <span
                  onClick={() => setFormData({ ...formData, counts: formData.counts === 'No' ? 'Yes' : 'No' })}
                  style={{ color: formData.counts === 'No' ? '#B81D24' : '#2E5A36', fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', width: 'fit-content' }}
                >
                  {formData.counts || 'Yes'}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Date Assigned</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="date"
                    value={toDateInputValue(formData.dateAssigned)}
                    onChange={(e) => setFormData({ ...formData, dateAssigned: e.target.value })}
                    style={{
                      width: '210px',
                      padding: '6px 10px',
                      border: '1px solid #E6DFD8',
                      borderRadius: '6px',
                      outline: 'none',
                      fontSize: '0.88rem',
                      color: '#1F2933',
                      backgroundColor: '#FFFFFF'
                    }}
                  />
                  {formData.dateAssigned && (
                    <X size={14} onClick={() => setFormData({ ...formData, dateAssigned: '' })} style={{ cursor: 'pointer', color: '#52606D' }} />
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Date Due</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <input
                    type="date"
                    value={toDateInputValue(formData.dateDue)}
                    onChange={(e) => setFormData({ ...formData, dateDue: e.target.value })}
                    style={{
                      width: '210px',
                      padding: '6px 10px',
                      border: '1px solid #E6DFD8',
                      borderRadius: '6px',
                      outline: 'none',
                      fontSize: '0.88rem',
                      color: '#1F2933',
                      backgroundColor: '#FFFFFF'
                    }}
                  />
                  {formData.dateDue && (
                    <X size={14} onClick={() => setFormData({ ...formData, dateDue: '' })} style={{ cursor: 'pointer', color: '#52606D' }} />
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Grading Period</label>
                <select
                  value={formData.gradingPeriodFull || syncedPeriods[0]?.name || 'Trimester 1'}
                  onChange={(e) => setFormData({ ...formData, gradingPeriodFull: e.target.value })}
                  style={{ width: '240px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', backgroundColor: '#FFFFFF', fontSize: '0.88rem', color: '#1F2933' }}
                >
                  {syncedPeriods.map((gp) => (
                    <option key={gp.id} value={gp.name}>
                      {gp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', borderBottom: '1px solid #FAF8F6', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Grade Scale</label>
                <select
                  value={formData.gradeScale || 'Same as Class'}
                  onChange={(e) => setFormData({ ...formData, gradeScale: e.target.value })}
                  style={{ width: '240px', padding: '6px 10px', border: '1px solid #E6DFD8', borderRadius: '6px', backgroundColor: '#FFFFFF', fontSize: '0.88rem', color: '#1F2933' }}
                >
                  <option value="Same as Class">Same as Class</option>
                  <option value="Percents Only">Percents Only</option>
                  <option value="Letter Grades Only">Letter Grades Only</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', alignItems: 'center', paddingBottom: '10px' }}>
                <label style={{ color: '#334E68', fontSize: '0.85rem' }}>Share On Portals?</label>
                <span
                  onClick={() => setFormData({ ...formData, portal: formData.portal === 'No' ? 'Yes' : 'No' })}
                  style={{ color: formData.portal === 'No' ? '#B81D24' : '#2E5A36', fontWeight: '600', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', width: 'fit-content' }}
                >
                  {formData.portal || 'Yes'}
                </span>
              </div>
            </div>
          )}

          {detailSubTab === 'Student Scores' &&
            renderStudentScoresTable(
              formData.courseId,
              formData.value,
              detailScoreRows,
              setDetailScoreRows,
              formData.cat || ''
            )}

          {detailSubTab !== 'Assignment Definition' && detailSubTab !== 'Student Scores' && (
            <div style={{ padding: '24px', color: '#52606D' }}>
              {detailSubTab} view ready to be configured.
            </div>
          )}
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: '#2E5A36',
            color: '#FFFFFF',
            padding: '12px 18px',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            fontWeight: '600',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span>✅ {toastMessage}</span>
          <X
            size={15}
            onClick={() => setToastMessage(null)}
            style={{ cursor: 'pointer', opacity: 0.9 }}
          />
        </div>
      )}

      {confirmModal && (
        <div
          onClick={() => setConfirmModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(31, 41, 51, 0.45)',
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
              border: '1px solid #E6DFD8',
              borderTop: '4px solid #B81D24',
              borderRadius: '10px',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.18)',
              width: '100%',
              maxWidth: '400px',
              padding: '20px 24px',
              color: '#1F2933'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600', color: '#B81D24' }}>
                {confirmModal.title || 'Confirm Action'}
              </h4>
              <X
                size={16}
                onClick={() => setConfirmModal(null)}
                style={{ cursor: 'pointer', color: '#52606D' }}
              />
            </div>

            <p style={{ margin: '0 0 20px 0', fontSize: '0.9rem', color: '#334E68', lineHeight: 1.45 }}>
              {confirmModal.message}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#334E68',
                  border: '1px solid #E6DFD8',
                  padding: '7px 16px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: '500',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={confirmModal.onConfirm}
                style={{
                  backgroundColor: '#B81D24',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 18px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(184, 29, 36, 0.25)'
                }}
              >
                {confirmModal.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {noticeModal && (
        <div
          onClick={closeNoticeModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(31, 41, 51, 0.45)',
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
              border: '1px solid #E6DFD8',
              borderTop: '4px solid #F26D3D',
              borderRadius: '10px',
              boxShadow: '0 12px 30px rgba(0, 0, 0, 0.18)',
              width: '100%',
              maxWidth: '400px',
              padding: '20px 24px',
              color: '#1F2933'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600', color: '#B81D24' }}>
                {noticeModal.title || 'Hibiscus Notice'}
              </h4>
              <X
                size={16}
                onClick={closeNoticeModal}
                style={{ cursor: 'pointer', color: '#52606D' }}
              />
            </div>

            <p style={{ margin: '0 0 18px 0', fontSize: '0.9rem', color: '#334E68', lineHeight: 1.45 }}>
              {noticeModal.message}
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                autoFocus
                onClick={closeNoticeModal}
                style={{
                  backgroundColor: '#F26D3D',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 20px',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(242, 109, 61, 0.25)'
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}