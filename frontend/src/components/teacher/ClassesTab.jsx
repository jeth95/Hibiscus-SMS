import React, { useState, useEffect, useCallback, useRef } from "react";
import AddClassesPanel from "./AddClassesPanel";
import {
  Search,
  X,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Printer,
  Download,
  MoreVertical,
  Copy,
  Mail,
  Wifi,
} from "lucide-react";
import {
  getClassFlags,
  calculateClassGradePercentage,
  filterCoursesForPortal,
  filterCoursesForReports,
} from "../shared/classGradeRules";
import { loadGradebookOptions } from "./options/gradebookOptionsStore";

const API_BASE = "http://localhost:8080/api";
const COURSE_OVERRIDES_STORAGE_KEY = "hibiscus_course_rule_overrides_v1";

const toDateInputValue = (val) => {
  if (!val) return "";
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(str)) return str.replace(/\./g, "-");
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})[T\s]/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const dd = String(parsed.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  return "";
};

const normalizeGradingPeriodShort = (gp) => {
  if (gp === "Trimester 2" || gp === "T2") return "T2";
  if (gp === "Trimester 3" || gp === "T3") return "T3";
  return "T1";
};

const normalizeGradingPeriodFull = (gp) => {
  if (gp === "T2" || gp === "Trimester 2") return "Trimester 2";
  if (gp === "T3" || gp === "Trimester 3") return "Trimester 3";
  return "Trimester 1";
};

export default function ClassesTab({
  teacherUsername,
  tenantId,
  tabResetKey = 0,
}) {
  const [courses, setCourses] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  // Views: 'list' | 'add' | 'copy' | 'detail' | 'roster' | 'create-assignment' | 'enter-scores' | 'assignment-detail'
  const [currentView, setCurrentView] = useState("list");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [classSubView, setClassSubView] = useState("Overview");

  const [classAssignmentsPeriodFilter, setClassAssignmentsPeriodFilter] =
    useState("All Grading Periods");
  const [classAssignmentsCategoryFilter, setClassAssignmentsCategoryFilter] =
    useState("All Categories");
  const [classAssignmentsSearch, setClassAssignmentsSearch] = useState("");
  const [openClassAssignmentMenuKey, setOpenClassAssignmentMenuKey] =
    useState(null);

  const [openMenuCourseId, setOpenMenuCourseId] = useState(null);
  const [rosterStudentFilter, setRosterStudentFilter] =
    useState("Assigned Only");
  const [rosterGradeFilter, setRosterGradeFilter] =
    useState("All Grade Levels");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [isSavingRoster, setIsSavingRoster] = useState(false);

  const [newClassTitle, setNewClassTitle] = useState("");
  const [newClassCredits, setNewClassCredits] = useState("1.00");
  const [newClassPeriod, setNewClassPeriod] = useState("1");
  const [newClassRoom, setNewClassRoom] = useState("");
  const [newClassDescription, setNewClassDescription] = useState("");

  const [courseNumber, setCourseNumber] = useState("");
  const [courseSection, setCourseSection] = useState("");
  const [courseSubject, setCourseSubject] = useState("");
  const [courseCredits, setCourseCredits] = useState("1.00");
  const [courseGradeLevel, setCourseGradeLevel] = useState("Unspecified");
  const [courseColor, setCourseColor] = useState("#F26D3D");
  const [showOnPortals, setShowOnPortals] = useState(true);
  const [includeInGpaCalc, setIncludeInGpaCalc] = useState(true);
  const [includeOnReports, setIncludeOnReports] = useState(true);
  const [courseDescription, setCourseDescription] = useState("");
  const [gradeScale, setGradeScale] = useState("Standard Plus Minus");
  const [gradeWeighting, setGradeWeighting] = useState(true);
  const [dropScoresPolicy, setDropScoresPolicy] = useState(false);

  // Create Assignment state
  const [assignmentActiveTab, setAssignmentActiveTab] = useState(
    "Assignment Definition",
  );
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentDescription, setAssignmentDescription] = useState("");
  const [assignmentClassId, setAssignmentClassId] = useState("");
  const [assignmentCategory, setAssignmentCategory] = useState("");
  const [assignmentType, setAssignmentType] = useState("Standard");
  const [assignmentPoints, setAssignmentPoints] = useState("100.0");
  const [assignmentCounts, setAssignmentCounts] = useState(true);
  const [assignmentDateAssigned, setAssignmentDateAssigned] = useState("");
  const [assignmentDueDate, setAssignmentDueDate] = useState("");
  const [assignmentGradingPeriod, setAssignmentGradingPeriod] = useState("T1");
  const [assignmentSupplementalInfo, setAssignmentSupplementalInfo] =
    useState("");
  const [studentScoreRows, setStudentScoreRows] = useState({});
  const [isCreatingAssignment, setIsCreatingAssignment] = useState(false);

  // Full Tabbed Assignment Detail / Edit state
  const [activeDetailAssignment, setActiveDetailAssignment] = useState(null);
  const [detailSubTab, setDetailSubTab] = useState("Assignment Definition");
  const [detailFormData, setDetailFormData] = useState({});
  const [detailScoreRows, setDetailScoreRows] = useState({});
  const [isSavingDetailAssignment, setIsSavingDetailAssignment] =
    useState(false);

  // Enter / Edit Scores view state
  const [scoreAssignmentId, setScoreAssignmentId] = useState("");
  const [scoreDrafts, setScoreDrafts] = useState({});
  const [isSavingScores, setIsSavingScores] = useState(false);

  const [toastMessage, setToastMessage] = useState(null);
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const toastTimerRef = useRef(null);
  const importScoresInputRef = useRef(null);

  const loadCourseRuleOverrides = useCallback(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem(COURSE_OVERRIDES_STORAGE_KEY) || "{}",
      );
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }, []);

  const saveCourseRuleOverride = useCallback(
    (courseId, flagsObj) => {
      if (courseId === undefined || courseId === null) return;
      try {
        const current = loadCourseRuleOverrides();
        current[String(courseId)] = {
          showOnPortals: Boolean(flagsObj.showOnPortals),
          includeInGpaCalc: Boolean(flagsObj.includeInGpaCalc),
          includeOnReports: Boolean(flagsObj.includeOnReports),
          gradeWeighting: Boolean(
            flagsObj.useGradeWeighting ?? flagsObj.gradeWeighting,
          ),
          dropScoresPolicy: Boolean(flagsObj.dropScoresPolicy),
        };
        localStorage.setItem(
          COURSE_OVERRIDES_STORAGE_KEY,
          JSON.stringify(current),
        );
      } catch {
        // ignore storage errors
      }
    },
    [loadCourseRuleOverrides],
  );

  const resolveGradebookOwner = useCallback(() => {
    const explicit = teacherUsername || tenantId;
    if (explicit && String(explicit).trim()) {
      return String(explicit).trim().toLowerCase();
    }
    try {
      const saved = JSON.parse(localStorage.getItem("hibiscus_user") || "null");
      const fromStorage = saved?.username || saved?.tenantId;
      if (fromStorage && String(fromStorage).trim()) {
        return String(fromStorage).trim().toLowerCase();
      }
    } catch {
      // ignore storage parse error
    }
    return "mrwoo";
  }, [teacherUsername, tenantId]);

  const activeGradebook = resolveGradebookOwner();

  const getAssignmentCategoriesSection = useCallback(() => {
    const opts = loadGradebookOptions(activeGradebook, activeGradebook);
    return opts?.assignmentCategories || null;
  }, [activeGradebook]);

  const getEffectiveCourseFlags = useCallback(
    (course) => {
      if (!course) return getClassFlags({});
      const stored =
        course.id != null ? loadCourseRuleOverrides()[String(course.id)] : null;
      const base = {
        ...course,
        ...(stored || {}),
      };
      const isSelected =
        selectedCourse && String(selectedCourse.id) === String(course.id);
      if (!isSelected) return getClassFlags(base);
      return getClassFlags({
        ...base,
        showOnPortals,
        includeInGpaCalc,
        includeOnReports,
        gradeWeighting,
        dropScoresPolicy,
      });
    },
    [
      loadCourseRuleOverrides,
      selectedCourse,
      showOnPortals,
      includeInGpaCalc,
      includeOnReports,
      gradeWeighting,
      dropScoresPolicy,
    ],
  );

  const withGradebookQuery = useCallback(
    (url) => {
      const sep = url.includes("?") ? "&" : "?";
      return `${url}${sep}tenantId=${encodeURIComponent(activeGradebook)}&teacherUsername=${encodeURIComponent(activeGradebook)}`;
    },
    [activeGradebook],
  );

  const notifyDashboardChange = useCallback(() => {
    window.dispatchEvent(new CustomEvent("hibiscus:data-changed"));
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

  const closeNoticeModal = () => {
    const cb = noticeModal?.onClose;
    setNoticeModal(null);
    if (typeof cb === "function") cb();
  };

  const resetToClassesList = useCallback(() => {
    setCurrentView("list");
    setSelectedCourse(null);
    setActiveDetailAssignment(null);
    setOpenMenuCourseId(null);
    setOpenClassAssignmentMenuKey(null);
    setClassSubView("Overview");
  }, []);

  const normalizeList = (data, keyName = "") => {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    if (keyName && data && Array.isArray(data[keyName])) return data[keyName];
    if (data && Array.isArray(data.courses)) return data.courses;
    if (data && Array.isArray(data.students)) return data.students;
    if (data && Array.isArray(data.assignments)) return data.assignments;
    return [];
  };

  const belongsToActiveGradebook = useCallback(
    (item) => {
      const itemTenant = item?.tenantId
        ? String(item.tenantId).trim().toLowerCase()
        : "";
      const itemOwner = item?.teacherUsername
        ? String(item.teacherUsername).trim().toLowerCase()
        : "";
      const ownerValue = itemOwner || itemTenant;
      if (!ownerValue) {
        return activeGradebook === "mrwoo";
      }
      return ownerValue === activeGradebook || itemTenant === activeGradebook;
    },
    [activeGradebook],
  );

  const fetchCourses = useCallback(() => {
    const overrides = loadCourseRuleOverrides();
    fetch(withGradebookQuery(`${API_BASE}/courses`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, "courses");
        const scoped = list.filter(belongsToActiveGradebook);
        const resolvedList = (scoped.length > 0 ? scoped : list).map((c) =>
          c?.id != null && overrides[String(c.id)]
            ? { ...c, ...overrides[String(c.id)] }
            : c,
        );
        setCourses(resolvedList);
      })
      .catch((err) => console.error("Error fetching courses:", err));
  }, [withGradebookQuery, belongsToActiveGradebook, loadCourseRuleOverrides]);

  const fetchStudents = useCallback(() => {
    fetch(withGradebookQuery(`${API_BASE}/students`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, "students");
        const scoped = list.filter(belongsToActiveGradebook);
        setAllStudents(scoped.length > 0 ? scoped : list);
      })
      .catch((err) => console.error("Error fetching students:", err));
  }, [withGradebookQuery, belongsToActiveGradebook]);

  const fetchAssignments = useCallback(() => {
    fetch(withGradebookQuery(`${API_BASE}/assignments`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, "assignments");
        const scoped = list.filter(belongsToActiveGradebook);
        setAssignments(scoped.length > 0 ? scoped : list);
      })
      .catch((err) => console.error("Error fetching assignments:", err));
  }, [withGradebookQuery, belongsToActiveGradebook]);

  useEffect(() => {
    fetchCourses();
    fetchStudents();
    fetchAssignments();
  }, [fetchCourses, fetchStudents, fetchAssignments]);

  useEffect(() => {
    if (tabResetKey > 0) {
      resetToClassesList();
    }
  }, [tabResetKey, resetToClassesList]);

  useEffect(() => {
    const onTabResetEvent = (e) => {
      if (!e?.detail?.tab || e.detail.tab === "Classes") {
        resetToClassesList();
      }
    };
    window.addEventListener("hibiscus:tab-reset", onTabResetEvent);
    return () =>
      window.removeEventListener("hibiscus:tab-reset", onTabResetEvent);
  }, [resetToClassesList]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest(".course-row-menu-wrap")) {
        setOpenMenuCourseId(null);
      }
      if (!e.target.closest(".class-assignment-menu-wrap")) {
        setOpenClassAssignmentMenuKey(null);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  const getCourseTitle = (course) =>
    course?.title || course?.className || course?.name || "Unnamed Class";

  const hydrateCourseForm = (course) => {
    const overrides =
      course?.id != null ? loadCourseRuleOverrides()[String(course.id)] : null;
    const mergedCourse = { ...course, ...(overrides || {}) };
    const flags = getClassFlags(mergedCourse);
    setCourseNumber(mergedCourse?.courseNumber || "");
    setCourseSection(mergedCourse?.section || "");
    setCourseSubject(mergedCourse?.subject || "");
    setCourseCredits(
      mergedCourse?.credits !== undefined && mergedCourse?.credits !== null
        ? Number(mergedCourse.credits).toFixed(2)
        : "1.00",
    );
    setCourseGradeLevel(mergedCourse?.gradeLevel || "Unspecified");
    setCourseColor(mergedCourse?.color || "#F26D3D");
    setShowOnPortals(flags.showOnPortals);
    setIncludeInGpaCalc(flags.includeInGpaCalc);
    setIncludeOnReports(flags.includeOnReports);
    setCourseDescription(mergedCourse?.description || "");
    setGradeScale(mergedCourse?.gradeScale || "Standard Plus Minus");
    setGradeWeighting(flags.useGradeWeighting);
    setDropScoresPolicy(flags.dropScoresPolicy);
  };

  const getEnrolledStudentIds = (course) => {
    if (!course || !Array.isArray(course.students)) return [];
    return course.students
      .map((s) => (typeof s === "object" && s !== null ? s.id : s))
      .filter((id) => id != null)
      .map((id) => String(id));
  };

  const getEnrolledStudentsForCourse = useCallback(
    (course) => {
      if (!course || !Array.isArray(course.students)) return [];
      return course.students.map((s, idx) => {
        if (typeof s === "object" && s !== null) {
          const matched = allStudents.find(
            (st) => String(st.id) === String(s.id),
          );
          return { ...matched, ...s };
        }
        const matched = allStudents.find((st) => String(st.id) === String(s));
        return matched || { id: s ?? idx, name: `Student ${idx + 1}` };
      });
    },
    [allStudents],
  );

  const getStudentDisplayName = (student) => {
    if (student?.lastName && student?.firstName) {
      return `${student.lastName}, ${student.firstName}`;
    }
    return (
      student?.name || student?.firstName || student?.lastName || "Student"
    );
  };

  const getAssignmentsForCourse = useCallback(
    (course) => {
      if (!course) return [];
      const cId = course?.id;
      const cTitle = getCourseTitle(course).trim().toLowerCase();

      const matched = assignments.filter((a) => {
        const aCourseId =
          a?.course?.id ??
          a?.courseId ??
          a?.course_id ??
          a?.classId ??
          (typeof a?.course === "number" || typeof a?.course === "string"
            ? a.course
            : null);

        const candidateTitles = [
          a?.course?.title,
          a?.course?.className,
          a?.course?.name,
          a?.courseName,
          a?.className,
          a?.courseTitle,
        ]
          .filter(Boolean)
          .map((t) => String(t).trim().toLowerCase());

        const idMatches =
          cId != null &&
          aCourseId != null &&
          String(cId).trim() === String(aCourseId).trim();
        const titleMatches = cTitle && candidateTitles.includes(cTitle);

        return idMatches || titleMatches;
      });

      if (matched.length > 0) return matched;
      if (Array.isArray(course.assignments) && course.assignments.length > 0) {
        return course.assignments;
      }
      return [];
    },
    [assignments],
  );

  const buildRowsForCourse = useCallback(
    (courseObj, existingScores = {}, existingDetails = {}) => {
      const roster = courseObj
        ? getEnrolledStudentsForCourse(courseObj)
        : allStudents;
      const next = {};
      roster.forEach((st, idx) => {
        const sid = String(st.id ?? idx);
        const prev = existingDetails[sid] || {};
        const rawVal =
          existingScores[sid] !== undefined && existingScores[sid] !== null
            ? String(existingScores[sid])
            : (prev.rawScore ?? "");
        next[sid] = {
          status: prev.status || "Completed On-time",
          submitted: toDateInputValue(prev.submitted || ""),
          rawScore: rawVal,
          bonus: prev.bonus ?? "",
          penalty: prev.penalty ?? "",
          counts: prev.counts !== undefined ? Boolean(prev.counts) : true,
          comments: prev.comments ?? "",
        };
      });
      return next;
    },
    [allStudents, getEnrolledStudentsForCourse],
  );

  const formatAssignmentRowForTable = useCallback((item, fallbackCourse) => {
    const courseLabel = item.course
      ? item.course.title || item.course.name || ""
      : item.courseName ||
        item.className ||
        item.class ||
        (fallbackCourse ? getCourseTitle(fallbackCourse) : "");
    const rawGp = item.gradingPeriod || item.grdPrd || "Trimester 1";
    const rawType = item.type || "Standard";
    const maxPts = Number(
      item.maxScore !== undefined && item.maxScore !== null
        ? item.maxScore
        : (item.pointsPossible ?? item.maxPoints ?? item.value ?? 100),
    );
    const resolvedMaxPts = Number.isNaN(maxPts) ? 100 : maxPts;

    const scoresObj =
      item.scores && typeof item.scores === "object" ? item.scores : {};
    const numericScores = Object.values(scoresObj)
      .map((v) =>
        v !== null && v !== undefined && v !== "" ? Number(v) : null,
      )
      .filter((n) => n !== null && !Number.isNaN(n));

    const computedAvgPct =
      numericScores.length > 0 && resolvedMaxPts > 0
        ? `${(
            numericScores.reduce(
              (sum, n) => sum + (n / resolvedMaxPts) * 100,
              0,
            ) / numericScores.length
          ).toFixed(2)}%`
        : item.avgPct || "100.00%";

    return {
      raw: item,
      id: item.id,
      title: item.title || item.name || "",
      grdPrd: normalizeGradingPeriodShort(rawGp),
      dateDue: toDateInputValue(item.dueDate || item.dateDue || ""),
      type: rawType === "Extra Credit" || rawType === "EC" ? "EC" : "S",
      class: courseLabel,
      cat: item.category || item.cat || "Homework",
      value: resolvedMaxPts,
      counts: item.counts === false || item.counts === "No" ? "No" : "Yes",
      portal:
        item.shareOnPortals === false || item.portal === "No" ? "No" : "Yes",
      avgPct: computedAvgPct,
    };
  }, []);

  const computeCourseAveragePercent = useCallback(
    (course) => {
      const courseAssignments = getAssignmentsForCourse(course);
      const flags = getEffectiveCourseFlags(course);
      const categoriesSection = getAssignmentCategoriesSection();

      const studentItems = [];
      courseAssignments.forEach((a) => {
        if (a?.counts === false || a?.counts === "No") return;
        const maxPts =
          Number(
            a?.pointsPossible ??
              a?.maxScore ??
              a?.maxPoints ??
              a?.totalPoints ??
              100,
          ) || 100;
        const scores =
          a?.scores && typeof a.scores === "object" ? a.scores : {};
        Object.values(scores).forEach((val) => {
          if (val !== null && val !== undefined && val !== "") {
            const num = Number(val);
            if (!Number.isNaN(num)) {
              studentItems.push({
                category: a?.category || a?.cat || "Homework",
                score: num,
                maxScore: maxPts,
                percentage: (num / maxPts) * 100,
                counts: true,
              });
            }
          }
        });
      });

      if (!studentItems.length) return 0;

      const computed = calculateClassGradePercentage(
        studentItems,
        {
          ...course,
          gradeWeighting: flags.useGradeWeighting,
          dropScoresPolicy: flags.dropScoresPolicy,
        },
        categoriesSection,
      );

      if (typeof computed === "number" && !Number.isNaN(computed)) {
        return computed;
      }

      return (
        studentItems.reduce((sum, item) => sum + item.percentage, 0) /
        studentItems.length
      );
    },
    [
      getAssignmentsForCourse,
      getEffectiveCourseFlags,
      getAssignmentCategoriesSection,
    ],
  );

  const computeStudentTermAverages = (course) => {
    const courseAssignments = getAssignmentsForCourse(course);
    const enrolled = getEnrolledStudentsForCourse(course);
    const flags = getEffectiveCourseFlags(course);
    const categoriesSection = getAssignmentCategoriesSection();
    const mapByStudentId = {};

    enrolled.forEach((st) => {
      const sid = String(st.id);
      const buckets = { T1: [], T2: [], T3: [] };

      courseAssignments.forEach((a) => {
        if (a?.counts === false || a?.counts === "No") return;
        const scores =
          a?.scores && typeof a.scores === "object" ? a.scores : {};
        const rawScore = scores[sid] ?? scores[st.id];
        if (rawScore === undefined || rawScore === null || rawScore === "")
          return;

        const numericScore = Number(rawScore);
        if (Number.isNaN(numericScore)) return;

        const maxPts =
          Number(
            a?.pointsPossible ??
              a?.maxScore ??
              a?.maxPoints ??
              a?.totalPoints ??
              100,
          ) || 100;

        const rawTerm = String(a?.gradingPeriod || a?.period || a?.term || "T1")
          .trim()
          .toUpperCase();

        const entry = {
          category: a?.category || a?.cat || "Homework",
          score: numericScore,
          maxScore: maxPts,
          percentage: (numericScore / maxPts) * 100,
          counts: true,
        };

        if (rawTerm === "T2" || rawTerm === "TRIMESTER 2" || rawTerm === "2") {
          buckets.T2.push(entry);
        } else if (
          rawTerm === "T3" ||
          rawTerm === "TRIMESTER 3" ||
          rawTerm === "3"
        ) {
          buckets.T3.push(entry);
        } else {
          buckets.T1.push(entry);
        }
      });

      const computeBucketGrade = (arr) => {
        if (!arr.length) return null;
        const val = calculateClassGradePercentage(
          arr,
          {
            ...course,
            gradeWeighting: flags.useGradeWeighting,
            dropScoresPolicy: flags.dropScoresPolicy,
          },
          categoriesSection,
        );
        if (typeof val === "number" && !Number.isNaN(val)) return val;
        return arr.reduce((sum, item) => sum + item.percentage, 0) / arr.length;
      };

      const t1 = computeBucketGrade(buckets.T1);
      const t2 = computeBucketGrade(buckets.T2);
      const t3 = computeBucketGrade(buckets.T3);
      const presentTerms = [t1, t2, t3].filter((v) => v !== null);
      const finalPct = presentTerms.length
        ? presentTerms.reduce((sum, n) => sum + n, 0) / presentTerms.length
        : null;

      mapByStudentId[sid] = { t1, t2, t3, f: finalPct };
    });

    return mapByStudentId;
  };

  const scoreToLetterGrade = (score) => {
    if (score === null || score === undefined || Number.isNaN(Number(score)))
      return "";
    const num = Number(score);
    if (num >= 97) return "A+";
    if (num >= 93) return "A";
    if (num >= 90) return "A-";
    if (num >= 87) return "B+";
    if (num >= 83) return "B";
    if (num >= 80) return "B-";
    if (num >= 77) return "C+";
    if (num >= 73) return "C";
    if (num >= 70) return "C-";
    if (num >= 67) return "D+";
    if (num >= 60) return "D";
    return "F";
  };

  const formatPercent = (val) => {
    if (val === null || val === undefined || Number.isNaN(Number(val)))
      return "";
    return `${Number(val).toFixed(2)}%`;
  };

  const computeMedian = (values) => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 !== 0) return sorted[mid];
    return (sorted[mid - 1] + sorted[mid]) / 2;
  };

  const openClassRoster = (course) => {
    setOpenMenuCourseId(null);
    setSelectedCourse(course);
    setSelectedStudentIds(getEnrolledStudentIds(course));
    setRosterStudentFilter("Assigned Only");
    setRosterGradeFilter("All Grade Levels");
    setClassSubView("Roster");
    setCurrentView("roster");
  };

  const openClassDetail = (course, subTab = "Overview") => {
    setOpenMenuCourseId(null);
    setSelectedCourse(course);
    hydrateCourseForm(course);
    setClassAssignmentsPeriodFilter("All Grading Periods");
    setClassAssignmentsCategoryFilter("All Categories");
    setClassAssignmentsSearch("");
    setOpenClassAssignmentMenuKey(null);
    setClassSubView(subTab);
    setCurrentView(subTab === "Roster" ? "roster" : "detail");
  };

  const openTabbedAssignmentDetail = (
    assignmentItem,
    initialTab = "Assignment Definition",
  ) => {
    setOpenClassAssignmentMenuKey(null);
    const matchedCourse =
      courses.find(
        (c) =>
          String(c.id) ===
          String(
            assignmentItem?.course?.id ??
              assignmentItem?.courseId ??
              selectedCourse?.id ??
              "",
          ),
      ) || selectedCourse;

    if (matchedCourse) {
      setSelectedCourse(matchedCourse);
    }

    const rawType = assignmentItem?.type || "Standard";
    const rawGp =
      assignmentItem?.gradingPeriod || assignmentItem?.grdPrd || "Trimester 1";
    const maxPts =
      assignmentItem?.maxScore !== undefined &&
      assignmentItem?.maxScore !== null
        ? assignmentItem.maxScore
        : (assignmentItem?.pointsPossible ??
          assignmentItem?.maxPoints ??
          assignmentItem?.value ??
          100);

    setActiveDetailAssignment(assignmentItem);
    setDetailFormData({
      ...assignmentItem,
      id: assignmentItem?.id,
      title: assignmentItem?.title || assignmentItem?.name || "",
      description: assignmentItem?.description || "",
      courseId: matchedCourse?.id ?? assignmentItem?.courseId ?? "",
      class: matchedCourse
        ? getCourseTitle(matchedCourse)
        : assignmentItem?.courseName || "",
      cat: assignmentItem?.category || assignmentItem?.cat || "Homework",
      typeFull:
        rawType === "EC"
          ? "Extra Credit"
          : rawType === "S"
            ? "Standard"
            : rawType,
      value: maxPts,
      counts:
        assignmentItem?.counts === false || assignmentItem?.counts === "No"
          ? "No"
          : "Yes",
      portal:
        assignmentItem?.shareOnPortals === false ||
        assignmentItem?.portal === "No"
          ? "No"
          : "Yes",
      dateAssigned: toDateInputValue(assignmentItem?.dateAssigned || ""),
      dateDue: toDateInputValue(
        assignmentItem?.dueDate || assignmentItem?.dateDue || "",
      ),
      gradingPeriodFull: normalizeGradingPeriodFull(rawGp),
      gradeScale: assignmentItem?.gradeScale || "Same as Class",
    });
    setDetailScoreRows(
      buildRowsForCourse(
        matchedCourse,
        assignmentItem?.scores && typeof assignmentItem.scores === "object"
          ? assignmentItem.scores
          : {},
        assignmentItem?.scoreDetails &&
          typeof assignmentItem.scoreDetails === "object"
          ? assignmentItem.scoreDetails
          : {},
      ),
    );
    setDetailSubTab(initialTab);
    setCurrentView("assignment-detail");
  };

  const computeRowTotalScore = (row) => {
    if (!row) return null;
    const hasRaw =
      row.rawScore !== "" &&
      row.rawScore !== null &&
      row.rawScore !== undefined;
    const hasBonus =
      row.bonus !== "" && row.bonus !== null && row.bonus !== undefined;
    const hasPenalty =
      row.penalty !== "" && row.penalty !== null && row.penalty !== undefined;
    if (!hasRaw && !hasBonus && !hasPenalty) return null;

    const raw = hasRaw ? Number(row.rawScore) : 0;
    const bonus = hasBonus ? Number(row.bonus) : 0;
    const penalty = hasPenalty ? Number(row.penalty) : 0;
    if (Number.isNaN(raw) || Number.isNaN(bonus) || Number.isNaN(penalty))
      return null;
    return raw + bonus - penalty;
  };

  const extractScoresMapFromRows = (rowsObj) => {
    const map = {};
    Object.entries(rowsObj || {}).forEach(([sid, r]) => {
      const total = computeRowTotalScore(r);
      if (total !== null && !Number.isNaN(total)) {
        map[sid] = total;
      }
    });
    return map;
  };

  const handleSaveTabbedAssignmentDetail = (
    returnToClassAssignments = true,
  ) => {
    if (!activeDetailAssignment) return;
    const trimmedTitle = String(detailFormData.title || "").trim();
    if (!trimmedTitle) {
      setNoticeModal({
        title: "Missing Assignment Title",
        message: "Please enter an Assignment Title before saving.",
        onClose: () => setDetailSubTab("Assignment Definition"),
      });
      return;
    }

    const matchedCourse =
      courses.find((c) => String(c.id) === String(detailFormData.courseId)) ||
      selectedCourse;
    const maxPts = parseFloat(detailFormData.value);
    const resolvedMaxPts = Number.isNaN(maxPts) ? 100 : maxPts;
    const scoresMap = extractScoresMapFromRows(detailScoreRows);
    const resolvedClassTitle = matchedCourse
      ? getCourseTitle(matchedCourse)
      : detailFormData.class || "";
    const resolvedCategory = detailFormData.cat || "Homework";
    const resolvedTypeFull = detailFormData.typeFull || "Standard";
    const resolvedCounts = detailFormData.counts !== "No";
    const resolvedPortal = detailFormData.portal !== "No";
    const assignedDateStr = toDateInputValue(detailFormData.dateAssigned) || "";
    const dueDateStr = toDateInputValue(detailFormData.dateDue) || "";
    const gpFull = detailFormData.gradingPeriodFull || "Trimester 1";

    const updatedRecord = {
      ...activeDetailAssignment,
      ...detailFormData,
      id: activeDetailAssignment.id,
      title: trimmedTitle,
      name: trimmedTitle,
      description: detailFormData.description ?? "",
      category: resolvedCategory,
      cat: resolvedCategory,
      type: resolvedTypeFull,
      maxScore: resolvedMaxPts,
      pointsPossible: resolvedMaxPts,
      maxPoints: resolvedMaxPts,
      counts: resolvedCounts,
      dateAssigned: assignedDateStr || null,
      dueDate: dueDateStr || null,
      dateDue: dueDateStr || null,
      gradingPeriod: gpFull,
      grdPrd: normalizeGradingPeriodShort(gpFull),
      gradeScale: detailFormData.gradeScale || "Same as Class",
      shareOnPortals: resolvedPortal,
      portal: resolvedPortal ? "Yes" : "No",
      scores: scoresMap,
      scoreDetails: detailScoreRows,
      course: matchedCourse
        ? { id: matchedCourse.id, title: resolvedClassTitle }
        : activeDetailAssignment.course || null,
      courseId: matchedCourse?.id ?? detailFormData.courseId ?? null,
      courseName: resolvedClassTitle,
      className: resolvedClassTitle,
      tenantId: activeDetailAssignment.tenantId || activeGradebook,
      teacherUsername:
        activeDetailAssignment.teacherUsername || activeGradebook,
    };

    const finishSave = (savedObj) => {
      setIsSavingDetailAssignment(false);
      const merged = {
        ...updatedRecord,
        ...(savedObj && typeof savedObj === "object" ? savedObj : {}),
        title:
          savedObj && typeof savedObj === "object" && savedObj.title
            ? savedObj.title
            : updatedRecord.title,
        category:
          savedObj &&
          typeof savedObj === "object" &&
          (savedObj.category || savedObj.cat)
            ? savedObj.category || savedObj.cat
            : updatedRecord.category,
        pointsPossible:
          savedObj &&
          typeof savedObj === "object" &&
          (savedObj.pointsPossible !== undefined ||
            savedObj.maxScore !== undefined)
            ? (savedObj.pointsPossible ?? savedObj.maxScore)
            : updatedRecord.pointsPossible,
        scores:
          savedObj &&
          typeof savedObj === "object" &&
          savedObj.scores &&
          Object.keys(savedObj.scores).length > 0
            ? savedObj.scores
            : scoresMap,
      };

      setAssignments((prev) =>
        prev.map((a) =>
          String(a.id) === String(activeDetailAssignment.id) ? merged : a,
        ),
      );
      setActiveDetailAssignment(merged);
      notifyDashboardChange();
      showToast("Assignment updated successfully.");

      if (returnToClassAssignments) {
        if (matchedCourse) {
          setSelectedCourse(matchedCourse);
        }
        setClassSubView("Assignments");
        setCurrentView("detail");
      }
    };

    setIsSavingDetailAssignment(true);
    if (activeDetailAssignment.id != null) {
      fetch(
        withGradebookQuery(
          `${API_BASE}/assignments/${activeDetailAssignment.id}`,
        ),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedRecord),
        },
      )
        .then((res) =>
          res.ok ? res.json().catch(() => updatedRecord) : updatedRecord,
        )
        .then((saved) => finishSave(saved))
        .catch(() => finishSave(updatedRecord));
    } else {
      finishSave(updatedRecord);
    }
  };

  const handleCopyAssignmentFromClass = (assignmentItem) => {
    setOpenClassAssignmentMenuKey(null);
    const pts = Number(
      assignmentItem.pointsPossible ??
        assignmentItem.maxScore ??
        assignmentItem.value ??
        100,
    );
    const resolvedPts = Number.isNaN(pts) ? 100 : pts;
    const payload = {
      title: `${assignmentItem.title || assignmentItem.name || "Assignment"} (Copy)`,
      name: `${assignmentItem.title || assignmentItem.name || "Assignment"} (Copy)`,
      description: assignmentItem.description || "",
      category: assignmentItem.category || assignmentItem.cat || "Homework",
      type: assignmentItem.type || "Standard",
      pointsPossible: resolvedPts,
      maxScore: resolvedPts,
      counts: assignmentItem.counts !== false && assignmentItem.counts !== "No",
      dateAssigned: toDateInputValue(assignmentItem.dateAssigned) || null,
      dueDate:
        toDateInputValue(assignmentItem.dueDate || assignmentItem.dateDue) ||
        null,
      gradingPeriod:
        assignmentItem.gradingPeriod || assignmentItem.grdPrd || "T1",
      scores: assignmentItem.scores || {},
      scoreDetails: assignmentItem.scoreDetails || {},
      course: selectedCourse
        ? { id: selectedCourse.id, title: getCourseTitle(selectedCourse) }
        : null,
      courseId: selectedCourse?.id ?? null,
      courseName: selectedCourse ? getCourseTitle(selectedCourse) : "",
      tenantId: activeGradebook,
      teacherUsername: activeGradebook,
    };

    fetch(withGradebookQuery(`${API_BASE}/assignments`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((created) => {
        const savedItem =
          created && typeof created === "object" && created.id
            ? { ...payload, ...created }
            : { ...payload, id: Date.now() };
        setAssignments((prev) => [...prev, savedItem]);
        notifyDashboardChange();
        showToast("Assignment copied.");
      })
      .catch((err) => console.error("Error copying assignment:", err));
  };

  const handleImportDetailScoresFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = String(event.target?.result || "");
      const roster = selectedCourse
        ? getEnrolledStudentsForCourse(selectedCourse)
        : allStudents;
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      setDetailScoreRows((prev) => {
        const next = { ...prev };
        lines.forEach((line, idx) => {
          const parts = line.split(",").map((p) => p.trim());
          if (parts.length < 2) return;
          const [key, scoreVal] = parts;
          if (Number.isNaN(Number(scoreVal))) return;
          const matched = roster.find(
            (st, rIdx) =>
              String(st.id ?? rIdx) === key ||
              getStudentDisplayName(st).toLowerCase() === key.toLowerCase(),
          );
          const targetId = matched
            ? String(matched.id ?? roster.indexOf(matched))
            : String(roster[idx]?.id ?? idx);
          next[targetId] = {
            status: "Completed On-time",
            submitted: "",
            bonus: "",
            penalty: "",
            counts: true,
            comments: "",
            ...(next[targetId] || {}),
            rawScore: String(Number(scoreVal)),
          };
        });
        return next;
      });
      setDetailSubTab("Student Scores");
      showToast("Scores imported.");
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const renderScoresGrid = (
    courseObj,
    maxPtsValue,
    rowsState,
    setRowsState,
  ) => {
    const roster = courseObj
      ? getEnrolledStudentsForCourse(courseObj)
      : allStudents;
    const maxPts = parseFloat(maxPtsValue) || 100;

    const updateRow = (sid, field, value) => {
      setRowsState((prev) => ({
        ...prev,
        [sid]: {
          status: "Completed On-time",
          submitted: "",
          rawScore: "",
          bonus: "",
          penalty: "",
          counts: true,
          comments: "",
          ...(prev[sid] || {}),
          [field]: value,
        },
      }));
    };

    const totals = roster
      .map((st, idx) => {
        const sid = String(st.id ?? idx);
        const total = computeRowTotalScore(rowsState[sid]);
        return total !== null && !Number.isNaN(total) ? total : null;
      })
      .filter((v) => v !== null);

    const maxScore = totals.length ? Math.max(...totals) : null;
    const minScore = totals.length ? Math.min(...totals) : null;
    const meanScore = totals.length
      ? totals.reduce((a, b) => a + b, 0) / totals.length
      : null;
    const medianScore = computeMedian(totals);

    const renderStat = (val) => {
      if (val === null || val === undefined || Number.isNaN(Number(val))) {
        return <span style={{ color: "#9CA3AF" }}>—</span>;
      }
      const pct = (Number(val) / maxPts) * 100;
      return (
        <span
          style={{
            display: "inline-flex",
            gap: "12px",
            color: "#374151",
            fontSize: "0.84rem",
          }}
        >
          <span>{Number(val).toFixed(2)}</span>
          <span>{pct.toFixed(2)}%</span>
          <strong>{scoreToLetterGrade(pct)}</strong>
        </span>
      );
    };

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div
          style={{
            border: "1px solid #E5E7EB",
            borderRadius: "4px",
            overflowX: "auto",
            backgroundColor: "#FFFFFF",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.85rem",
              textAlign: "left",
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: "#F9FAFB",
                  borderBottom: "1px solid #E5E7EB",
                  color: "#374151",
                }}
              >
                <th style={{ padding: "10px 12px", fontWeight: "600" }}>
                  Student
                </th>
                <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                  Status
                </th>
                <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                  Submitted
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "96px",
                  }}
                >
                  Raw Score
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "82px",
                  }}
                >
                  Bonus
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "82px",
                  }}
                >
                  Penalty
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "92px",
                  }}
                >
                  Total Score
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "125px",
                  }}
                >
                  Grade
                </th>
                <th
                  style={{
                    padding: "10px 10px",
                    fontWeight: "600",
                    width: "74px",
                  }}
                >
                  Counts
                </th>
                <th
                  style={{
                    padding: "10px 12px",
                    fontWeight: "600",
                    width: "170px",
                  }}
                >
                  Comments
                </th>
              </tr>
            </thead>
            <tbody>
              {roster.length === 0 ? (
                <tr>
                  <td
                    colSpan="10"
                    style={{
                      padding: "20px",
                      color: "#6B7280",
                      fontStyle: "italic",
                    }}
                  >
                    No students enrolled in the selected class.
                  </td>
                </tr>
              ) : (
                roster.map((st, i) => {
                  const sid = String(st.id ?? i);
                  const row = rowsState[sid] || {
                    status: "Completed On-time",
                    submitted: "",
                    rawScore: "",
                    bonus: "",
                    penalty: "",
                    counts: true,
                    comments: "",
                  };
                  const totalVal = computeRowTotalScore(row);
                  const pctVal =
                    totalVal !== null && !Number.isNaN(totalVal)
                      ? (totalVal / maxPts) * 100
                      : null;

                  return (
                    <tr
                      key={sid}
                      style={{
                        borderBottom: "1px solid #F3F4F6",
                        color: "#1F2937",
                      }}
                    >
                      <td
                        style={{
                          padding: "9px 12px",
                          fontWeight: "500",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {getStudentDisplayName(st)}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <select
                          value={row.status}
                          onChange={(e) =>
                            updateRow(sid, "status", e.target.value)
                          }
                          style={{
                            padding: "5px 8px",
                            border: "1px solid #D1D5DB",
                            borderRadius: "4px",
                            fontSize: "0.82rem",
                            backgroundColor: "#FFFFFF",
                          }}
                        >
                          <option value="Completed On-time">
                            Completed On-time
                          </option>
                          <option value="Late">Late</option>
                          <option value="Missing">Missing</option>
                          <option value="Excused">Excused</option>
                        </select>
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <input
                            type="date"
                            value={toDateInputValue(row.submitted)}
                            onChange={(e) =>
                              updateRow(sid, "submitted", e.target.value)
                            }
                            style={{
                              padding: "5px 7px",
                              border: "1px solid #D1D5DB",
                              borderRadius: "4px",
                              fontSize: "0.82rem",
                            }}
                          />
                          {row.submitted && (
                            <X
                              size={13}
                              onClick={() => updateRow(sid, "submitted", "")}
                              style={{ cursor: "pointer", color: "#6B7280" }}
                            />
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <input
                          type="number"
                          step="any"
                          value={row.rawScore}
                          onChange={(e) =>
                            updateRow(sid, "rawScore", e.target.value)
                          }
                          placeholder="0.00"
                          style={{
                            width: "80px",
                            padding: "5px 7px",
                            border: "1px solid #D1D5DB",
                            borderRadius: "4px",
                            fontSize: "0.84rem",
                            color: "#B81D24",
                            fontWeight: "600",
                          }}
                        />
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <input
                          type="number"
                          step="any"
                          value={row.bonus}
                          onChange={(e) =>
                            updateRow(sid, "bonus", e.target.value)
                          }
                          style={{
                            width: "68px",
                            padding: "5px 7px",
                            border: "1px solid #D1D5DB",
                            borderRadius: "4px",
                            fontSize: "0.84rem",
                          }}
                        />
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <input
                          type="number"
                          step="any"
                          value={row.penalty}
                          onChange={(e) =>
                            updateRow(sid, "penalty", e.target.value)
                          }
                          style={{
                            width: "68px",
                            padding: "5px 7px",
                            border: "1px solid #D1D5DB",
                            borderRadius: "4px",
                            fontSize: "0.84rem",
                          }}
                        />
                      </td>
                      <td style={{ padding: "8px 10px", fontWeight: "500" }}>
                        {totalVal !== null ? totalVal.toFixed(2) : ""}
                      </td>
                      <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                        {pctVal !== null ? (
                          <span>
                            {pctVal.toFixed(2)}%{" "}
                            <strong>{scoreToLetterGrade(pctVal)}</strong>
                          </span>
                        ) : (
                          ""
                        )}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <span
                          onClick={() => updateRow(sid, "counts", !row.counts)}
                          style={{
                            color: row.counts ? "#2E5A36" : "#B81D24",
                            fontWeight: "600",
                            cursor: "pointer",
                            fontSize: "0.83rem",
                          }}
                        >
                          {row.counts ? "Yes" : "No"}
                        </span>
                      </td>
                      <td style={{ padding: "8px 12px" }}>
                        <input
                          type="text"
                          value={row.comments}
                          onChange={(e) =>
                            updateRow(sid, "comments", e.target.value)
                          }
                          placeholder="Add comment..."
                          style={{
                            width: "100%",
                            padding: "5px 8px",
                            border: "1px solid #D1D5DB",
                            borderRadius: "4px",
                            fontSize: "0.82rem",
                            boxSizing: "border-box",
                          }}
                        />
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
            border: "1px solid #E5E7EB",
            borderRadius: "4px",
            overflowX: "auto",
            backgroundColor: "#FFFFFF",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "0.84rem",
              textAlign: "left",
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: "#F3F4F6",
                  borderBottom: "1px solid #E5E7EB",
                  color: "#4B5563",
                }}
              >
                <th style={{ padding: "8px 14px", width: "140px" }}></th>
                <th style={{ padding: "8px 14px", fontWeight: "600" }}>
                  Max Score
                </th>
                <th style={{ padding: "8px 14px", fontWeight: "600" }}>
                  Min Score
                </th>
                <th style={{ padding: "8px 14px", fontWeight: "600" }}>
                  Mean Score
                </th>
                <th style={{ padding: "8px 14px", fontWeight: "600" }}>
                  Median Score
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{
                    padding: "10px 14px",
                    fontWeight: "600",
                    color: "#374151",
                  }}
                >
                  Overall
                </td>
                <td style={{ padding: "10px 14px" }}>{renderStat(maxScore)}</td>
                <td style={{ padding: "10px 14px" }}>{renderStat(minScore)}</td>
                <td style={{ padding: "10px 14px" }}>
                  {renderStat(meanScore)}
                </td>
                <td style={{ padding: "10px 14px" }}>
                  {renderStat(medianScore)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const initScoreRowsForCourse = useCallback(
    (course, existingScores = {}, existingMeta = {}) => {
      const students = course
        ? getEnrolledStudentsForCourse(course)
        : allStudents;
      const nextRows = {};
      students.forEach((st, idx) => {
        const sid = String(st.id ?? idx);
        const prevMeta = existingMeta[sid] || {};
        const rawScore =
          existingScores[sid] !== undefined && existingScores[sid] !== null
            ? String(existingScores[sid])
            : (prevMeta.rawScore ?? "");
        nextRows[sid] = {
          status: prevMeta.status || "Completed On-time",
          submitted: prevMeta.submitted || "",
          rawScore,
          bonus: prevMeta.bonus ?? "",
          penalty: prevMeta.penalty ?? "",
          counts:
            prevMeta.counts !== undefined ? Boolean(prevMeta.counts) : true,
          comments: prevMeta.comments ?? "",
        };
      });
      setStudentScoreRows(nextRows);
    },
    [allStudents, getEnrolledStudentsForCourse],
  );

  const resetCreateAssignmentFields = (course) => {
    setAssignmentActiveTab("Assignment Definition");
    setAssignmentTitle("");
    setAssignmentDescription("");
    setAssignmentClassId(course?.id != null ? String(course.id) : "");
    setAssignmentCategory("");
    setAssignmentType("Standard");
    setAssignmentPoints("100.0");
    setAssignmentCounts(true);
    setAssignmentDateAssigned("");
    setAssignmentDueDate("");
    setAssignmentGradingPeriod("T1");
    setAssignmentSupplementalInfo("");
    initScoreRowsForCourse(course, {}, {});
  };

  const openCreateAssignmentView = (course) => {
    const targetCourse = course || selectedCourse || courses[0] || null;
    setOpenMenuCourseId(null);
    if (targetCourse) {
      setSelectedCourse(targetCourse);
    }
    resetCreateAssignmentFields(targetCourse);
    setCurrentView("create-assignment");
  };

  const loadScoreDraftsForAssignment = (assignmentObj) => {
    const existing =
      assignmentObj?.scores && typeof assignmentObj.scores === "object"
        ? assignmentObj.scores
        : {};
    const normalized = {};
    Object.entries(existing).forEach(([k, v]) => {
      normalized[String(k)] = v === null || v === undefined ? "" : String(v);
    });
    setScoreDrafts(normalized);
  };

  const openEnterScoresView = (course, preselectedAssignment = null) => {
    const targetCourse = course || selectedCourse || courses[0] || null;
    if (!targetCourse) return;
    setOpenMenuCourseId(null);
    setSelectedCourse(targetCourse);
    const courseAssignments = getAssignmentsForCourse(targetCourse);
    const chosen = preselectedAssignment || courseAssignments[0] || null;
    setScoreAssignmentId(chosen?.id != null ? String(chosen.id) : "");
    loadScoreDraftsForAssignment(chosen);
    setCurrentView("enter-scores");
  };

  const executeDeleteAssignment = (assignmentObj) => {
    if (!assignmentObj) return;
    const title =
      assignmentObj.title || assignmentObj.name || "this assignment";
    const id = assignmentObj.id;

    const removeLocally = () => {
      setAssignments((prev) => prev.filter((a) => String(a.id) !== String(id)));
      if (String(scoreAssignmentId) === String(id)) {
        setScoreAssignmentId("");
        setScoreDrafts({});
      }
      if (
        currentView === "assignment-detail" &&
        String(activeDetailAssignment?.id) === String(id)
      ) {
        setActiveDetailAssignment(null);
        setClassSubView("Assignments");
        setCurrentView("detail");
      }
      notifyDashboardChange();
      showToast(`Deleted "${title}".`);
    };

    if (id != null) {
      fetch(withGradebookQuery(`${API_BASE}/assignments/${id}`), {
        method: "DELETE",
      })
        .then(() => removeLocally())
        .catch(() => removeLocally());
    } else {
      removeLocally();
    }
  };

  const handleDeleteAssignment = (assignmentObj) => {
    if (!assignmentObj) return;
    const title =
      assignmentObj.title || assignmentObj.name || "this assignment";
    setConfirmModal({
      title: "Delete Assignment",
      message: `Are you sure you want to delete "${title}"?`,
      confirmLabel: "Delete",
      onConfirm: () => {
        setConfirmModal(null);
        executeDeleteAssignment(assignmentObj);
      },
    });
  };

  const handleSaveAssignmentScores = () => {
    const targetAssignment = assignments.find(
      (a) => String(a.id) === String(scoreAssignmentId),
    );
    if (!targetAssignment) {
      setNoticeModal({
        title: "No Assignment Selected",
        message: "Please select an assignment first.",
      });
      return;
    }

    const cleanedScores = {};
    Object.entries(scoreDrafts).forEach(([sid, val]) => {
      if (
        val !== "" &&
        val !== null &&
        val !== undefined &&
        !Number.isNaN(Number(val))
      ) {
        cleanedScores[sid] = Number(val);
      }
    });

    const updatedAssignment = {
      ...targetAssignment,
      scores: cleanedScores,
    };

    setIsSavingScores(true);
    fetch(
      withGradebookQuery(`${API_BASE}/assignments/${targetAssignment.id}`),
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedAssignment),
      },
    )
      .then((res) =>
        res.ok ? res.json().catch(() => updatedAssignment) : updatedAssignment,
      )
      .then((saved) => {
        setIsSavingScores(false);
        const merged = {
          ...updatedAssignment,
          ...(typeof saved === "object" && saved !== null ? saved : {}),
          scores:
            saved &&
            typeof saved === "object" &&
            saved.scores &&
            Object.keys(saved.scores).length > 0
              ? saved.scores
              : cleanedScores,
        };
        setAssignments((prev) =>
          prev.map((a) =>
            String(a.id) === String(targetAssignment.id) ? merged : a,
          ),
        );
        notifyDashboardChange();
        showToast(
          `Saved scores for "${targetAssignment.title || targetAssignment.name}"!`,
        );
      })
      .catch(() => {
        setIsSavingScores(false);
        setAssignments((prev) =>
          prev.map((a) =>
            String(a.id) === String(targetAssignment.id)
              ? updatedAssignment
              : a,
          ),
        );
        notifyDashboardChange();
        showToast(
          `Saved scores for "${targetAssignment.title || targetAssignment.name}"!`,
        );
      });
  };

  const saveAssignmentRecord = ({ addAnother = false } = {}) => {
    if (!assignmentTitle.trim()) {
      setNoticeModal({
        title: "Missing Assignment Title",
        message: "Please enter an Assignment Title before saving.",
        onClose: () => setAssignmentActiveTab("Assignment Definition"),
      });
      return;
    }

    const matchedCourse =
      courses.find((c) => String(c.id) === String(assignmentClassId)) ||
      selectedCourse;
    const gradebookOwner = resolveGradebookOwner();
    const numericPoints = Number(assignmentPoints) || 100;
    const initialScores = extractScoresMapFromRows(studentScoreRows);

    const payload = {
      title: assignmentTitle.trim(),
      name: assignmentTitle.trim(),
      description: assignmentDescription.trim(),
      category: assignmentCategory || "Homework",
      type: assignmentType || "Standard",
      pointsPossible: numericPoints,
      maxScore: numericPoints,
      maxPoints: numericPoints,
      counts: assignmentCounts,
      dateAssigned: assignmentDateAssigned || null,
      dueDate: assignmentDueDate || null,
      gradingPeriod: assignmentGradingPeriod || "T1",
      supplementalInfo: assignmentSupplementalInfo,
      scores: initialScores,
      scoreDetails: studentScoreRows,
      course: matchedCourse
        ? { id: matchedCourse.id, title: getCourseTitle(matchedCourse) }
        : null,
      courseId: matchedCourse?.id ?? null,
      courseName: matchedCourse ? getCourseTitle(matchedCourse) : "",
      className: matchedCourse ? getCourseTitle(matchedCourse) : "",
      tenantId: gradebookOwner,
      teacherUsername: gradebookOwner,
    };

    setIsCreatingAssignment(true);
    fetch(withGradebookQuery(`${API_BASE}/assignments`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(txt || "Failed to create assignment");
        }
        return res.json();
      })
      .then((created) => {
        setIsCreatingAssignment(false);
        const savedItem =
          created && typeof created === "object" && created.id
            ? {
                ...payload,
                ...created,
                scores:
                  created.scores && Object.keys(created.scores).length > 0
                    ? created.scores
                    : initialScores,
                courseId:
                  created.courseId ?? created.course?.id ?? payload.courseId,
                courseName:
                  created.courseName ??
                  created.course?.title ??
                  payload.courseName,
              }
            : { ...payload, id: Date.now() };

        setAssignments((prev) => [...prev, savedItem]);
        notifyDashboardChange();
        showToast("Assignment and scores saved!");

        if (addAnother) {
          resetCreateAssignmentFields(matchedCourse);
        } else if (matchedCourse) {
          setSelectedCourse(matchedCourse);
          setClassSubView("Assignments");
          setCurrentView("detail");
        } else {
          setCurrentView("list");
        }
      })
      .catch((err) => {
        setIsCreatingAssignment(false);
        console.error("Error creating assignment:", err);
        setNoticeModal({
          title: "Save Error",
          message: "Could not create assignment.",
        });
      });
  };

  const toggleStudentSelection = (studentId) => {
    const idStr = String(studentId);
    setSelectedStudentIds((prev) =>
      prev.includes(idStr)
        ? prev.filter((item) => item !== idStr)
        : [...prev, idStr],
    );
  };

  const handleSaveRoster = () => {
    if (!selectedCourse?.id) return;
    const initiallyEnrolled = getEnrolledStudentIds(selectedCourse);
    const toEnroll = selectedStudentIds.filter(
      (id) => !initiallyEnrolled.includes(id),
    );
    const toRemove = initiallyEnrolled.filter(
      (id) => !selectedStudentIds.includes(id),
    );

    const updatedRosterStudents = allStudents.filter((st) =>
      selectedStudentIds.includes(String(st.id)),
    );

    const updateCourseRosterLocally = () => {
      setCourses((prev) =>
        prev.map((c) =>
          String(c.id) === String(selectedCourse.id)
            ? { ...c, students: updatedRosterStudents }
            : c,
        ),
      );
      setSelectedCourse((prev) =>
        prev ? { ...prev, students: updatedRosterStudents } : prev,
      );
    };

    const enrollRequests = toEnroll.map((studentId) =>
      fetch(
        withGradebookQuery(
          `${API_BASE}/courses/${selectedCourse.id}/students/${studentId}`,
        ),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
        },
      ).then(async (res) => {
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(txt || "Failed to enroll student");
        }
        return res.json().catch(() => null);
      }),
    );

    const removeRequests = toRemove.map((studentId) =>
      fetch(
        withGradebookQuery(
          `${API_BASE}/courses/${selectedCourse.id}/students/${studentId}`,
        ),
        {
          method: "DELETE",
        },
      ).then(async (res) => {
        if (!res.ok && res.status !== 404 && res.status !== 405) {
          const txt = await res.text();
          throw new Error(txt || "Failed to remove student");
        }
        return res.json().catch(() => null);
      }),
    );

    if (enrollRequests.length === 0 && removeRequests.length === 0) {
      updateCourseRosterLocally();
      setCurrentView("list");
      showToast("Roster is up to date.");
      return;
    }

    setIsSavingRoster(true);
    Promise.all([...enrollRequests, ...removeRequests])
      .then(() => {
        setIsSavingRoster(false);
        updateCourseRosterLocally();
        setCurrentView("list");
        notifyDashboardChange();
        showToast(`Roster updated for ${getCourseTitle(selectedCourse)}!`);
      })
      .catch((err) => {
        setIsSavingRoster(false);
        console.error("Error saving roster:", err);
        setNoticeModal({
          title: "Roster Error",
          message: "Could not save class roster.",
        });
      });
  };

  const handleSaveClassOverview = () => {
    if (!selectedCourse?.id) return;
    const gradebookOwner = resolveGradebookOwner();
    const updatedPayload = {
      ...selectedCourse,
      title: getCourseTitle(selectedCourse),
      courseNumber,
      section: courseSection,
      subject: courseSubject,
      credits: Number(courseCredits) || 1,
      gradeLevel: courseGradeLevel,
      color: courseColor,
      showOnPortals,
      includeInGpaCalc,
      includeOnReports,
      description: courseDescription,
      gradeScale,
      gradeWeighting,
      dropScoresPolicy,
      tenantId: selectedCourse.tenantId || gradebookOwner,
      teacherUsername: selectedCourse.teacherUsername || gradebookOwner,
    };

    saveCourseRuleOverride(selectedCourse.id, {
      showOnPortals,
      includeInGpaCalc,
      includeOnReports,
      gradeWeighting,
      dropScoresPolicy,
    });

    const commitCourseUpdate = (saved) => {
      const savedObj = saved && typeof saved === "object" ? saved : {};
      const merged = {
        ...updatedPayload,
        ...savedObj,
        showOnPortals,
        includeInGpaCalc,
        includeOnReports,
        gradeWeighting,
        dropScoresPolicy,
      };
      setSelectedCourse(merged);
      setCourses((prev) =>
        prev.map((c) =>
          String(c.id) === String(selectedCourse.id) ? merged : c,
        ),
      );
      window.dispatchEvent(
        new CustomEvent("hibiscus:class-options-changed", {
          detail: { course: merged },
        }),
      );
      notifyDashboardChange();
      showToast(`Saved ${getCourseTitle(selectedCourse)} overview!`);
    };

    fetch(withGradebookQuery(`${API_BASE}/courses/${selectedCourse.id}`), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedPayload),
    })
      .then((res) =>
        res.ok ? res.json().catch(() => updatedPayload) : updatedPayload,
      )
      .then((saved) => commitCourseUpdate(saved))
      .catch(() => commitCourseUpdate(updatedPayload));
  };

  const handleCreateClass = () => {
    if (!newClassTitle.trim()) {
      setNoticeModal({
        title: "Missing Class Name",
        message: "Please enter a class name before saving.",
      });
      return;
    }

    const gradebookOwner = resolveGradebookOwner();
    const payload = {
      title: newClassTitle.trim(),
      credits: Number(newClassCredits) || 1,
      period: newClassPeriod.trim() || "1",
      room: newClassRoom.trim(),
      description: newClassDescription.trim(),
      showOnPortals: true,
      includeInGpaCalc: true,
      includeOnReports: true,
      gradeWeighting: true,
      dropScoresPolicy: false,
      students: [],
      tenantId: gradebookOwner,
      teacherUsername: gradebookOwner,
    };

    fetch(withGradebookQuery(`${API_BASE}/courses`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(txt || "Failed to create class");
        }
        return res.json();
      })
      .then((created) => {
        const savedCourse =
          created && typeof created === "object" && created.id
            ? { ...payload, ...created }
            : { ...payload, id: Date.now() };
        setCourses((prev) => [...prev, savedCourse]);
        setNewClassTitle("");
        setNewClassCredits("1.00");
        setNewClassPeriod("1");
        setNewClassRoom("");
        setNewClassDescription("");
        setCurrentView("list");
        notifyDashboardChange();
        showToast("Class created successfully!");
      })
      .catch((err) => {
        console.error("Error creating class:", err);
        setNoticeModal({
          title: "Create Error",
          message: "Could not create class.",
        });
      });
  };

  const countAssignmentsByCategoryAndTerm = (
    course,
    categoryKeyword,
    termKey,
  ) => {
    const courseAssignments = getAssignmentsForCourse(course);
    return courseAssignments.filter((a) => {
      const cat = String(a?.category || a?.type || "").toLowerCase();
      const term = String(a?.gradingPeriod || a?.period || a?.term || "T1")
        .trim()
        .toUpperCase();
      const matchesCat = cat.includes(categoryKeyword.toLowerCase());
      const matchesTerm =
        term === termKey ||
        (termKey === "T1" && (term === "TRIMESTER 1" || term === "1")) ||
        (termKey === "T2" && (term === "TRIMESTER 2" || term === "2")) ||
        (termKey === "T3" && (term === "TRIMESTER 3" || term === "3"));
      return matchesCat && matchesTerm;
    }).length;
  };

  const filteredCourses = courses.filter((course) =>
    getCourseTitle(course).toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const portalVisibleCourses = filterCoursesForPortal(courses);
  const reportIncludedCourses = filterCoursesForReports(courses);

  const visibleRosterStudents = allStudents.filter((student) => {
    const isAssigned = selectedStudentIds.includes(String(student.id));
    if (rosterStudentFilter === "Assigned Only" && !isAssigned) {
      return false;
    }
    if (rosterStudentFilter === "Unassigned Only" && isAssigned) {
      return false;
    }
    if (rosterGradeFilter !== "All Grade Levels") {
      const gradeVal = String(
        student.gradeLevel || student.grade || "Unspecified",
      );
      if (gradeVal !== rosterGradeFilter) return false;
    }
    return true;
  });

  const allVisibleSelected =
    visibleRosterStudents.length > 0 &&
    visibleRosterStudents.every((s) =>
      selectedStudentIds.includes(String(s.id)),
    );

  const toggleSelectAllVisible = () => {
    const visibleIds = visibleRosterStudents.map((s) => String(s.id));
    if (allVisibleSelected) {
      setSelectedStudentIds((prev) =>
        prev.filter((id) => !visibleIds.includes(id)),
      );
    } else {
      setSelectedStudentIds((prev) =>
        Array.from(new Set([...prev, ...visibleIds])),
      );
    }
  };

  const classSidebarItems = [
    "Overview",
    "Roster",
    "Schedule",
    "Assignments",
    "Grades",
    "Assessments",
    "Comments",
    "Behavior",
    "Grading Options",
    "Lesson Plans",
    "Calendar",
    "Docs & Links",
    "Discussions",
    "Bulletins",
    "Lesson Log",
  ];

  const renderClassSidebar = () => (
    <div
      style={{
        width: "185px",
        backgroundColor: "#2B2423",
        color: "#E5E7EB",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        paddingTop: "6px",
      }}
    >
      {classSidebarItems.map((item) => {
        const isActive = classSubView === item;
        return (
          <div
            key={item}
            onClick={() => {
              if (!selectedCourse) return;
              if (item === "Roster") {
                openClassRoster(selectedCourse);
              } else {
                setClassSubView(item);
                setCurrentView("detail");
              }
            }}
            style={{
              padding: "10px 18px",
              fontSize: "0.88rem",
              cursor: "pointer",
              backgroundColor: isActive ? "#3D3433" : "transparent",
              color: isActive ? "#FFFFFF" : "#D1D5DB",
              borderLeft: isActive
                ? "3px solid #F26D3D"
                : "3px solid transparent",
              fontWeight: isActive ? "600" : "400",
            }}
          >
            {item}
          </div>
        );
      })}
    </div>
  );

  const renderClassTopBar = () => {
    const currentIdx = selectedCourse
      ? courses.findIndex((c) => String(c.id) === String(selectedCourse.id))
      : -1;

    return (
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 20px",
          backgroundColor: "#FFFFFF",
          borderBottom: "1px solid #E5E7EB",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <span
            style={{ fontSize: "0.95rem", fontWeight: "500", color: "#374151" }}
          >
            Class
          </span>
          <select
            value={selectedCourse?.id || ""}
            onChange={(e) => {
              const picked = courses.find(
                (c) => String(c.id) === e.target.value,
              );
              if (picked) {
                if (currentView === "roster") {
                  openClassRoster(picked);
                } else if (currentView === "create-assignment") {
                  openCreateAssignmentView(picked);
                } else if (currentView === "enter-scores") {
                  openEnterScoresView(picked);
                } else {
                  openClassDetail(picked, classSubView);
                }
              }
            }}
            style={{
              padding: "6px 12px",
              borderRadius: "4px",
              border: "1px solid #D1D5DB",
              backgroundColor: "#FFFFFF",
              fontSize: "0.9rem",
              fontWeight: "500",
              color: "#1F2937",
              minWidth: "210px",
            }}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {getCourseTitle(c)}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            type="button"
            onClick={() => openCreateAssignmentView(selectedCourse)}
            style={{
              backgroundColor: "#FFFFFF",
              color: "#374151",
              border: "1px solid #D1D5DB",
              padding: "6px 14px",
              borderRadius: "4px",
              fontWeight: "500",
              cursor: "pointer",
              fontSize: "0.88rem",
            }}
          >
            Create Assignment
          </button>

          <Mail size={17} style={{ color: "#6B7280", cursor: "pointer" }} />
          <Printer
            size={17}
            style={{ color: "#6B7280", cursor: "pointer" }}
            onClick={() => window.print()}
          />
          <Download size={17} style={{ color: "#6B7280", cursor: "pointer" }} />
          <MoreVertical
            size={17}
            style={{ color: "#6B7280", cursor: "pointer" }}
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginLeft: "6px",
              color: "#6B7280",
            }}
          >
            <ArrowLeft
              size={18}
              style={{
                cursor: currentIdx > 0 ? "pointer" : "default",
                opacity: currentIdx > 0 ? 1 : 0.4,
              }}
              onClick={() => {
                if (currentIdx > 0)
                  openClassDetail(courses[currentIdx - 1], classSubView);
              }}
            />
            <ArrowRight
              size={18}
              style={{
                cursor:
                  currentIdx >= 0 && currentIdx < courses.length - 1
                    ? "pointer"
                    : "default",
                opacity:
                  currentIdx >= 0 && currentIdx < courses.length - 1 ? 1 : 0.4,
              }}
              onClick={() => {
                if (currentIdx >= 0 && currentIdx < courses.length - 1) {
                  openClassDetail(courses[currentIdx + 1], classSubView);
                }
              }}
            />
            <RotateCcw
              size={17}
              style={{ cursor: "pointer" }}
              onClick={() => resetToClassesList()}
              title="Back to Classes List"
            />
            <Wifi size={17} style={{ color: "#16A34A" }} />
          </div>
        </div>
      </div>
    );
  };

  const enrolledOverviewStudents = selectedCourse
    ? getEnrolledStudentsForCourse(selectedCourse)
    : [];
  const calculatedStudentTerms = selectedCourse
    ? computeStudentTermAverages(selectedCourse)
    : {};

  const studentGradeRows = enrolledOverviewStudents.map((st, idx) => {
    const sid = String(st.id);
    const calc = calculatedStudentTerms[sid] || {};
    const t1Val =
      calc.t1 ?? (st.t1 !== undefined && st.t1 !== null ? Number(st.t1) : null);
    const t2Val =
      calc.t2 ?? (st.t2 !== undefined && st.t2 !== null ? Number(st.t2) : null);
    const t3Val =
      calc.t3 ?? (st.t3 !== undefined && st.t3 !== null ? Number(st.t3) : null);
    const fVal =
      calc.f ??
      (st.finalGrade !== undefined && st.finalGrade !== null
        ? Number(st.finalGrade)
        : t1Val);

    return {
      key: st.id ?? idx,
      name: getStudentDisplayName(st),
      t1: t1Val,
      t2: t2Val,
      t3: t3Val,
      f: fVal,
    };
  });

  const totalStudentsCount = enrolledOverviewStudents.length;
  const activeStudentsCount = enrolledOverviewStudents.filter(
    (s) => String(s.status || "Active").toLowerCase() !== "inactive",
  ).length;
  const failingStudentsCount = studentGradeRows.filter(
    (r) => r.f !== null && r.f !== undefined && Number(r.f) < 60,
  ).length;

  const statColumns = ["t1", "t2", "t3", "f"];
  const getStatSummary = (metric) => {
    const result = {};
    statColumns.forEach((col) => {
      const nums = studentGradeRows
        .map((r) => r[col])
        .filter((v) => typeof v === "number" && !Number.isNaN(v));
      if (!nums.length) {
        result[col] = null;
      } else if (metric === "Min") {
        result[col] = Math.min(...nums);
      } else if (metric === "Max") {
        result[col] = Math.max(...nums);
      } else if (metric === "Mean") {
        result[col] = nums.reduce((acc, n) => acc + n, 0) / nums.length;
      } else if (metric === "Median") {
        result[col] = computeMedian(nums);
      }
    });
    return result;
  };

  const selectedCourseAssignments = selectedCourse
    ? getAssignmentsForCourse(selectedCourse)
    : [];
  const filteredClassAssignments = selectedCourseAssignments
    .map((a) => formatAssignmentRowForTable(a, selectedCourse))
    .filter((row) => {
      const periodOk =
        classAssignmentsPeriodFilter === "All Grading Periods" ||
        row.grdPrd === classAssignmentsPeriodFilter;
      const catOk =
        classAssignmentsCategoryFilter === "All Categories" ||
        row.cat.toLowerCase() === classAssignmentsCategoryFilter.toLowerCase();
      const searchOk =
        !classAssignmentsSearch.trim() ||
        row.title
          .toLowerCase()
          .includes(classAssignmentsSearch.trim().toLowerCase());
      return periodOk && catOk && searchOk;
    });

  const detailAssignmentIndex = activeDetailAssignment
    ? filteredClassAssignments.findIndex(
        (r) => String(r.id) === String(activeDetailAssignment.id),
      )
    : -1;

  const activeScoreAssignment =
    selectedCourseAssignments.find(
      (a) => String(a.id) === String(scoreAssignmentId),
    ) ||
    selectedCourseAssignments[0] ||
    null;
  const activeScoreMaxPoints =
    Number(
      activeScoreAssignment?.pointsPossible ??
        activeScoreAssignment?.maxScore ??
        activeScoreAssignment?.maxPoints ??
        activeScoreAssignment?.totalPoints ??
        100,
    ) || 100;

  const createAssignmentCourseObj =
    courses.find((c) => String(c.id) === String(assignmentClassId)) ||
    selectedCourse;
  const createAssignmentMaxPts = Number(assignmentPoints) || 100;

  void portalVisibleCourses;
  void reportIncludedCourses;

  return (
    <div id="classes-tab-root" style={{ position: "relative" }}>
      <input
        ref={importScoresInputRef}
        type="file"
        accept=".csv,.txt"
        onChange={handleImportDetailScoresFile}
        style={{ display: "none" }}
      />

      {toastMessage && (
        <div
          role="status"
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            zIndex: 9999,
            backgroundColor: "#2E5A36",
            color: "#FFFFFF",
            padding: "12px 20px",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            fontWeight: "600",
            fontSize: "0.9rem",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <span>✅ {toastMessage}</span>
          <X
            size={15}
            onClick={() => setToastMessage(null)}
            style={{ cursor: "pointer", opacity: 0.9 }}
          />
        </div>
      )}

      {/* VIEW 1: CLASSES LIST */}
      {currentView === "list" && (
        <div
          style={{
            padding: "25px",
            backgroundColor: "#FAF8F6",
            minHeight: "calc(100vh - 120px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <div
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
              }}
            >
              <Search
                size={16}
                style={{ position: "absolute", left: "10px", color: "#52606D" }}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search classes..."
                style={{
                  padding: "8px 12px 8px 32px",
                  borderRadius: "6px",
                  border: "1px solid #E6DFD8",
                  width: "240px",
                  outline: "none",
                  fontSize: "0.9rem",
                  backgroundColor: "#FFFFFF",
                  color: "#1F2933",
                }}
              />
              {searchTerm && (
                <X
                  size={16}
                  onClick={() => setSearchTerm("")}
                  style={{
                    position: "absolute",
                    right: "10px",
                    cursor: "pointer",
                    color: "#52606D",
                  }}
                />
              )}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setCurrentView("add")}
                style={{
                  backgroundColor: "#F26D3D",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                  boxShadow: "0 2px 6px rgba(242, 109, 61, 0.25)",
                }}
              >
                Add Classes
              </button>
              <button
                type="button"
                onClick={() => setCurrentView("copy")}
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#B81D24",
                  border: "1px solid #F26D3D",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Copy size={15} /> Copy Classes
              </button>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "8px",
              border: "1px solid #E6DFD8",
              borderTop: "3px solid #F7B733",
              boxShadow: "0 4px 12px rgba(184, 29, 36, 0.05)",
              overflow: "visible",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "0.9rem",
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: "#FFF5F0",
                    borderBottom: "1px solid #E6DFD8",
                    color: "#1F2933",
                    fontSize: "0.85rem",
                  }}
                >
                  <th
                    style={{
                      padding: "12px 20px",
                      fontWeight: "600",
                      width: "30%",
                    }}
                  >
                    Class
                  </th>
                  <th
                    style={{
                      padding: "12px 15px",
                      fontWeight: "600",
                      width: "15%",
                    }}
                  >
                    Credits
                  </th>
                  <th
                    style={{
                      padding: "12px 15px",
                      fontWeight: "600",
                      width: "15%",
                    }}
                  >
                    Students
                  </th>
                  <th
                    style={{
                      padding: "12px 15px",
                      fontWeight: "600",
                      width: "15%",
                    }}
                  >
                    Assignments
                  </th>
                  <th
                    style={{
                      padding: "12px 15px",
                      fontWeight: "600",
                      width: "17%",
                    }}
                  >
                    Avg Grade
                  </th>
                  <th
                    style={{
                      padding: "12px 15px",
                      textAlign: "center",
                      width: "8%",
                    }}
                  ></th>
                </tr>
              </thead>
              <tbody>
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      style={{
                        textAlign: "center",
                        padding: "40px",
                        color: "#52606D",
                        fontStyle: "italic",
                      }}
                    >
                      No classes found.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((course, idx) => {
                    const rowKey = course.id ?? idx;
                    const studentCount = Array.isArray(course.students)
                      ? course.students.length
                      : 0;
                    const assignmentCount =
                      getAssignmentsForCourse(course).length;
                    const avgPct = computeCourseAveragePercent(course);

                    return (
                      <tr
                        key={rowKey}
                        style={{
                          borderBottom: "1px solid #FAF8F6",
                          color: "#1F2933",
                        }}
                      >
                        <td
                          onClick={() => openClassDetail(course, "Overview")}
                          style={{
                            padding: "12px 20px",
                            color: "#B81D24",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          {getCourseTitle(course)}
                        </td>
                        <td style={{ padding: "12px 15px", color: "#334E68" }}>
                          {course.credits ?? 1}
                        </td>
                        <td style={{ padding: "12px 15px" }}>
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              openClassRoster(course);
                            }}
                            style={{
                              color: "#B81D24",
                              fontWeight: "600",
                              textDecoration: "underline",
                              cursor: "pointer",
                            }}
                            title={`View students assigned to ${getCourseTitle(course)}`}
                          >
                            {studentCount}
                          </span>
                        </td>
                        <td style={{ padding: "12px 15px" }}>
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              openClassDetail(course, "Assignments");
                            }}
                            style={{
                              color: "#B81D24",
                              fontWeight: "600",
                              textDecoration: "underline",
                              cursor: "pointer",
                            }}
                            title={`View assignments in ${getCourseTitle(course)}`}
                          >
                            {assignmentCount}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: "12px 15px",
                            color: "#334E68",
                            fontWeight: "500",
                          }}
                        >
                          {avgPct.toFixed(2)}%
                        </td>
                        <td
                          className="course-row-menu-wrap"
                          style={{
                            padding: "12px 15px",
                            textAlign: "center",
                            color: "#52606D",
                            position: "relative",
                          }}
                        >
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuCourseId(
                                openMenuCourseId === rowKey ? null : rowKey,
                              );
                            }}
                            style={{
                              cursor: "pointer",
                              letterSpacing: "2px",
                              fontWeight: "bold",
                              padding: "4px 8px",
                            }}
                          >
                            •••
                          </span>

                          {openMenuCourseId === rowKey && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                position: "absolute",
                                right: "16px",
                                top: "38px",
                                backgroundColor: "#FFFFFF",
                                border: "1px solid #E6DFD8",
                                borderRadius: "6px",
                                boxShadow: "0 6px 16px rgba(0,0,0,0.12)",
                                minWidth: "215px",
                                zIndex: 50,
                                textAlign: "left",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                onClick={() => openCreateAssignmentView(course)}
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                }}
                              >
                                Create Assignment
                              </div>
                              <div
                                onClick={() => openEnterScoresView(course)}
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                }}
                              >
                                Enter Scores
                              </div>
                              <div
                                onClick={() =>
                                  openClassDetail(course, "Assignments")
                                }
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                }}
                              >
                                Search Assignments
                              </div>
                              <div
                                onClick={() =>
                                  openClassDetail(course, "Assignments")
                                }
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                  borderBottom: "1px solid #E6DFD8",
                                }}
                              >
                                Copy Assignments
                              </div>
                              <div
                                onClick={() => openClassRoster(course)}
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#B81D24",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                }}
                              >
                                Assign Students
                              </div>
                              <div
                                onClick={() => openClassRoster(course)}
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                  borderBottom: "1px solid #E6DFD8",
                                }}
                              >
                                Remove Students
                              </div>
                              <div
                                onClick={() =>
                                  openClassDetail(course, "Overview")
                                }
                                style={{
                                  padding: "9px 14px",
                                  fontSize: "0.85rem",
                                  color: "#1F2933",
                                  cursor: "pointer",
                                }}
                              >
                                View Class Overview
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
            <div
              style={{
                padding: "12px 20px",
                backgroundColor: "#FFFFFF",
                borderTop: "1px solid #E6DFD8",
                fontSize: "0.8rem",
                color: "#52606D",
                fontWeight: "bold",
                textTransform: "uppercase",
              }}
            >
              ITEMS: {filteredCourses.length}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CLASS DETAIL / OVERVIEW / ASSIGNMENTS TABLE */}
      {currentView === "detail" && selectedCourse && (
        <div
          style={{
            display: "flex",
            minHeight: "calc(100vh - 120px)",
            backgroundColor: "#F3F4F6",
          }}
        >
          {renderClassSidebar()}

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FFFFFF",
            }}
          >
            {renderClassTopBar()}

            {classSubView === "Overview" && (
              <div
                style={{
                  padding: "22px 24px",
                  backgroundColor: "#F9FAFB",
                  flex: 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "14px",
                  }}
                >
                  <h3
                    style={{
                      margin: 0,
                      fontSize: "1.05rem",
                      fontWeight: "600",
                      color: "#111827",
                    }}
                  >
                    Class Overview — {getCourseTitle(selectedCourse)}
                  </h3>
                  <button
                    type="button"
                    onClick={handleSaveClassOverview}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "7px 16px",
                      borderRadius: "6px",
                      fontWeight: "600",
                      cursor: "pointer",
                      fontSize: "0.88rem",
                    }}
                  >
                    Save Overview
                  </button>
                </div>

                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div
                    style={{
                      padding: "8px 14px",
                      backgroundColor: "#F3F4F6",
                      borderBottom: "1px solid #E5E7EB",
                      fontSize: "0.8rem",
                      color: "#6B7280",
                    }}
                  >
                    Class Name
                  </div>
                  <div
                    style={{
                      padding: "12px 14px",
                      fontSize: "0.92rem",
                      fontWeight: "700",
                      color: "#111827",
                    }}
                  >
                    {getCourseTitle(selectedCourse)}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Course Number
                    </div>
                    <input
                      type="text"
                      value={courseNumber}
                      onChange={(e) => setCourseNumber(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        border: "none",
                        outline: "none",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Section
                    </div>
                    <input
                      type="text"
                      value={courseSection}
                      onChange={(e) => setCourseSection(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        border: "none",
                        outline: "none",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Subject
                    </div>
                    <input
                      type="text"
                      value={courseSubject}
                      onChange={(e) => setCourseSubject(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        border: "none",
                        outline: "none",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "140px 200px 1fr",
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Credits
                    </div>
                    <input
                      type="text"
                      value={courseCredits}
                      onChange={(e) => setCourseCredits(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        border: "none",
                        outline: "none",
                        fontSize: "0.9rem",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Grade Level
                    </div>
                    <select
                      value={courseGradeLevel}
                      onChange={(e) => setCourseGradeLevel(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "none",
                        outline: "none",
                        fontSize: "0.9rem",
                        backgroundColor: "#FFFFFF",
                      }}
                    >
                      <option>Unspecified</option>
                      <option>8</option>
                      <option>9</option>
                      <option>10</option>
                      <option>11</option>
                      <option>12</option>
                    </select>
                  </div>
                  <div>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Color
                    </div>
                    <div
                      style={{
                        padding: "8px 14px",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <input
                        type="color"
                        value={courseColor}
                        onChange={(e) => setCourseColor(e.target.value)}
                        style={{
                          width: "115px",
                          height: "28px",
                          border: "none",
                          padding: 0,
                          cursor: "pointer",
                          background: "transparent",
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Show on Portals
                    </div>
                    <div style={{ padding: "10px 14px" }}>
                      <span
                        onClick={() => setShowOnPortals(!showOnPortals)}
                        style={{
                          color: showOnPortals ? "#2E5A36" : "#B81D24",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {showOnPortals ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Include in GPA Calc
                    </div>
                    <div style={{ padding: "10px 14px" }}>
                      <span
                        onClick={() => setIncludeInGpaCalc(!includeInGpaCalc)}
                        style={{
                          color: includeInGpaCalc ? "#2E5A36" : "#B81D24",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {includeInGpaCalc ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Include on Reports
                    </div>
                    <div style={{ padding: "10px 14px" }}>
                      <span
                        onClick={() => setIncludeOnReports(!includeOnReports)}
                        style={{
                          color: includeOnReports ? "#2E5A36" : "#B81D24",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {includeOnReports ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div
                    style={{
                      padding: "7px 14px",
                      backgroundColor: "#F3F4F6",
                      borderBottom: "1px solid #E5E7EB",
                      fontSize: "0.8rem",
                      color: "#6B7280",
                    }}
                  >
                    Description
                  </div>
                  <textarea
                    rows="2"
                    value={courseDescription}
                    onChange={(e) => setCourseDescription(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      border: "none",
                      outline: "none",
                      fontSize: "0.88rem",
                      resize: "vertical",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Grade Scale
                    </div>
                    <div
                      style={{
                        padding: "10px 14px",
                        fontSize: "0.88rem",
                        color: "#374151",
                      }}
                    >
                      <select
                        value={gradeScale}
                        onChange={(e) => setGradeScale(e.target.value)}
                        style={{
                          border: "none",
                          background: "transparent",
                          fontSize: "0.88rem",
                          color: "#374151",
                          outline: "none",
                        }}
                      >
                        <option>Standard Plus Minus</option>
                        <option>Standard Letter</option>
                        <option>Percentage Only</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Grade Weighting
                    </div>
                    <div style={{ padding: "10px 14px" }}>
                      <span
                        onClick={() => setGradeWeighting(!gradeWeighting)}
                        style={{
                          color: gradeWeighting ? "#2E5A36" : "#B81D24",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {gradeWeighting ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                      }}
                    >
                      Drop Scores Policy
                    </div>
                    <div style={{ padding: "10px 14px" }}>
                      <span
                        onClick={() => setDropScoresPolicy(!dropScoresPolicy)}
                        style={{
                          color: dropScoresPolicy ? "#2E5A36" : "#B81D24",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        {dropScoresPolicy ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.85rem",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#F3F4F6",
                          borderBottom: "1px solid #E5E7EB",
                          color: "#6B7280",
                        }}
                      >
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "28%",
                          }}
                        >
                          Assignments
                        </th>
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "14%",
                          }}
                        >
                          T1
                        </th>
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "14%",
                          }}
                        >
                          T2
                        </th>
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "44%",
                          }}
                        >
                          T3
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {["Homework", "Quizzes", "Tests"].map((catLabel, i) => (
                        <tr
                          key={catLabel}
                          style={{
                            borderBottom: i < 2 ? "1px solid #F3F4F6" : "none",
                            color: "#374151",
                          }}
                        >
                          <td style={{ padding: "9px 14px" }}>{catLabel}</td>
                          <td style={{ padding: "9px 14px" }}>
                            {countAssignmentsByCategoryAndTerm(
                              selectedCourse,
                              catLabel,
                              "T1",
                            )}
                          </td>
                          <td style={{ padding: "9px 14px" }}>
                            {countAssignmentsByCategoryAndTerm(
                              selectedCourse,
                              catLabel,
                              "T2",
                            )}
                          </td>
                          <td style={{ padding: "9px 14px" }}>
                            {countAssignmentsByCategoryAndTerm(
                              selectedCourse,
                              catLabel,
                              "T3",
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr 1.6fr",
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                        textAlign: "center",
                      }}
                    >
                      Total Students
                    </div>
                    <div
                      style={{
                        padding: "10px 14px",
                        fontSize: "0.88rem",
                        color: "#374151",
                        textAlign: "center",
                      }}
                    >
                      {totalStudentsCount}
                    </div>
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                        textAlign: "center",
                      }}
                    >
                      Active
                    </div>
                    <div
                      style={{
                        padding: "10px 14px",
                        fontSize: "0.88rem",
                        color: "#374151",
                        textAlign: "center",
                      }}
                    >
                      {activeStudentsCount}
                    </div>
                  </div>
                  <div style={{ borderRight: "1px solid #E5E7EB" }}>
                    <div
                      style={{
                        padding: "7px 14px",
                        backgroundColor: "#F3F4F6",
                        borderBottom: "1px solid #E5E7EB",
                        fontSize: "0.8rem",
                        color: "#6B7280",
                        textAlign: "center",
                      }}
                    >
                      Failing
                    </div>
                    <div
                      style={{
                        padding: "10px 14px",
                        fontSize: "0.88rem",
                        color: "#374151",
                        textAlign: "center",
                      }}
                    >
                      {failingStudentsCount}
                    </div>
                  </div>
                  <div style={{ backgroundColor: "#FFFFFF" }} />
                </div>

                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.85rem",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#F3F4F6",
                          borderBottom: "1px solid #E5E7EB",
                          color: "#6B7280",
                        }}
                      >
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "24%",
                          }}
                        >
                          Students
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T1
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T2
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T3
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          F
                        </th>
                        <th style={{ padding: "8px 14px", width: "12%" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentGradeRows.length === 0 ? (
                        <tr
                          style={{
                            borderBottom: "1px solid #F3F4F6",
                            height: "36px",
                          }}
                        >
                          <td
                            colSpan="10"
                            style={{
                              padding: "8px 14px",
                              color: "#9CA3AF",
                              fontStyle: "italic",
                            }}
                          >
                            No students enrolled in this class yet.
                          </td>
                        </tr>
                      ) : (
                        studentGradeRows.map((row) => (
                          <tr
                            key={row.key}
                            style={{
                              borderBottom: "1px solid #F3F4F6",
                              color: "#6B7280",
                            }}
                          >
                            <td style={{ padding: "9px 14px" }}>{row.name}</td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(row.t1)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(row.t1)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(row.t2)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(row.t2)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(row.t3)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(row.t3)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(row.f)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(row.f)}
                            </td>
                            <td></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    backgroundColor: "#FFFFFF",
                    marginBottom: "16px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.85rem",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#F3F4F6",
                          borderBottom: "1px solid #E5E7EB",
                          color: "#6B7280",
                        }}
                      >
                        <th
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "24%",
                          }}
                        ></th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T1
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T2
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          T3
                        </th>
                        <th
                          colSpan="2"
                          style={{
                            padding: "8px 14px",
                            fontWeight: "500",
                            width: "16%",
                            textAlign: "center",
                          }}
                        >
                          F
                        </th>
                        <th style={{ padding: "8px 14px", width: "12%" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {["Min", "Mean", "Median", "Max"].map((metric, idx) => {
                        const vals = getStatSummary(metric);
                        return (
                          <tr
                            key={metric}
                            style={{
                              borderBottom:
                                idx < 3 ? "1px solid #F3F4F6" : "none",
                              color: "#374151",
                            }}
                          >
                            <td style={{ padding: "9px 14px" }}>{metric}</td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(vals.t1)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(vals.t1)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(vals.t2)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(vals.t2)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(vals.t3)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(vals.t3)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "right" }}
                            >
                              {formatPercent(vals.f)}
                            </td>
                            <td
                              style={{ padding: "9px 8px", textAlign: "left" }}
                            >
                              {scoreToLetterGrade(vals.f)}
                            </td>
                            <td></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleSaveClassOverview}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "7px 16px",
                      borderRadius: "6px",
                      fontWeight: "600",
                      cursor: "pointer",
                      fontSize: "0.88rem",
                    }}
                  >
                    Save Overview
                  </button>
                </div>
              </div>
            )}

            {classSubView === "Assignments" && (
              <div
                style={{
                  padding: "20px 24px",
                  backgroundColor: "#FAF8F6",
                  flex: 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "15px",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        padding: "6px 12px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        background: "#FFF5F0",
                        color: "#B81D24",
                        fontWeight: "600",
                      }}
                    >
                      {getCourseTitle(selectedCourse)}
                    </span>

                    <select
                      value={classAssignmentsPeriodFilter}
                      onChange={(e) =>
                        setClassAssignmentsPeriodFilter(e.target.value)
                      }
                      style={{
                        padding: "6px 12px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        background: "#FFFFFF",
                        color: "#1F2933",
                      }}
                    >
                      <option>All Grading Periods</option>
                      <option>T1</option>
                      <option>T2</option>
                      <option>T3</option>
                    </select>

                    <select
                      value={classAssignmentsCategoryFilter}
                      onChange={(e) =>
                        setClassAssignmentsCategoryFilter(e.target.value)
                      }
                      style={{
                        padding: "6px 12px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        fontSize: "0.85rem",
                        background: "#FFFFFF",
                        color: "#1F2933",
                      }}
                    >
                      <option>All Categories</option>
                      <option>Homework</option>
                      <option>Quizzes</option>
                      <option>Tests</option>
                    </select>

                    <div
                      style={{
                        position: "relative",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <Search
                        size={14}
                        style={{
                          position: "absolute",
                          left: "8px",
                          color: "#52606D",
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Search assignments..."
                        value={classAssignmentsSearch}
                        onChange={(e) =>
                          setClassAssignmentsSearch(e.target.value)
                        }
                        style={{
                          padding: "6px 8px 6px 28px",
                          border: "1px solid #E6DFD8",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          width: "210px",
                          background: "#FFFFFF",
                          color: "#1F2933",
                        }}
                      />
                      {classAssignmentsSearch && (
                        <X
                          size={14}
                          onClick={() => setClassAssignmentsSearch("")}
                          style={{
                            position: "absolute",
                            right: "8px",
                            cursor: "pointer",
                            color: "#52606D",
                          }}
                        />
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCreateAssignmentView(selectedCourse)}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "7px 14px",
                      borderRadius: "6px",
                      fontSize: "0.85rem",
                      cursor: "pointer",
                      fontWeight: "600",
                    }}
                  >
                    + New Assignment
                  </button>
                </div>

                <div
                  style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "8px",
                    border: "1px solid #E6DFD8",
                    borderTop: "3px solid #F7B733",
                    overflow: "visible",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                      fontSize: "0.85rem",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#FFF5F0",
                          borderBottom: "1px solid #E6DFD8",
                          color: "#1F2933",
                        }}
                      >
                        <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                          Assignment
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Grd Prd
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Due
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Type
                        </th>
                        <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                          Class
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Cat
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Value
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Counts
                        </th>
                        <th style={{ padding: "10px 10px", fontWeight: "600" }}>
                          Portal
                        </th>
                        <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                          Avg Grade
                        </th>
                        <th
                          style={{
                            padding: "10px 10px",
                            textAlign: "center",
                            width: "56px",
                          }}
                        ></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredClassAssignments.length === 0 ? (
                        <tr>
                          <td
                            colSpan="11"
                            style={{
                              textAlign: "center",
                              padding: "40px",
                              color: "#52606D",
                              fontStyle: "italic",
                            }}
                          >
                            No assignments found for{" "}
                            {getCourseTitle(selectedCourse)}.
                          </td>
                        </tr>
                      ) : (
                        filteredClassAssignments.map((rowItem, idx) => {
                          const rowKey = rowItem.id ?? idx;
                          return (
                            <tr
                              key={rowKey}
                              style={{
                                borderBottom: "1px solid #FAF8F6",
                                color: "#1F2933",
                              }}
                            >
                              <td
                                onClick={() =>
                                  openTabbedAssignmentDetail(
                                    rowItem.raw,
                                    "Assignment Definition",
                                  )
                                }
                                style={{
                                  padding: "10px 15px",
                                  color: "#B81D24",
                                  cursor: "pointer",
                                  fontWeight: "600",
                                }}
                              >
                                {rowItem.title}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {rowItem.grdPrd}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {rowItem.dateDue}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {rowItem.type}
                              </td>
                              <td style={{ padding: "10px 15px" }}>
                                {rowItem.class}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {rowItem.cat}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {Number(rowItem.value || 0).toFixed(2)}
                              </td>
                              <td
                                style={{
                                  padding: "10px 10px",
                                  color:
                                    rowItem.counts === "No"
                                      ? "#B81D24"
                                      : "#2E5A36",
                                  fontWeight: "600",
                                }}
                              >
                                {rowItem.counts}
                              </td>
                              <td style={{ padding: "10px 10px" }}>
                                {rowItem.portal}
                              </td>
                              <td style={{ padding: "10px 15px" }}>
                                {rowItem.avgPct}
                              </td>
                              <td
                                className="class-assignment-menu-wrap"
                                style={{
                                  padding: "10px 10px",
                                  textAlign: "center",
                                  color: "#52606D",
                                  position: "relative",
                                }}
                              >
                                <span
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenClassAssignmentMenuKey(
                                      openClassAssignmentMenuKey === rowKey
                                        ? null
                                        : rowKey,
                                    );
                                  }}
                                  style={{
                                    cursor: "pointer",
                                    letterSpacing: "2px",
                                    fontWeight: "bold",
                                    padding: "4px 6px",
                                  }}
                                >
                                  •••
                                </span>

                                {openClassAssignmentMenuKey === rowKey && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                      position: "absolute",
                                      right: "14px",
                                      top: "34px",
                                      backgroundColor: "#FFFFFF",
                                      border: "1px solid #E6DFD8",
                                      borderRadius: "6px",
                                      boxShadow: "0 6px 16px rgba(0,0,0,0.12)",
                                      minWidth: "175px",
                                      zIndex: 60,
                                      textAlign: "left",
                                      overflow: "hidden",
                                    }}
                                  >
                                    <div
                                      onClick={() =>
                                        openTabbedAssignmentDetail(
                                          rowItem.raw,
                                          "Student Scores",
                                        )
                                      }
                                      style={{
                                        padding: "9px 14px",
                                        fontSize: "0.85rem",
                                        color: "#1F2933",
                                        cursor: "pointer",
                                      }}
                                    >
                                      Edit / Enter Scores
                                    </div>
                                    <div
                                      onClick={() =>
                                        handleCopyAssignmentFromClass(
                                          rowItem.raw,
                                        )
                                      }
                                      style={{
                                        padding: "9px 14px",
                                        fontSize: "0.85rem",
                                        color: "#1F2933",
                                        cursor: "pointer",
                                      }}
                                    >
                                      Copy
                                    </div>
                                    <div
                                      onClick={() => {
                                        setOpenClassAssignmentMenuKey(null);
                                        handleDeleteAssignment(rowItem.raw);
                                      }}
                                      style={{
                                        padding: "9px 14px",
                                        fontSize: "0.85rem",
                                        color: "#B81D24",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                      }}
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
                  <div
                    style={{
                      padding: "10px 15px",
                      backgroundColor: "#FFFFFF",
                      borderTop: "1px solid #E6DFD8",
                      fontSize: "0.8rem",
                      color: "#52606D",
                      fontWeight: "bold",
                    }}
                  >
                    ITEMS: {filteredClassAssignments.length}
                  </div>
                </div>
              </div>
            )}

            {classSubView !== "Overview" && classSubView !== "Assignments" && (
              <div style={{ padding: "24px", color: "#52606D" }}>
                {getCourseTitle(selectedCourse)} — {classSubView}
              </div>
            )}
          </div>
        </div>
      )}

      {/* FULL TABBED ASSIGNMENT DETAIL / EDIT VIEW */}
      {currentView === "assignment-detail" && selectedCourse && (
        <div
          style={{
            display: "flex",
            minHeight: "calc(100vh - 120px)",
            backgroundColor: "#F3F4F6",
          }}
        >
          {renderClassSidebar()}

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FFFFFF",
            }}
          >
            {renderClassTopBar()}

            <div
              style={{
                padding: "14px 28px 28px",
                backgroundColor: "#FFFFFF",
                flex: 1,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #E6DFD8",
                  marginBottom: "20px",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div
                  style={{ display: "flex", gap: "24px", fontSize: "0.9rem" }}
                >
                  {[
                    "Assignment Definition",
                    "Supplemental Info",
                    "Student Scores",
                    "Student Uploads",
                  ].map((tab) => (
                    <span
                      key={tab}
                      onClick={() => setDetailSubTab(tab)}
                      style={{
                        paddingBottom: "10px",
                        cursor: "pointer",
                        fontWeight: detailSubTab === tab ? "600" : "500",
                        color: detailSubTab === tab ? "#B81D24" : "#52606D",
                        borderBottom:
                          detailSubTab === tab
                            ? "2px solid #F26D3D"
                            : "2px solid transparent",
                        marginBottom: "-1px",
                      }}
                    >
                      {tab}
                    </span>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                    alignItems: "center",
                    paddingBottom: "8px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => importScoresInputRef.current?.click()}
                    style={{
                      backgroundColor: "#FFFFFF",
                      color: "#334E68",
                      border: "1px solid #E6DFD8",
                      padding: "5px 12px",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: "500",
                    }}
                  >
                    Import Scores
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyAssignmentFromClass(activeDetailAssignment)
                    }
                    style={{
                      backgroundColor: "#FFFFFF",
                      color: "#334E68",
                      border: "1px solid #E6DFD8",
                      padding: "5px 12px",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: "500",
                    }}
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteAssignment(activeDetailAssignment)
                    }
                    style={{
                      backgroundColor: "#FFFFFF",
                      color: "#B81D24",
                      border: "1px solid #E6DFD8",
                      padding: "5px 12px",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      fontWeight: "600",
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    disabled={isSavingDetailAssignment}
                    onClick={() => handleSaveTabbedAssignmentDetail(true)}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "6px 16px",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                      cursor: isSavingDetailAssignment
                        ? "not-allowed"
                        : "pointer",
                      fontWeight: "600",
                    }}
                  >
                    {isSavingDetailAssignment ? "Saving..." : "Done"}
                  </button>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginLeft: "6px",
                      color: "#52606D",
                      alignItems: "center",
                    }}
                  >
                    <ArrowLeft
                      size={16}
                      style={{
                        cursor:
                          detailAssignmentIndex > 0 ? "pointer" : "default",
                        opacity: detailAssignmentIndex > 0 ? 1 : 0.4,
                      }}
                      onClick={() => {
                        if (detailAssignmentIndex > 0) {
                          openTabbedAssignmentDetail(
                            filteredClassAssignments[detailAssignmentIndex - 1]
                              .raw,
                            detailSubTab,
                          );
                        }
                      }}
                    />
                    <ArrowRight
                      size={16}
                      style={{
                        cursor:
                          detailAssignmentIndex >= 0 &&
                          detailAssignmentIndex <
                            filteredClassAssignments.length - 1
                            ? "pointer"
                            : "default",
                        opacity:
                          detailAssignmentIndex >= 0 &&
                          detailAssignmentIndex <
                            filteredClassAssignments.length - 1
                            ? 1
                            : 0.4,
                      }}
                      onClick={() => {
                        if (
                          detailAssignmentIndex >= 0 &&
                          detailAssignmentIndex <
                            filteredClassAssignments.length - 1
                        ) {
                          openTabbedAssignmentDetail(
                            filteredClassAssignments[detailAssignmentIndex + 1]
                              .raw,
                            detailSubTab,
                          );
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {detailSubTab === "Assignment Definition" && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                    maxWidth: "1050px",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Assignment Title
                    </label>
                    <input
                      type="text"
                      value={detailFormData.title || ""}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          title: e.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        outline: "none",
                        fontSize: "0.9rem",
                        fontWeight: "700",
                        color: "#1F2933",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "start",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label
                      style={{
                        color: "#334E68",
                        fontSize: "0.85rem",
                        paddingTop: "6px",
                      }}
                    >
                      Description
                    </label>
                    <textarea
                      rows="2"
                      value={detailFormData.description || ""}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          description: e.target.value,
                        })
                      }
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        outline: "none",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                        resize: "vertical",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Class
                    </label>
                    <select
                      value={detailFormData.courseId || ""}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const picked = courses.find(
                          (c) => String(c.id) === String(nextId),
                        );
                        setDetailFormData({
                          ...detailFormData,
                          courseId: nextId,
                          class: picked
                            ? getCourseTitle(picked)
                            : detailFormData.class,
                        });
                      }}
                      style={{
                        width: "240px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        backgroundColor: "#FFFFFF",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {getCourseTitle(c)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Category
                    </label>
                    <select
                      value={detailFormData.cat || "Homework"}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          cat: e.target.value,
                        })
                      }
                      style={{
                        width: "240px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        backgroundColor: "#FFFFFF",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    >
                      <option value="Homework">Homework</option>
                      <option value="Quizzes">Quizzes</option>
                      <option value="Tests">Tests</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Type
                    </label>
                    <select
                      value={detailFormData.typeFull || "Standard"}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          typeFull: e.target.value,
                        })
                      }
                      style={{
                        width: "240px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        backgroundColor: "#FFFFFF",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    >
                      <option value="Standard">Standard</option>
                      <option value="Extra Credit">Extra Credit</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Value (Points)
                    </label>
                    <input
                      type="text"
                      value={detailFormData.value ?? 100}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          value: e.target.value,
                        })
                      }
                      style={{
                        width: "120px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        outline: "none",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Counts?
                    </label>
                    <span
                      onClick={() =>
                        setDetailFormData({
                          ...detailFormData,
                          counts: detailFormData.counts === "No" ? "Yes" : "No",
                        })
                      }
                      style={{
                        color:
                          detailFormData.counts === "No"
                            ? "#B81D24"
                            : "#2E5A36",
                        fontWeight: "600",
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        textDecoration: "underline",
                        width: "fit-content",
                      }}
                    >
                      {detailFormData.counts || "Yes"}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Date Assigned
                    </label>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <input
                        type="date"
                        value={toDateInputValue(detailFormData.dateAssigned)}
                        onChange={(e) =>
                          setDetailFormData({
                            ...detailFormData,
                            dateAssigned: e.target.value,
                          })
                        }
                        style={{
                          width: "210px",
                          padding: "6px 10px",
                          border: "1px solid #E6DFD8",
                          borderRadius: "6px",
                          outline: "none",
                          fontSize: "0.88rem",
                          color: "#1F2933",
                          backgroundColor: "#FFFFFF",
                        }}
                      />
                      {detailFormData.dateAssigned && (
                        <X
                          size={14}
                          onClick={() =>
                            setDetailFormData({
                              ...detailFormData,
                              dateAssigned: "",
                            })
                          }
                          style={{ cursor: "pointer", color: "#52606D" }}
                        />
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Date Due
                    </label>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                      }}
                    >
                      <input
                        type="date"
                        value={toDateInputValue(detailFormData.dateDue)}
                        onChange={(e) =>
                          setDetailFormData({
                            ...detailFormData,
                            dateDue: e.target.value,
                          })
                        }
                        style={{
                          width: "210px",
                          padding: "6px 10px",
                          border: "1px solid #E6DFD8",
                          borderRadius: "6px",
                          outline: "none",
                          fontSize: "0.88rem",
                          color: "#1F2933",
                          backgroundColor: "#FFFFFF",
                        }}
                      />
                      {detailFormData.dateDue && (
                        <X
                          size={14}
                          onClick={() =>
                            setDetailFormData({
                              ...detailFormData,
                              dateDue: "",
                            })
                          }
                          style={{ cursor: "pointer", color: "#52606D" }}
                        />
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Grading Period
                    </label>
                    <select
                      value={detailFormData.gradingPeriodFull || "Trimester 1"}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          gradingPeriodFull: e.target.value,
                        })
                      }
                      style={{
                        width: "240px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        backgroundColor: "#FFFFFF",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    >
                      <option value="Trimester 1">Trimester 1</option>
                      <option value="Trimester 2">Trimester 2</option>
                      <option value="Trimester 3">Trimester 3</option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      borderBottom: "1px solid #FAF8F6",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Grade Scale
                    </label>
                    <select
                      value={detailFormData.gradeScale || "Same as Class"}
                      onChange={(e) =>
                        setDetailFormData({
                          ...detailFormData,
                          gradeScale: e.target.value,
                        })
                      }
                      style={{
                        width: "240px",
                        padding: "6px 10px",
                        border: "1px solid #E6DFD8",
                        borderRadius: "6px",
                        backgroundColor: "#FFFFFF",
                        fontSize: "0.88rem",
                        color: "#1F2933",
                      }}
                    >
                      <option value="Same as Class">Same as Class</option>
                      <option value="Percents Only">Percents Only</option>
                      <option value="Letter Grades Only">
                        Letter Grades Only
                      </option>
                    </select>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      alignItems: "center",
                      paddingBottom: "10px",
                    }}
                  >
                    <label style={{ color: "#334E68", fontSize: "0.85rem" }}>
                      Share On Portals?
                    </label>
                    <span
                      onClick={() =>
                        setDetailFormData({
                          ...detailFormData,
                          portal: detailFormData.portal === "No" ? "Yes" : "No",
                        })
                      }
                      style={{
                        color:
                          detailFormData.portal === "No"
                            ? "#B81D24"
                            : "#2E5A36",
                        fontWeight: "600",
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        textDecoration: "underline",
                        width: "fit-content",
                      }}
                    >
                      {detailFormData.portal || "Yes"}
                    </span>
                  </div>
                </div>
              )}

              {detailSubTab === "Student Scores" &&
                renderScoresGrid(
                  courses.find(
                    (c) => String(c.id) === String(detailFormData.courseId),
                  ) || selectedCourse,
                  detailFormData.value,
                  detailScoreRows,
                  setDetailScoreRows,
                )}

              {detailSubTab !== "Assignment Definition" &&
                detailSubTab !== "Student Scores" && (
                  <div style={{ padding: "24px", color: "#52606D" }}>
                    {detailSubTab} view ready to be configured.
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE ASSIGNMENT VIEW */}
      {currentView === "create-assignment" && (
        <div
          style={{
            padding: "22px 28px",
            backgroundColor: "#FFFFFF",
            minHeight: "calc(100vh - 120px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "1.35rem",
                fontWeight: "600",
                color: "#111827",
              }}
            >
              Create Assignment
            </h2>

            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                type="button"
                disabled={isCreatingAssignment}
                onClick={() => saveAssignmentRecord({ addAnother: true })}
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#EA580C",
                  border: "1px solid #EA580C",
                  padding: "7px 14px",
                  borderRadius: "4px",
                  fontWeight: "500",
                  fontSize: "0.88rem",
                  cursor: isCreatingAssignment ? "not-allowed" : "pointer",
                }}
              >
                Save and Add Another
              </button>

              <button
                type="button"
                disabled={isCreatingAssignment}
                onClick={() => saveAssignmentRecord({ addAnother: false })}
                style={{
                  backgroundColor: "#F26D3D",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "8px 18px",
                  borderRadius: "4px",
                  fontWeight: "600",
                  fontSize: "0.88rem",
                  cursor: isCreatingAssignment ? "not-allowed" : "pointer",
                }}
              >
                {isCreatingAssignment ? "Saving..." : "Save"}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (selectedCourse) {
                    setCurrentView("detail");
                  } else {
                    setCurrentView("list");
                  }
                }}
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#374151",
                  border: "1px solid #D1D5DB",
                  padding: "7px 14px",
                  borderRadius: "4px",
                  fontWeight: "500",
                  fontSize: "0.88rem",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "24px",
              borderBottom: "1px solid #E5E7EB",
              marginBottom: "22px",
              fontSize: "0.9rem",
            }}
          >
            {[
              "Assignment Definition",
              "Supplemental Info",
              "Student Scores",
            ].map((tabName) => {
              const isTabActive = assignmentActiveTab === tabName;
              return (
                <div
                  key={tabName}
                  onClick={() => setAssignmentActiveTab(tabName)}
                  style={{
                    paddingBottom: "10px",
                    cursor: "pointer",
                    fontWeight: isTabActive ? "600" : "500",
                    color: isTabActive ? "#EA580C" : "#6B7280",
                    borderBottom: isTabActive
                      ? "2px solid #EA580C"
                      : "2px solid transparent",
                    marginBottom: "-1px",
                  }}
                >
                  {tabName}
                </div>
              );
            })}
          </div>

          {assignmentActiveTab === "Assignment Definition" && (
            <div
              style={{
                maxWidth: "860px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Assignment Title
                </label>
                <input
                  type="text"
                  value={assignmentTitle}
                  onChange={(e) => setAssignmentTitle(e.target.value)}
                  style={{
                    width: "440px",
                    maxWidth: "100%",
                    padding: "8px 12px",
                    border: "1px solid #FDBA74",
                    backgroundColor: "#FFF7ED",
                    borderRadius: "4px",
                    fontSize: "0.9rem",
                    outline: "none",
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "24px",
                }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    paddingTop: "6px",
                    flexShrink: 0,
                  }}
                >
                  Description
                </label>
                <textarea
                  rows="3"
                  value={assignmentDescription}
                  onChange={(e) => setAssignmentDescription(e.target.value)}
                  style={{
                    width: "440px",
                    maxWidth: "100%",
                    padding: "8px 12px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.9rem",
                    outline: "none",
                    resize: "vertical",
                  }}
                />
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Class
                </label>
                <select
                  value={assignmentClassId}
                  onChange={(e) => {
                    const nextClassId = e.target.value;
                    setAssignmentClassId(nextClassId);
                    const nextCourse = courses.find(
                      (c) => String(c.id) === nextClassId,
                    );
                    initScoreRowsForCourse(nextCourse, {}, studentScoreRows);
                  }}
                  style={{
                    width: "210px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    backgroundColor: "#FFFFFF",
                    color: "#111827",
                  }}
                >
                  <option value="">Select a Class</option>
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {getCourseTitle(c)}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Category
                </label>
                <select
                  value={assignmentCategory}
                  onChange={(e) => setAssignmentCategory(e.target.value)}
                  style={{
                    width: "210px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    backgroundColor: "#FFFFFF",
                    color: "#111827",
                  }}
                >
                  <option value="">Select a Category</option>
                  <option value="Homework">Homework</option>
                  <option value="Quizzes">Quizzes</option>
                  <option value="Tests">Tests</option>
                </select>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Type
                </label>
                <select
                  value={assignmentType}
                  onChange={(e) => setAssignmentType(e.target.value)}
                  style={{
                    width: "210px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    backgroundColor: "#FFFFFF",
                    color: "#111827",
                  }}
                >
                  <option value="Standard">Standard</option>
                  <option value="Extra Credit">Extra Credit</option>
                </select>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Value (Points)
                </label>
                <input
                  type="number"
                  step="any"
                  value={assignmentPoints}
                  onChange={(e) => setAssignmentPoints(e.target.value)}
                  style={{
                    width: "120px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    color: "#111827",
                  }}
                />
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Counts?
                </label>
                <span
                  onClick={() => setAssignmentCounts(!assignmentCounts)}
                  style={{
                    color: assignmentCounts ? "#2E5A36" : "#B81D24",
                    fontWeight: "600",
                    textDecoration: "underline",
                    fontSize: "0.88rem",
                    cursor: "pointer",
                  }}
                >
                  {assignmentCounts ? "Yes" : "No"}
                </span>
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Date Assigned
                </label>
                <input
                  type="date"
                  value={assignmentDateAssigned}
                  onChange={(e) => setAssignmentDateAssigned(e.target.value)}
                  style={{
                    width: "180px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    color: "#111827",
                  }}
                />
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Date Due
                </label>
                <input
                  type="date"
                  value={assignmentDueDate}
                  onChange={(e) => setAssignmentDueDate(e.target.value)}
                  style={{
                    width: "180px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    color: "#111827",
                  }}
                />
              </div>

              <div
                style={{ display: "flex", alignItems: "center", gap: "24px" }}
              >
                <label
                  style={{
                    width: "140px",
                    fontSize: "0.88rem",
                    color: "#4B5563",
                    flexShrink: 0,
                  }}
                >
                  Grading Period
                </label>
                <select
                  value={assignmentGradingPeriod}
                  onChange={(e) => setAssignmentGradingPeriod(e.target.value)}
                  style={{
                    width: "210px",
                    padding: "7px 10px",
                    border: "1px solid #D1D5DB",
                    borderRadius: "4px",
                    fontSize: "0.88rem",
                    backgroundColor: "#FFFFFF",
                    color: "#111827",
                  }}
                >
                  <option value="T1">T1</option>
                  <option value="T2">T2</option>
                  <option value="T3">T3</option>
                </select>
              </div>
            </div>
          )}

          {assignmentActiveTab === "Supplemental Info" && (
            <div style={{ maxWidth: "720px" }}>
              <label
                style={{
                  display: "block",
                  fontSize: "0.88rem",
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: "8px",
                }}
              >
                Supplemental Information
              </label>
              <textarea
                rows="5"
                value={assignmentSupplementalInfo}
                onChange={(e) => setAssignmentSupplementalInfo(e.target.value)}
                placeholder="Add instructions, rubric notes, or links..."
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #D1D5DB",
                  borderRadius: "4px",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}

          {assignmentActiveTab === "Student Scores" &&
            renderScoresGrid(
              createAssignmentCourseObj,
              createAssignmentMaxPts,
              studentScoreRows,
              setStudentScoreRows,
            )}
        </div>
      )}

      {/* ENTER / EDIT SCORES VIEW */}
      {currentView === "enter-scores" && selectedCourse && (
        <div
          style={{
            display: "flex",
            minHeight: "calc(100vh - 120px)",
            backgroundColor: "#F3F4F6",
          }}
        >
          {renderClassSidebar()}

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FFFFFF",
            }}
          >
            {renderClassTopBar()}

            <div style={{ padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "18px",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "14px" }}
                >
                  <h3
                    style={{ margin: 0, fontSize: "1.15rem", color: "#111827" }}
                  >
                    Enter Scores — {getCourseTitle(selectedCourse)}
                  </h3>
                  <select
                    value={scoreAssignmentId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setScoreAssignmentId(nextId);
                      const found = selectedCourseAssignments.find(
                        (a) => String(a.id) === nextId,
                      );
                      loadScoreDraftsForAssignment(found);
                    }}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "4px",
                      border: "1px solid #D1D5DB",
                      backgroundColor: "#FFFFFF",
                      fontSize: "0.88rem",
                      color: "#111827",
                    }}
                  >
                    {selectedCourseAssignments.length === 0 ? (
                      <option value="">No assignments yet</option>
                    ) : (
                      selectedCourseAssignments.map((a, idx) => (
                        <option key={a.id ?? idx} value={String(a.id ?? idx)}>
                          {a.title || a.name || `Assignment ${idx + 1}`}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    disabled={isSavingScores || !activeScoreAssignment}
                    onClick={handleSaveAssignmentScores}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "7px 16px",
                      borderRadius: "4px",
                      fontWeight: "600",
                      fontSize: "0.88rem",
                      cursor:
                        isSavingScores || !activeScoreAssignment
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    {isSavingScores ? "Saving..." : "Save Scores"}
                  </button>

                  {activeScoreAssignment && (
                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteAssignment(activeScoreAssignment)
                      }
                      style={{
                        backgroundColor: "#FFFFFF",
                        color: "#B81D24",
                        border: "1px solid #E6DFD8",
                        padding: "7px 14px",
                        borderRadius: "4px",
                        fontWeight: "500",
                        fontSize: "0.88rem",
                        cursor: "pointer",
                      }}
                    >
                      Delete Assignment
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openClassDetail(selectedCourse, "Overview")}
                    style={{
                      backgroundColor: "#FFFFFF",
                      color: "#374151",
                      border: "1px solid #D1D5DB",
                      padding: "7px 14px",
                      borderRadius: "4px",
                      fontSize: "0.88rem",
                      cursor: "pointer",
                    }}
                  >
                    Back to Overview
                  </button>
                </div>
              </div>

              {!activeScoreAssignment ? (
                <div
                  style={{
                    padding: "24px",
                    border: "1px solid #E5E7EB",
                    borderRadius: "6px",
                    color: "#6B7280",
                  }}
                >
                  Create an assignment first to enter student scores for{" "}
                  {getCourseTitle(selectedCourse)}.
                </div>
              ) : (
                <div
                  style={{
                    border: "1px solid #E5E7EB",
                    borderRadius: "6px",
                    overflow: "hidden",
                    maxWidth: "760px",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "0.88rem",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: "#FFF5F0",
                          borderBottom: "1px solid #E5E7EB",
                          color: "#1F2933",
                        }}
                      >
                        <th style={{ padding: "10px 14px" }}>Student</th>
                        <th style={{ padding: "10px 14px", width: "160px" }}>
                          Score (/ {activeScoreMaxPoints})
                        </th>
                        <th style={{ padding: "10px 14px", width: "140px" }}>
                          Percentage
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledOverviewStudents.length === 0 ? (
                        <tr>
                          <td
                            colSpan="3"
                            style={{
                              padding: "18px",
                              color: "#6B7280",
                              fontStyle: "italic",
                            }}
                          >
                            No students enrolled in this class yet.
                          </td>
                        </tr>
                      ) : (
                        enrolledOverviewStudents.map((st, i) => {
                          const sid = String(st.id ?? i);
                          const rawVal = scoreDrafts[sid] ?? "";
                          const numVal = rawVal === "" ? null : Number(rawVal);
                          const pctVal =
                            numVal !== null && !Number.isNaN(numVal)
                              ? (numVal / activeScoreMaxPoints) * 100
                              : null;

                          return (
                            <tr
                              key={sid}
                              style={{ borderBottom: "1px solid #F3F4F6" }}
                            >
                              <td
                                style={{
                                  padding: "10px 14px",
                                  fontWeight: "500",
                                }}
                              >
                                {getStudentDisplayName(st)}
                              </td>
                              <td style={{ padding: "10px 14px" }}>
                                <input
                                  type="number"
                                  step="any"
                                  value={rawVal}
                                  onChange={(e) =>
                                    setScoreDrafts((prev) => ({
                                      ...prev,
                                      [sid]: e.target.value,
                                    }))
                                  }
                                  style={{
                                    width: "110px",
                                    padding: "6px 8px",
                                    border: "1px solid #D1D5DB",
                                    borderRadius: "4px",
                                  }}
                                />
                              </td>
                              <td
                                style={{
                                  padding: "10px 14px",
                                  color: "#374151",
                                }}
                              >
                                {pctVal !== null
                                  ? `${pctVal.toFixed(2)}%`
                                  : "—"}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: CLASS ROSTER */}
      {currentView === "roster" && selectedCourse && (
        <div
          style={{
            display: "flex",
            minHeight: "calc(100vh - 120px)",
            backgroundColor: "#F3F4F6",
          }}
        >
          {renderClassSidebar()}

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FFFFFF",
            }}
          >
            {renderClassTopBar()}

            <div style={{ padding: "25px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <h3
                  style={{
                    fontSize: "1.1rem",
                    color: "#1F2933",
                    fontWeight: "600",
                    margin: 0,
                  }}
                >
                  Students Assigned To {getCourseTitle(selectedCourse)}
                </h3>

                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    disabled={isSavingRoster}
                    onClick={handleSaveRoster}
                    style={{
                      backgroundColor: "#F26D3D",
                      color: "#FFFFFF",
                      border: "none",
                      padding: "7px 16px",
                      borderRadius: "6px",
                      fontWeight: "600",
                      cursor: isSavingRoster ? "not-allowed" : "pointer",
                      fontSize: "0.9rem",
                    }}
                  >
                    {isSavingRoster ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentView("list")}
                    style={{
                      backgroundColor: "#FFFFFF",
                      color: "#334E68",
                      border: "1px solid #E6DFD8",
                      padding: "6px 16px",
                      borderRadius: "6px",
                      fontWeight: "500",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>

              <div
                style={{ display: "flex", gap: "12px", marginBottom: "16px" }}
              >
                <select
                  value={rosterStudentFilter}
                  onChange={(e) => setRosterStudentFilter(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #E6DFD8",
                    backgroundColor: "#FFFFFF",
                    fontSize: "0.85rem",
                    color: "#1F2933",
                  }}
                >
                  <option>Assigned Only</option>
                  <option>All Students</option>
                  <option>Unassigned Only</option>
                </select>

                <select
                  value={rosterGradeFilter}
                  onChange={(e) => setRosterGradeFilter(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #E6DFD8",
                    backgroundColor: "#FFFFFF",
                    fontSize: "0.85rem",
                    color: "#1F2933",
                  }}
                >
                  <option>All Grade Levels</option>
                  <option>Unspecified</option>
                  <option>8</option>
                  <option>9</option>
                  <option>10</option>
                  <option>11</option>
                  <option>12</option>
                </select>
              </div>

              <div
                style={{
                  border: "1px solid #E6DFD8",
                  borderRadius: "6px",
                  overflow: "hidden",
                  marginBottom: "18px",
                }}
              >
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "0.9rem",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: "#FFF5F0",
                        borderBottom: "1px solid #E6DFD8",
                        color: "#1F2933",
                        fontSize: "0.85rem",
                      }}
                    >
                      <th style={{ padding: "10px 14px", width: "44px" }}>
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          style={{
                            width: "15px",
                            height: "15px",
                            cursor: "pointer",
                          }}
                        />
                      </th>
                      <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                        Student
                      </th>
                      <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                        Grade Level
                      </th>
                      <th style={{ padding: "10px 15px", fontWeight: "600" }}>
                        Email Address
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRosterStudents.length === 0 ? (
                      <tr>
                        <td
                          colSpan="4"
                          style={{
                            padding: "28px",
                            textAlign: "center",
                            color: "#52606D",
                            fontStyle: "italic",
                          }}
                        >
                          No students assigned to this class yet. Switch filter
                          to &quot;All Students&quot; to enroll more.
                        </td>
                      </tr>
                    ) : (
                      visibleRosterStudents.map((student, idx) => {
                        const idStr = String(student.id);
                        const checked = selectedStudentIds.includes(idStr);
                        return (
                          <tr
                            key={student.id ?? idx}
                            onClick={() => toggleStudentSelection(student.id)}
                            style={{
                              borderBottom: "1px solid #FAF8F6",
                              backgroundColor: checked ? "#FFF9F6" : "#FFFFFF",
                              cursor: "pointer",
                            }}
                          >
                            <td style={{ padding: "11px 14px" }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {}}
                                style={{
                                  width: "15px",
                                  height: "15px",
                                  cursor: "pointer",
                                }}
                              />
                            </td>
                            <td
                              style={{
                                padding: "11px 15px",
                                color: "#1F2933",
                                fontWeight: checked ? "600" : "400",
                              }}
                            >
                              {getStudentDisplayName(student)}
                            </td>
                            <td
                              style={{ padding: "11px 15px", color: "#334E68" }}
                            >
                              {student.gradeLevel ||
                                student.grade ||
                                "Unspecified"}
                            </td>
                            <td
                              style={{ padding: "11px 15px", color: "#F26D3D" }}
                            >
                              {student.email || ""}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                <div
                  style={{
                    padding: "10px 15px",
                    backgroundColor: "#FFFFFF",
                    borderTop: "1px solid #E6DFD8",
                    fontSize: "0.8rem",
                    color: "#52606D",
                    fontWeight: "600",
                  }}
                >
                  {selectedStudentIds.length} assigned (
                  {visibleRosterStudents.length} shown)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: ADD CLASS SCREEN */}
      {currentView === "add" && (
        <AddClassesPanel
          apiBase={API_BASE}
          resolveGradebookOwner={resolveGradebookOwner}
          withGradebookQuery={withGradebookQuery}
          onCancel={() => setCurrentView("list")}
          onErrorNotice={(modalCfg) => setNoticeModal(modalCfg)}
          onClassesCreated={(createdCourses) => {
            setCourses((prev) => [...prev, ...createdCourses]);
            setCurrentView("list");
            notifyDashboardChange();
            showToast(
              createdCourses.length === 1
                ? "Class created successfully!"
                : `${createdCourses.length} classes created successfully!`,
            );
          }}
        />
      )}

      {/* VIEW 5: COPY CLASSES SCREEN */}
      {currentView === "copy" && (
        <div
          style={{
            padding: "25px",
            backgroundColor: "#FFFFFF",
            minHeight: "calc(100vh - 120px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Copy Classes</h2>
            <button
              type="button"
              onClick={() => setCurrentView("list")}
              style={{
                backgroundColor: "#FFFFFF",
                color: "#334E68",
                border: "1px solid #E6DFD8",
                padding: "6px 14px",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Back to Classes
            </button>
          </div>
          <p style={{ color: "#52606D", fontSize: "0.9rem" }}>
            Select an existing class or term to duplicate into your current
            gradebook.
          </p>
        </div>
      )}

      {/* CUSTOM HIBISCUS CONFIRMATION MODAL */}
      {confirmModal && (
        <div
          onClick={() => setConfirmModal(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(31, 41, 51, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E6DFD8",
              borderTop: "4px solid #B81D24",
              borderRadius: "10px",
              boxShadow: "0 12px 30px rgba(0, 0, 0, 0.18)",
              width: "100%",
              maxWidth: "400px",
              padding: "20px 24px",
              color: "#1F2933",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h4
                style={{
                  margin: 0,
                  fontSize: "1.05rem",
                  fontWeight: "600",
                  color: "#B81D24",
                }}
              >
                {confirmModal.title || "Confirm Action"}
              </h4>
              <X
                size={16}
                onClick={() => setConfirmModal(null)}
                style={{ cursor: "pointer", color: "#52606D" }}
              />
            </div>

            <p
              style={{
                margin: "0 0 20px 0",
                fontSize: "0.9rem",
                color: "#334E68",
                lineHeight: 1.45,
              }}
            >
              {confirmModal.message}
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#334E68",
                  border: "1px solid #E6DFD8",
                  padding: "7px 16px",
                  borderRadius: "6px",
                  fontSize: "0.85rem",
                  fontWeight: "500",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={confirmModal.onConfirm}
                style={{
                  backgroundColor: "#B81D24",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "7px 18px",
                  borderRadius: "6px",
                  fontSize: "0.85rem",
                  fontWeight: "600",
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(184, 29, 36, 0.25)",
                }}
              >
                {confirmModal.confirmLabel || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM HIBISCUS NOTICE MODAL */}
      {noticeModal && (
        <div
          onClick={closeNoticeModal}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(31, 41, 51, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E6DFD8",
              borderTop: "4px solid #F26D3D",
              borderRadius: "10px",
              boxShadow: "0 12px 30px rgba(0, 0, 0, 0.18)",
              width: "100%",
              maxWidth: "400px",
              padding: "20px 24px",
              color: "#1F2933",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "10px",
              }}
            >
              <h4
                style={{
                  margin: 0,
                  fontSize: "1.05rem",
                  fontWeight: "600",
                  color: "#B81D24",
                }}
              >
                {noticeModal.title || "Hibiscus Notice"}
              </h4>
              <X
                size={16}
                onClick={closeNoticeModal}
                style={{ cursor: "pointer", color: "#52606D" }}
              />
            </div>

            <p
              style={{
                margin: "0 0 18px 0",
                fontSize: "0.9rem",
                color: "#334E68",
                lineHeight: 1.45,
              }}
            >
              {noticeModal.message}
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                autoFocus
                onClick={closeNoticeModal}
                style={{
                  backgroundColor: "#F26D3D",
                  color: "#FFFFFF",
                  border: "none",
                  padding: "7px 20px",
                  borderRadius: "6px",
                  fontSize: "0.85rem",
                  fontWeight: "600",
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(242, 109, 61, 0.25)",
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
