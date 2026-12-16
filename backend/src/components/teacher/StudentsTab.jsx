import React, { useState, useEffect, useCallback } from 'react';
import {
  Printer,
  Download,
  MoreVertical,
  ArrowLeft,
  Search,
  X,
  Zap,
  FileText
} from 'lucide-react';
import {
  useGradebookOptions,
  calculateWeightedGradePercentage
} from './options/gradebookOptionsStore';

const API_BASE = 'http://localhost:8080/api';

const GUARDIAN_FIELD_DEFS = [
  { label: 'Name', suffix: 'Name' },
  { label: 'Email', suffix: 'Email' },
  { label: 'Relationship', suffix: 'Relationship' },
  { label: 'Marital Status', suffix: 'MaritalStatus' },
  { label: 'Home Phone', suffix: 'HomePhone' },
  { label: 'Mobile Phone', suffix: 'MobilePhone' },
  { label: 'Work Phone', suffix: 'WorkPhone' },
  { label: 'Street Address 1', suffix: 'Address1' },
  { label: 'Street Address 2', suffix: 'Address2' },
  { label: 'City', suffix: 'City' },
  { label: 'State', suffix: 'State' },
  { label: 'Zip Code', suffix: 'Zip' },
  { label: 'Country', suffix: 'Country' }
];

const buildEmptyGuardianForm = (student = {}, index = 1) => {
  const prefix = `g${index}`;
  const out = {};
  GUARDIAN_FIELD_DEFS.forEach(({ suffix }) => {
    const key = `${prefix}${suffix}`;
    if (index === 1 && suffix === 'Zip') {
      out[key] = student.g1Zip || student.g1ZipCode || '';
    } else {
      out[key] = student[key] || '';
    }
  });
  return out;
};

const resolveAssignmentCategoryName = (assignment, categoriesSection) => {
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

export default function StudentsTab({ teacherUsername, tenantId, tabResetKey = 0 }) {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [allAvailableCourses, setAllAvailableCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All Students');
  const [currentView, setCurrentView] = useState('list');
  const [quickInputText, setQuickInputText] = useState('');

  const [openMenuStudentId, setOpenMenuStudentId] = useState(null);
  const [assigningStudent, setAssigningStudent] = useState(null);
  const [checkedCourseIds, setCheckedCourseIds] = useState([]);
  const [isSavingClasses, setIsSavingClasses] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [profileSubView, setProfileSubView] = useState('Overview');
  const [profileTabSection, setProfileTabSection] = useState('Student Profile');

  const [formData, setFormData] = useState({});
  const [formErrorMessage, setFormErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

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

  const activeGradebook = resolveGradebookOwner();
  const gradebookOptions = useGradebookOptions(activeGradebook, activeGradebook);

  const withGradebookQuery = useCallback(
    (url) => {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}tenantId=${encodeURIComponent(activeGradebook)}&teacherUsername=${encodeURIComponent(activeGradebook)}`;
    },
    [activeGradebook]
  );

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const resetToStudentsList = useCallback(() => {
    setCurrentView('list');
    setSelectedStudent(null);
    setOpenMenuStudentId(null);
    setAssigningStudent(null);
    setCheckedCourseIds([]);
    setProfileSubView('Overview');
    setProfileTabSection('Student Profile');
    setFormErrorMessage('');
  }, []);

  const [basicRows, setBasicRows] = useState(
    Array.from({ length: 12 }, () => ({
      lastName: '',
      firstName: '',
      middleName: '',
      suffix: '',
      idNumber: '',
      gradeLevel: 'Unspecified',
      email: ''
    }))
  );

  const normalizeList = (data, keyName = '') => {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.content)) return data.content;
    if (keyName && data && Array.isArray(data[keyName])) return data[keyName];
    if (data && Array.isArray(data.students)) return data.students;
    if (data && Array.isArray(data.courses)) return data.courses;
    if (data && Array.isArray(data.assignments)) return data.assignments;
    return [];
  };

  const belongsToActiveGradebook = useCallback(
    (item) => {
      const itemTenant = item?.tenantId ? String(item.tenantId).trim().toLowerCase() : '';
      const itemOwner = item?.teacherUsername ? String(item.teacherUsername).trim().toLowerCase() : '';
      const ownerValue = itemOwner || itemTenant;

      if (!ownerValue) {
        return activeGradebook === 'mrwoo';
      }
      return ownerValue === activeGradebook || itemTenant === activeGradebook;
    },
    [activeGradebook]
  );

  const fetchStudents = useCallback(() => {
    fetch(withGradebookQuery(`${API_BASE}/students`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'students');
        const scoped = list.filter(belongsToActiveGradebook);
        setStudents(scoped);
      })
      .catch((err) => console.log('Students fetch error:', err));
  }, [withGradebookQuery, belongsToActiveGradebook]);

  const fetchCoursesAndAssignments = useCallback(() => {
    fetch(`${API_BASE}/courses`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'courses');
        setAllAvailableCourses(list);
        const scopedCourses = list.filter(belongsToActiveGradebook);
        setCourses(scopedCourses.length > 0 ? scopedCourses : list);
      })
      .catch((err) => console.log('Courses fetch error:', err));

    fetch(withGradebookQuery(`${API_BASE}/assignments`))
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'assignments');
        setAssignments(list.filter(belongsToActiveGradebook));
      })
      .catch((err) => console.log('Assignments fetch error:', err));
  }, [withGradebookQuery, belongsToActiveGradebook]);

  useEffect(() => {
    fetchStudents();
    fetchCoursesAndAssignments();
  }, [fetchStudents, fetchCoursesAndAssignments]);

  useEffect(() => {
    if (tabResetKey > 0) {
      resetToStudentsList();
    }
  }, [tabResetKey, resetToStudentsList]);

  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (!e.target.closest('.student-row-menu-wrap')) {
        setOpenMenuStudentId(null);
      }
      const targetEl = e.target.closest('a, button, span, div');
      const rawText = targetEl ? (targetEl.innerText || targetEl.textContent || '').trim() : '';
      if (rawText === 'Students' && !e.target.closest('#students-tab-root')) {
        resetToStudentsList();
      }
    };
    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, [resetToStudentsList]);

  const isStudentEnrolledInCourse = useCallback((student, course) => {
    if (!student || !course || !Array.isArray(course.students)) return false;
    return course.students.some((enrolled) => {
      if (typeof enrolled === 'object' && enrolled !== null) {
        if (student.id != null && enrolled.id != null && String(student.id) === String(enrolled.id)) {
          return true;
        }
        if (
          student.email &&
          enrolled.email &&
          student.email.trim().toLowerCase() === enrolled.email.trim().toLowerCase()
        ) {
          return true;
        }
      }
      return false;
    });
  }, []);

  const handleOpenAssignChecklist = (student) => {
    setOpenMenuStudentId(null);
    setAssigningStudent(student);

    fetch(`${API_BASE}/courses`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = normalizeList(data, 'courses');
        setAllAvailableCourses(list);
        const alreadyEnrolledIds = list
          .filter((course) => isStudentEnrolledInCourse(student, course))
          .map((course) => String(course.id));
        setCheckedCourseIds(alreadyEnrolledIds);
      })
      .catch((err) => {
        console.error('Error loading classes for checklist:', err);
        const fallbackList = allAvailableCourses.length > 0 ? allAvailableCourses : courses;
        const alreadyEnrolledIds = fallbackList
          .filter((course) => isStudentEnrolledInCourse(student, course))
          .map((course) => String(course.id));
        setCheckedCourseIds(alreadyEnrolledIds);
      });

    setCurrentView('assign-classes');
  };

  const toggleCourseCheckbox = (courseId) => {
    const idStr = String(courseId);
    setCheckedCourseIds((prev) =>
      prev.includes(idStr) ? prev.filter((item) => item !== idStr) : [...prev, idStr]
    );
  };

  const handleSaveClassChecklist = () => {
    if (!assigningStudent || !assigningStudent.id) return;

    const coursePool = allAvailableCourses.length > 0 ? allAvailableCourses : courses;
    const initiallyEnrolledIds = coursePool
      .filter((course) => isStudentEnrolledInCourse(assigningStudent, course))
      .map((course) => String(course.id));

    const toAddIds = checkedCourseIds.filter((id) => !initiallyEnrolledIds.includes(id));

    if (toAddIds.length === 0) {
      setCurrentView('list');
      setAssigningStudent(null);
      showToast('Class assignments up to date.');
      return;
    }

    setIsSavingClasses(true);
    Promise.all(
      toAddIds.map((courseId) =>
        fetch(`${API_BASE}/courses/${courseId}/students/${assigningStudent.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' }
        }).then(async (res) => {
          if (!res.ok) {
            const text = await res.text();
            throw new Error(text || 'Failed to assign class');
          }
          return res.json();
        })
      )
    )
      .then(() => {
        setIsSavingClasses(false);
        setCurrentView('list');
        setAssigningStudent(null);
        fetchCoursesAndAssignments();
        fetchStudents();
        window.dispatchEvent(new Event('hibiscus:data-changed'));
        showToast('Classes assigned to student successfully!');
      })
      .catch((err) => {
        setIsSavingClasses(false);
        console.error('Error saving class assignments:', err);
        alert('Could not save class assignments.');
      });
  };

  const getEnrolledCoursesForStudent = (student) => {
    if (!student) return [];
    const pool = allAvailableCourses.length > 0 ? allAvailableCourses : courses;
    return pool.filter((course) => isStudentEnrolledInCourse(student, course));
  };

  const computePeriodGradeForCourse = (student, course, periodKey) => {
    if (!student || !course) return '';
    const courseId = course.id;
    const courseTitle = (course.title || course.className || '').trim().toLowerCase();

    const matchingAssignments = assignments.filter((a) => {
      const aCourseId = a?.course?.id ?? a?.courseId;
      const aCourseTitle = (a?.course?.title || a?.courseName || a?.className || '')
        .trim()
        .toLowerCase();
      const sameCourse =
        (courseId != null && aCourseId != null && String(courseId) === String(aCourseId)) ||
        (courseTitle && aCourseTitle && courseTitle === aCourseTitle);

      if (!sameCourse) return false;

      if (!periodKey || periodKey === 'F') return true;
      const rawPeriod = String(a?.gradingPeriod || a?.period || a?.term || 'T1')
        .trim()
        .toUpperCase();
      if (periodKey === 'T1') return rawPeriod === 'T1' || rawPeriod === 'TRIMESTER 1' || rawPeriod === '1';
      if (periodKey === 'T2') return rawPeriod === 'T2' || rawPeriod === 'TRIMESTER 2' || rawPeriod === '2';
      if (periodKey === 'T3') return rawPeriod === 'T3' || rawPeriod === 'TRIMESTER 3' || rawPeriod === '3';
      return rawPeriod === periodKey;
    });

    if (matchingAssignments.length === 0) return '';

    const scoredItems = [];

    matchingAssignments.forEach((a) => {
      const maxScore = Number(a?.maxScore ?? a?.pointsPossible ?? a?.value ?? 100);
      if (!maxScore || maxScore <= 0) return;

      let studentScore = null;
      if (Array.isArray(a?.grades)) {
        const foundGrade = a.grades.find(
          (g) =>
            (g?.studentId != null && String(g.studentId) === String(student.id)) ||
            (g?.student?.id != null && String(g.student.id) === String(student.id))
        );
        if (foundGrade && foundGrade.score != null && foundGrade.score !== '') {
          studentScore = Number(foundGrade.score);
        }
      } else if (a?.scores && student.id != null && a.scores[String(student.id)] != null) {
        studentScore = Number(a.scores[String(student.id)]);
      } else if (a?.score != null && a.score !== '') {
        studentScore = Number(a.score);
      }

      if (studentScore !== null && !Number.isNaN(studentScore)) {
        scoredItems.push({
          category: resolveAssignmentCategoryName(a, gradebookOptions?.assignmentCategories),
          earned: studentScore,
          possible: maxScore
        });
      }
    });

    const pct = calculateWeightedGradePercentage(scoredItems, gradebookOptions?.assignmentCategories);
    if (pct === null || pct === undefined || Number.isNaN(pct)) return '';
    return `${pct.toFixed(2)}%`;
  };

  const handleQuickSave = () => {
    setFormErrorMessage('');
    const lines = quickInputText.split('\n').filter((line) => line.trim() !== '');
    if (lines.length === 0) {
      setFormErrorMessage('Please enter at least one student name.');
      return;
    }

    const gradebookForSave = resolveGradebookOwner();

    const parsePromises = lines.map((line) => {
      let firstName = '';
      let lastName = '';
      const trimmed = line.trim();

      if (trimmed.includes(',')) {
        const parts = trimmed.split(',');
        lastName = parts[0].trim();
        firstName = parts[1] ? parts[1].trim() : '';
      } else {
        const parts = trimmed.split(/\s+/);
        firstName = parts[0] || '';
        lastName = parts.slice(1).join(' ') || '';
      }

      const generatedEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@school.com`;
      const payload = {
        firstName: firstName,
        lastName: lastName,
        name: `${lastName}${firstName ? ', ' + firstName : ''}`,
        gradeLevel: '',
        gender: '',
        nickname: '',
        email: generatedEmail,
        gpa: 0.0,
        tenantId: gradebookForSave,
        teacherUsername: gradebookForSave
      };

      return fetch(withGradebookQuery(`${API_BASE}/students`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          const err = new Error(text || 'Failed to save student');
          err.email = generatedEmail;
          err.status = res.status;
          throw err;
        }
        return res.text();
      });
    });

    Promise.all(parsePromises)
      .then(() => {
        fetchStudents();
        setQuickInputText('');
        setCurrentView('list');
        window.dispatchEvent(new Event('hibiscus:data-changed'));
        showToast('Students added successfully!');
      })
      .catch((err) => {
        console.error('Error saving quick students:', err);
        const rawMsg = String(err?.message || '');
        if (err?.status === 409 || /duplicate entry|unique constraint|already exists/i.test(rawMsg)) {
          setFormErrorMessage(
            `The email "${err.email || ''}" is already taken by another student. Use a different email address.`
          );
        } else {
          setFormErrorMessage('Could not save student(s). Please check the details and try again.');
        }
      });
  };

  const handleRowChange = (index, field, value) => {
    if (formErrorMessage) {
      setFormErrorMessage('');
    }
    const updated = [...basicRows];
    updated[index][field] = value;
    setBasicRows(updated);
  };

  const handleAddMoreRows = () => {
    setBasicRows([
      ...basicRows,
      ...Array.from({ length: 5 }, () => ({
        lastName: '',
        firstName: '',
        middleName: '',
        suffix: '',
        idNumber: '',
        gradeLevel: 'Unspecified',
        email: ''
      }))
    ]);
  };

  const handleBasicSave = () => {
    setFormErrorMessage('');
    const filledRows = basicRows.filter(
      (row) => row.lastName.trim() !== '' || row.firstName.trim() !== '' || row.email.trim() !== ''
    );

    if (filledRows.length === 0) {
      setFormErrorMessage('Please enter details for at least one student.');
      return;
    }

    const seenEmailsInBatch = new Set();
    for (const row of filledRows) {
      const effectiveEmail = (
        row.email.trim() || `${row.firstName.trim().toLowerCase()}.${row.lastName.trim().toLowerCase()}@school.com`
      ).toLowerCase();

      if (seenEmailsInBatch.has(effectiveEmail)) {
        setFormErrorMessage(
          `The email "${effectiveEmail}" is entered more than once in this form.`
        );
        return;
      }
      seenEmailsInBatch.add(effectiveEmail);

      const existsInRoster = students.some(
        (st) => String(st.email || '').trim().toLowerCase() === effectiveEmail
      );
      if (existsInRoster) {
        setFormErrorMessage(
          `The email "${effectiveEmail}" is already taken by another student.`
        );
        return;
      }
    }

    const gradebookForSave = resolveGradebookOwner();

    const savePromises = filledRows.map((row) => {
      const finalEmail =
        row.email.trim() ||
        `${row.firstName.trim().toLowerCase()}.${row.lastName.trim().toLowerCase()}@school.com`;
      const payload = {
        firstName: row.firstName,
        lastName: row.lastName,
        middleName: row.middleName,
        suffix: row.suffix,
        studentIdNumber: row.idNumber,
        gradeLevel: row.gradeLevel === 'Unspecified' ? '' : row.gradeLevel,
        email: finalEmail,
        name: `${row.lastName}${row.firstName ? ', ' + row.firstName : ''}`,
        gpa: 0.0,
        tenantId: gradebookForSave,
        teacherUsername: gradebookForSave
      };

      return fetch(withGradebookQuery(`${API_BASE}/students`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(async (res) => {
        if (!res.ok) {
          const text = await res.text();
          const err = new Error(text || 'Failed to save student');
          err.email = finalEmail;
          err.status = res.status;
          throw err;
        }
        return res.text();
      });
    });

    Promise.all(savePromises)
      .then(() => {
        fetchStudents();
        setCurrentView('list');
        window.dispatchEvent(new Event('hibiscus:data-changed'));
        showToast('Students added successfully!');
        setBasicRows(
          Array.from({ length: 12 }, () => ({
            lastName: '',
            firstName: '',
            middleName: '',
            suffix: '',
            idNumber: '',
            gradeLevel: 'Unspecified',
            email: ''
          }))
        );
      })
      .catch((err) => {
        console.error('Error saving basic students:', err);
        const rawMsg = String(err?.message || '');
        if (err?.status === 409 || /duplicate entry|unique constraint|already exists/i.test(rawMsg)) {
          setFormErrorMessage(
            `The email "${err.email || ''}" is already taken by another student.`
          );
        } else {
          setFormErrorMessage('Could not save student. Please check the form fields and try again.');
        }
      });
  };

  const handleProfileChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const syncGuardiansToDatabase = async (studentId, tenantForLink) => {
    for (const index of [1, 2, 3, 4]) {
      const prefix = `g${index}`;
      const name = String(formData[`${prefix}Name`] || '').trim();
      const email = String(formData[`${prefix}Email`] || '').trim();
      const relationship = String(formData[`${prefix}Relationship`] || '').trim();
      const maritalStatus = String(formData[`${prefix}MaritalStatus`] || '').trim();
      const homePhone = String(formData[`${prefix}HomePhone`] || '').trim();
      const mobilePhone = String(formData[`${prefix}MobilePhone`] || '').trim();
      const workPhone = String(formData[`${prefix}WorkPhone`] || '').trim();
      const streetAddress1 = String(formData[`${prefix}Address1`] || '').trim();
      const streetAddress2 = String(formData[`${prefix}Address2`] || '').trim();
      const city = String(formData[`${prefix}City`] || '').trim();
      const state = String(formData[`${prefix}State`] || '').trim();
      const zipCode = String(formData[`${prefix}Zip`] || '').trim();
      const country = String(formData[`${prefix}Country`] || '').trim();

      const hasAnyGuardianData = [
        name,
        email,
        relationship,
        maritalStatus,
        homePhone,
        mobilePhone,
        workPhone,
        streetAddress1,
        streetAddress2,
        city,
        state,
        zipCode,
        country
      ].some(Boolean);

      if (!hasAnyGuardianData) continue;

      const guardianPayload = {
        name: name || null,
        email: email || null,
        relationship: relationship || null,
        maritalStatus: maritalStatus || null,
        homePhone: homePhone || null,
        mobilePhone: mobilePhone || null,
        workPhone: workPhone || null,
        streetAddress1: streetAddress1 || null,
        streetAddress2: streetAddress2 || null,
        city: city || null,
        state: state || null,
        zipCode: zipCode || null,
        country: country || null,
        studentId,
        tenantId: tenantForLink
      };

      const gRes = await fetch(
        `${API_BASE}/guardians?tenantId=${encodeURIComponent(tenantForLink)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Tenant-Id': tenantForLink
          },
          body: JSON.stringify(guardianPayload)
        }
      );

      if (!gRes.ok) {
        const errText = await gRes.text();
        throw new Error(errText || `Failed to save Guardian ${index} to database.`);
      }
    }
  };

  const handleUpdateStudentProfile = async () => {
    if (!selectedStudent || !selectedStudent.id || isSavingProfile) return;

    setIsSavingProfile(true);
    const gradebookForSave = resolveGradebookOwner();
    const tenantForSave = selectedStudent.tenantId || gradebookForSave || 'default_school';

    const payload = {
      ...selectedStudent,
      ...formData,
      tenantId: tenantForSave,
      teacherUsername: selectedStudent.teacherUsername || gradebookForSave,
      name: `${formData.lastName || selectedStudent.lastName || ''}${
        formData.firstName || selectedStudent.firstName
          ? ', ' + (formData.firstName || selectedStudent.firstName)
          : ''
      }`
    };

    try {
      let putRes = await fetch(
        withGradebookQuery(`${API_BASE}/students/${selectedStudent.id}`),
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!putRes.ok) {
        putRes = await fetch(withGradebookQuery(`${API_BASE}/students`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (!putRes.ok) {
        const msg = await putRes.text();
        throw new Error(msg || 'Failed to update student profile.');
      }

      const updatedJson = await putRes.json().catch(() => null);
      const savedStudentId = updatedJson?.id ?? selectedStudent.id;

      await syncGuardiansToDatabase(savedStudentId, tenantForSave);

      const nextStudent = updatedJson && typeof updatedJson === 'object'
        ? { ...selectedStudent, ...updatedJson, ...formData, id: savedStudentId }
        : { ...selectedStudent, ...formData, id: savedStudentId };

      setSelectedStudent(nextStudent);
      showToast('Student & guardian records saved!');
      fetchStudents();
      window.dispatchEvent(new Event('hibiscus:data-changed'));
    } catch (err) {
      console.error('Error updating profile:', err);
      alert(err?.message || 'Failed to update profile or guardian record.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const filteredStudents = students.filter((student) => {
    const fullName = `${student.lastName || ''}, ${student.firstName || ''}`.toLowerCase();
    const email = (student.email || '').toLowerCase();
    const search = searchTerm.toLowerCase();
    return fullName.includes(search) || email.includes(search);
  });

  const openStudentProfile = (student, keepSubView = false) => {
    fetchCoursesAndAssignments();
    setOpenMenuStudentId(null);
    setSelectedStudent(student);
    setFormData({
      lastName: student.lastName || '',
      firstName: student.firstName || '',
      middleName: student.middleName || '',
      suffix: student.suffix || '',
      nickname: student.nickname || '',
      idNumber: student.idNumber || student.studentIdNumber || '',
      gradeLevel: student.gradeLevel || '',
      email: student.email || '',
      phone: student.phone || '',
      streetAddress1: student.streetAddress1 || '',
      streetAddress2: student.streetAddress2 || '',
      city: student.city || '',
      state: student.state || '',
      zipCode: student.zipCode || '',
      country: student.country || '',
      enrollmentDate: student.enrollmentDate || '',
      departureDate: student.departureDate || '',
      birthdate: student.birthdate || '',
      gender: student.gender || 'Unspecified',
      ethnicity: student.ethnicity || 'Unspecified',
      height: student.height || '',
      weight: student.weight || '',
      eyeColor: student.eyeColor || '',
      hairColor: student.hairColor || '',
      notes: student.notes || '',
      ...buildEmptyGuardianForm(student, 1),
      ...buildEmptyGuardianForm(student, 2),
      ...buildEmptyGuardianForm(student, 3),
      ...buildEmptyGuardianForm(student, 4)
    });
    setCurrentView('profile');
    if (!keepSubView) {
      setProfileSubView('Overview');
      setProfileTabSection('Student Profile');
    }
  };

  const enrolledCourses = getEnrolledCoursesForStudent(selectedStudent);
  const checklistCourseList = allAvailableCourses.length > 0 ? allAvailableCourses : courses;

  const activeGuardianIndex = (() => {
    if (profileTabSection === 'Guardian 1') return 1;
    if (profileTabSection === 'Guardian 2') return 2;
    if (profileTabSection === 'Guardian 3') return 3;
    if (profileTabSection === 'Guardian 4') return 4;
    return null;
  })();

  return (
    <div id="students-tab-root" style={{ position: 'relative' }}>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            backgroundColor: '#2E5A36',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(184, 29, 36, 0.15)',
            fontWeight: '600',
            fontSize: '0.9rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>✅</span> {toastMessage}
        </div>
      )}

      {/* VIEW 1: MAIN STUDENTS TABLE */}
      {currentView === 'list' && (
        <div style={{ padding: '25px', backgroundColor: '#FAF8F6', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #E6DFD8',
                  background: '#FFFFFF',
                  fontSize: '0.9rem',
                  color: '#1F2933',
                  outline: 'none'
                }}
              >
                <option>All Students</option>
                <option>Active</option>
                <option>Inactive</option>
              </select>

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={16} style={{ position: 'absolute', left: '10px', color: '#52606D' }} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    padding: '8px 12px 8px 32px',
                    borderRadius: '6px',
                    border: '1px solid #E6DFD8',
                    width: '240px',
                    outline: 'none',
                    fontSize: '0.9rem',
                    background: '#FFFFFF',
                    color: '#1F2933'
                  }}
                />
                {searchTerm && (
                  <X
                    size={16}
                    onClick={() => setSearchTerm('')}
                    style={{ position: 'absolute', right: '10px', cursor: 'pointer', color: '#52606D' }}
                  />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setFormErrorMessage('');
                setCurrentView('methods');
              }}
              style={{
                backgroundColor: '#F26D3D',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '0.9rem',
                zIndex: 10,
                position: 'relative',
                boxShadow: '0 2px 6px rgba(242, 109, 61, 0.25)'
              }}
            >
              Add Students
            </button>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '8px',
              border: '1px solid #E6DFD8',
              borderTop: '3px solid #F7B733',
              boxShadow: '0 4px 12px rgba(184, 29, 36, 0.05)',
              overflow: 'visible'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933', fontSize: '0.85rem' }}>
                  <th style={{ padding: '12px 20px', fontWeight: '600', width: '28%' }}>Student</th>
                  <th style={{ padding: '12px 15px', fontWeight: '600', width: '10%' }}>Grade</th>
                  <th style={{ padding: '12px 15px', fontWeight: '600', width: '10%' }}>GPA</th>
                  <th style={{ padding: '12px 15px', fontWeight: '600', width: '12%' }}>Gender</th>
                  <th style={{ padding: '12px 15px', fontWeight: '600', width: '12%' }}>Nickname</th>
                  <th style={{ padding: '12px 20px', fontWeight: '600', width: '23%' }}>Email Address</th>
                  <th style={{ padding: '12px 15px', textAlign: 'center', width: '8%' }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: '#52606D', fontStyle: 'italic' }}>
                      No students found in database.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student, idx) => {
                    const rowKey = student.id ?? idx;
                    return (
                      <tr key={rowKey} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                        <td
                          onClick={() => openStudentProfile(student, false)}
                          style={{ padding: '12px 20px', color: '#B81D24', fontWeight: '600', cursor: 'pointer' }}
                          title="Click for Student Details"
                        >
                          {student.lastName && student.firstName
                            ? `${student.lastName}, ${student.firstName}`
                            : student.name || 'Unnamed Student'}
                        </td>
                        <td style={{ padding: '12px 15px', color: '#334E68' }}>{student.gradeLevel || student.grade || ''}</td>
                        <td style={{ padding: '12px 15px', color: '#334E68' }}>
                          {student.gpa !== undefined ? Number(student.gpa).toFixed(2) : ''}
                        </td>
                        <td style={{ padding: '12px 15px', color: '#334E68' }}>{student.gender || ''}</td>
                        <td style={{ padding: '12px 15px', color: '#334E68' }}>{student.nickname || ''}</td>
                        <td style={{ padding: '12px 20px', color: '#F26D3D' }}>{student.email || ''}</td>
                        <td
                          className="student-row-menu-wrap"
                          style={{
                            padding: '12px 15px',
                            textAlign: 'center',
                            color: '#52606D',
                            position: 'relative'
                          }}
                        >
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuStudentId(openMenuStudentId === rowKey ? null : rowKey);
                            }}
                            style={{ cursor: 'pointer', letterSpacing: '2px', fontWeight: 'bold', padding: '4px 8px' }}
                            title="More actions"
                          >
                            •••
                          </span>

                          {openMenuStudentId === rowKey && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                position: 'absolute',
                                right: '16px',
                                top: '38px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E6DFD8',
                                borderRadius: '6px',
                                boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
                                minWidth: '170px',
                                zIndex: 50,
                                textAlign: 'left',
                                overflow: 'hidden'
                              }}
                            >
                              <div
                                onClick={() => openStudentProfile(student, false)}
                                style={{
                                  padding: '9px 14px',
                                  fontSize: '0.85rem',
                                  color: '#1F2933',
                                  cursor: 'pointer',
                                  borderBottom: '1px solid #FAF8F6'
                                }}
                              >
                                View Profile
                              </div>
                              <div
                                onClick={() => handleOpenAssignChecklist(student)}
                                style={{
                                  padding: '9px 14px',
                                  fontSize: '0.85rem',
                                  color: '#B81D24',
                                  fontWeight: '600',
                                  cursor: 'pointer'
                                }}
                              >
                                Assign to Class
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
                padding: '12px 20px',
                backgroundColor: '#FFFFFF',
                borderTop: '1px solid #E6DFD8',
                fontSize: '0.8rem',
                color: '#52606D',
                fontWeight: 'bold',
                textTransform: 'uppercase'
              }}
            >
              ITEMS: {filteredStudents.length}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1B: ASSIGN CLASSES CHECKLIST SCREEN */}
      {currentView === 'assign-classes' && (
        <div style={{ padding: '25px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ marginBottom: '15px', fontSize: '0.85rem', color: '#52606D' }}>
            <span onClick={() => setCurrentView('list')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
              Students
            </span>{' '}
            &gt; Assign Classes
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              paddingBottom: '15px',
              borderBottom: '1px solid #E6DFD8'
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', color: '#1F2933', fontWeight: '600', margin: '0 0 4px 0' }}>
                Assign Classes To{' '}
                {assigningStudent?.lastName && assigningStudent?.firstName
                  ? `${assigningStudent.lastName}, ${assigningStudent.firstName}`
                  : assigningStudent?.name || 'Student'}
              </h2>
              <p style={{ margin: 0, color: '#52606D', fontSize: '0.85rem' }}>
                Check the classes this student should be enrolled in.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={isSavingClasses}
                onClick={handleSaveClassChecklist}
                style={{
                  backgroundColor: '#F26D3D',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 16px',
                  borderRadius: '6px',
                  fontWeight: '600',
                  cursor: isSavingClasses ? 'not-allowed' : 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                {isSavingClasses ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentView('list');
                  setAssigningStudent(null);
                  setCheckedCourseIds([]);
                }}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#334E68',
                  border: '1px solid #E6DFD8',
                  padding: '6px 16px',
                  borderRadius: '6px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Cancel
              </button>
            </div>
          </div>

          <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '20px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933', fontSize: '0.85rem' }}>
                  <th style={{ padding: '10px 14px', width: '48px' }}></th>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Class</th>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Credits</th>
                  <th style={{ padding: '10px 15px', fontWeight: '600' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {checklistCourseList.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: '#52606D', fontStyle: 'italic' }}>
                      No classes found.
                    </td>
                  </tr>
                ) : (
                  checklistCourseList.map((course, idx) => {
                    const idStr = String(course.id);
                    const isChecked = checkedCourseIds.includes(idStr);
                    return (
                      <tr
                        key={course.id ?? idx}
                        onClick={() => toggleCourseCheckbox(course.id)}
                        style={{
                          borderBottom: '1px solid #FAF8F6',
                          backgroundColor: isChecked ? '#FFF9F6' : '#FFFFFF',
                          cursor: 'pointer',
                          color: '#1F2933'
                        }}
                      >
                        <td style={{ padding: '12px 14px' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                          />
                        </td>
                        <td style={{ padding: '12px 15px', color: '#B81D24', fontWeight: '600' }}>
                          {course.title || course.className || 'Unnamed Class'}
                        </td>
                        <td style={{ padding: '12px 15px', color: '#334E68' }}>{course.credits ?? ''}</td>
                        <td style={{ padding: '12px 15px', color: '#2E5A36', fontWeight: '600' }}>
                          {isChecked ? 'Assigned' : 'Available'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <div
              style={{
                padding: '10px 15px',
                backgroundColor: '#FFFFFF',
                borderTop: '1px solid #E6DFD8',
                fontSize: '0.8rem',
                color: '#52606D',
                fontWeight: '600'
              }}
            >
              {checkedCourseIds.length} of {checklistCourseList.length} selected
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              disabled={isSavingClasses}
              onClick={handleSaveClassChecklist}
              style={{
                backgroundColor: '#F26D3D',
                color: '#FFFFFF',
                border: 'none',
                padding: '7px 16px',
                borderRadius: '6px',
                fontWeight: '600',
                cursor: isSavingClasses ? 'not-allowed' : 'pointer',
                fontSize: '0.9rem'
              }}
            >
              {isSavingClasses ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrentView('list');
                setAssigningStudent(null);
                setCheckedCourseIds([]);
              }}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#334E68',
                border: '1px solid #E6DFD8',
                padding: '6px 16px',
                borderRadius: '6px',
                fontWeight: '500',
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* VIEW 2: ADD METHODS SELECTION SCREEN */}
      {currentView === 'methods' && (
        <div style={{ padding: '25px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <div style={{ fontSize: '0.85rem', color: '#52606D' }}>
              <span onClick={() => setCurrentView('list')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
                Students
              </span>{' '}
              &gt; Add Students
            </div>
            <ArrowLeft
              size={20}
              onClick={() => setCurrentView('list')}
              style={{ cursor: 'pointer', color: '#52606D' }}
              title="Back to Students"
            />
          </div>
          <h2 style={{ fontSize: '1.25rem', color: '#1F2933', fontWeight: '600', marginBottom: '5px' }}>
            Add Students To Your Gradebook
          </h2>
          <p style={{ color: '#52606D', fontSize: '0.9rem', marginBottom: '30px' }}>
            To add one or more students to your gradebook, select one of the methods below.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '600px' }}>
            <div
              onClick={() => {
                setFormErrorMessage('');
                setCurrentView('quick');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                cursor: 'pointer',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #E6DFD8',
                background: '#FFF5F0'
              }}
            >
              <div
                style={{
                  backgroundColor: '#2E5A36',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  color: '#FFFFFF',
                  flexShrink: 0
                }}
              >
                <Zap size={20} />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', color: '#2E5A36', fontSize: '1rem' }}>Quick</h4>
                <p style={{ margin: 0, color: '#52606D', fontSize: '0.85rem' }}>
                  Add students to the system quickly with a list of names.
                </p>
              </div>
            </div>

            <div
              onClick={() => {
                setFormErrorMessage('');
                setCurrentView('basic');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '20px',
                cursor: 'pointer',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #E6DFD8',
                background: '#FFF5F0'
              }}
            >
              <div
                style={{
                  backgroundColor: '#F26D3D',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  color: '#FFFFFF',
                  flexShrink: 0
                }}
              >
                <FileText size={20} />
              </div>
              <div>
                <h4 style={{ margin: '0 0 4px 0', color: '#B81D24', fontSize: '1rem' }}>Basic</h4>
                <p style={{ margin: 0, color: '#52606D', fontSize: '0.85rem' }}>
                  Add students using a structured spreadsheet-like form grid.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: QUICK ADD TEXTAREA SCREEN */}
      {currentView === 'quick' && (
        <div style={{ padding: '25px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ marginBottom: '15px', fontSize: '0.85rem', color: '#52606D' }}>
            <span onClick={() => setCurrentView('list')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
              Students
            </span>{' '}
            &gt;{' '}
            <span onClick={() => setCurrentView('methods')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
              Add Students
            </span>{' '}
            &gt; Quick
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', color: '#1F2933', fontWeight: '600', margin: '0 0 5px 0' }}>
                Add Students To Your Gradebook
              </h2>
              <p style={{ color: '#52606D', fontSize: '0.85rem', margin: 0 }}>
                Add students below listing one student per line as either <strong>FirstName LastName</strong> or{' '}
                <strong>LastName, FirstName</strong>.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={handleQuickSave}
                style={{
                  backgroundColor: '#F26D3D',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 16px',
                  borderRadius: '6px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormErrorMessage('');
                  setQuickInputText('');
                  setCurrentView('methods');
                }}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#334E68',
                  border: '1px solid #E6DFD8',
                  padding: '6px 16px',
                  borderRadius: '6px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Cancel
              </button>
            </div>
          </div>

          {formErrorMessage && (
            <div
              role="alert"
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderLeft: '4px solid #B81D24',
                color: '#991B1B',
                padding: '10px 14px',
                borderRadius: '6px',
                fontSize: '0.88rem',
                fontWeight: '500',
                marginBottom: '14px'
              }}
            >
              {formErrorMessage}
            </div>
          )}

          <textarea
            rows="15"
            value={quickInputText}
            onChange={(e) => {
              if (formErrorMessage) setFormErrorMessage('');
              setQuickInputText(e.target.value);
            }}
            style={{
              width: '100%',
              padding: '15px',
              borderRadius: '6px',
              border: '1px solid #E6DFD8',
              outline: 'none',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              resize: 'vertical',
              boxSizing: 'border-box',
              backgroundColor: '#FAF8F6'
            }}
          />
        </div>
      )}

      {/* VIEW 4: BASIC ADD SPREADSHEET GRID SCREEN */}
      {currentView === 'basic' && (
        <div style={{ padding: '25px', backgroundColor: '#FFFFFF', minHeight: 'calc(100vh - 120px)' }}>
          <div style={{ marginBottom: '15px', fontSize: '0.85rem', color: '#52606D' }}>
            <span onClick={() => setCurrentView('list')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
              Students
            </span>{' '}
            &gt;{' '}
            <span onClick={() => setCurrentView('methods')} style={{ cursor: 'pointer', color: '#B81D24', fontWeight: '600' }}>
              Add Students
            </span>{' '}
            &gt; Basic
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '1.25rem', color: '#1F2933', fontWeight: '600', margin: 0 }}>
              Add Students To Your Gradebook
            </h2>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={handleBasicSave}
                style={{
                  backgroundColor: '#F26D3D',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '7px 16px',
                  borderRadius: '6px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormErrorMessage('');
                  setCurrentView('methods');
                }}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#334E68',
                  border: '1px solid #E6DFD8',
                  padding: '6px 16px',
                  borderRadius: '6px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Cancel
              </button>
            </div>
          </div>

          {formErrorMessage && (
            <div
              role="alert"
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                borderLeft: '4px solid #B81D24',
                color: '#991B1B',
                padding: '10px 14px',
                borderRadius: '6px',
                fontSize: '0.88rem',
                fontWeight: '500',
                marginBottom: '14px'
              }}
            >
              {formErrorMessage}
            </div>
          )}

          <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '15px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>Last Name</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>First Name</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>Middle Name</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>Suffix</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>ID Number</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>Grade Level</th>
                  <th style={{ padding: '10px 12px', fontWeight: '600' }}>Email Address</th>
                </tr>
              </thead>
              <tbody>
                {basicRows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #FAF8F6' }}>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.lastName}
                        onChange={(e) => handleRowChange(idx, 'lastName', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.firstName}
                        onChange={(e) => handleRowChange(idx, 'firstName', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.middleName}
                        onChange={(e) => handleRowChange(idx, 'middleName', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.suffix}
                        onChange={(e) => handleRowChange(idx, 'suffix', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.idNumber}
                        onChange={(e) => handleRowChange(idx, 'idNumber', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <select
                        value={row.gradeLevel}
                        onChange={(e) => handleRowChange(idx, 'gradeLevel', e.target.value)}
                        style={{
                          width: '100%',
                          padding: '6px',
                          border: '1px solid #E6DFD8',
                          borderRadius: '4px',
                          outline: 'none',
                          background: '#FFFFFF'
                        }}
                      >
                        <option>Unspecified</option>
                        <option>K</option>
                        <option>1</option>
                        <option>2</option>
                        <option>3</option>
                        <option>4</option>
                        <option>5</option>
                        <option>6</option>
                        <option>7</option>
                        <option>8</option>
                        <option>9</option>
                        <option>10</option>
                        <option>11</option>
                        <option>12</option>
                      </select>
                    </td>
                    <td style={{ padding: '6px 8px' }}>
                      <input
                        type="text"
                        value={row.email}
                        onChange={(e) => handleRowChange(idx, 'email', e.target.value)}
                        style={{ width: '100%', padding: '6px', border: '1px solid #E6DFD8', borderRadius: '4px', outline: 'none' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={handleAddMoreRows}
            style={{
              backgroundColor: '#FFF5F0',
              color: '#B81D24',
              border: '1px solid #F26D3D',
              padding: '6px 14px',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '0.85rem'
            }}
          >
            + MORE STUDENTS
          </button>
        </div>
      )}

      {/* VIEW 5: STUDENT PROFILE VIEW */}
      {currentView === 'profile' && (
        <div style={{ display: 'flex', minHeight: 'calc(100vh - 120px)', backgroundColor: '#FAF8F6' }}>
          <div
            style={{
              width: '220px',
              backgroundColor: '#2B2120',
              color: '#FFF5F0',
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0
            }}
          >
            {[
              'Overview',
              'Profile',
              'Class Schedule',
              'Class Performance',
              'Assignments',
              'Behavior',
              'Documents',
              'Journal',
              'Contact Log'
            ].map((menuItem) => (
              <div
                key={menuItem}
                onClick={() => setProfileSubView(menuItem)}
                style={{
                  padding: '12px 20px',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  backgroundColor: profileSubView === menuItem ? '#3F2826' : 'transparent',
                  color: profileSubView === menuItem ? '#F7B733' : '#FFF5F0',
                  borderLeft: profileSubView === menuItem ? '4px solid #F26D3D' : '4px solid transparent',
                  fontWeight: profileSubView === menuItem ? '600' : 'normal'
                }}
              >
                {menuItem}
              </div>
            ))}
          </div>

          <div style={{ flex: 1, padding: '25px', backgroundColor: '#FFFFFF', overflowY: 'auto' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid #E6DFD8',
                paddingBottom: '15px',
                marginBottom: '20px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontSize: '0.9rem', color: '#52606D' }}>Student</span>
                <select
                  value={selectedStudent?.id || ''}
                  onChange={(e) => {
                    const found = students.find((s) => String(s.id) === e.target.value);
                    if (found) openStudentProfile(found, true);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    border: '1px solid #E6DFD8',
                    background: '#FFFFFF',
                    fontSize: '0.9rem',
                    fontWeight: '500',
                    color: '#1F2933',
                    outline: 'none'
                  }}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName && s.firstName ? `${s.lastName}, ${s.firstName}` : s.name || 'Student'}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                {['Class Schedule', 'Behavior', 'Documents', 'Journal', 'Contact Log'].includes(profileSubView) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (profileSubView === 'Class Schedule' && selectedStudent) {
                        handleOpenAssignChecklist(selectedStudent);
                      }
                    }}
                    style={{
                      backgroundColor: '#F26D3D',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '6px 14px',
                      borderRadius: '6px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    {profileSubView === 'Class Schedule' && 'Assign to Classes'}
                    {profileSubView === 'Behavior' && 'Record Incident'}
                    {profileSubView === 'Documents' && 'Upload Document'}
                    {profileSubView === 'Journal' && 'Add Journal Entry'}
                    {profileSubView === 'Contact Log' && 'Add Log Entry'}
                  </button>
                )}
                <div style={{ display: 'flex', gap: '15px', color: '#52606D', alignItems: 'center', cursor: 'pointer' }}>
                  <Printer size={18} title="Print" />
                  <Download size={18} title="Download" />
                  <MoreVertical size={18} title="Options" />
                  <ArrowLeft size={18} onClick={() => setCurrentView('list')} title="Back to Students" />
                </div>
              </div>
            </div>

            {profileSubView === 'Overview' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '15px', fontWeight: '600' }}>
                  Student Overview
                </h3>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '20px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px' }}>ID Number</th>
                        <th style={{ padding: '10px 15px' }}>Grade Level</th>
                        <th style={{ padding: '10px 15px' }}>GPA</th>
                        <th style={{ padding: '10px 15px' }}>Gender</th>
                        <th style={{ padding: '10px 15px' }}>Nickname</th>
                        <th style={{ padding: '10px 15px' }}>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                        <td style={{ padding: '12px 15px' }}>
                          {selectedStudent?.idNumber || selectedStudent?.studentIdNumber || ''}
                        </td>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.gradeLevel || ''}</td>
                        <td style={{ padding: '12px 15px' }}>
                          {selectedStudent?.gpa !== undefined ? Number(selectedStudent.gpa).toFixed(2) : ''}
                        </td>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.gender || ''}</td>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.nickname || ''}</td>
                        <td style={{ padding: '12px 15px', color: '#F26D3D' }}>{selectedStudent?.email || ''}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '30px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px' }}>Enrollment Date</th>
                        <th style={{ padding: '10px 15px' }}>Departure Date</th>
                        <th style={{ padding: '10px 15px' }}>Added To System</th>
                        <th style={{ padding: '10px 15px' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.enrollmentDate || ''}</td>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.departureDate || ''}</td>
                        <td style={{ padding: '12px 15px' }}>{selectedStudent?.createdAt || 'September 30, 2026'}</td>
                        <td style={{ padding: '12px 15px', color: '#2E5A36', fontWeight: '600' }}>Active</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px', width: '40%' }}>Class</th>
                        <th style={{ padding: '10px 15px', width: '15%' }}>T1</th>
                        <th style={{ padding: '10px 15px', width: '15%' }}>T2</th>
                        <th style={{ padding: '10px 15px', width: '15%' }}>T3</th>
                        <th style={{ padding: '10px 15px', width: '15%' }}>F</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledCourses.length === 0 ? (
                        <tr>
                          <td colSpan="5" style={{ padding: '20px 15px', textAlign: 'center', color: '#52606D', fontStyle: 'italic' }}>
                            This student is not assigned to any classes yet.
                          </td>
                        </tr>
                      ) : (
                        enrolledCourses.map((course, cIdx) => (
                          <tr key={course.id || cIdx} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                            <td style={{ padding: '12px 15px', color: '#B81D24', fontWeight: '600' }}>
                              {course.title || course.className || 'Unnamed Class'}
                            </td>
                            <td style={{ padding: '12px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T1')}
                            </td>
                            <td style={{ padding: '12px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T2')}
                            </td>
                            <td style={{ padding: '12px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T3')}
                            </td>
                            <td style={{ padding: '12px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'F')}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {profileSubView === 'Profile' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <div style={{ display: 'flex', gap: '5px', borderBottom: '1px solid #E6DFD8' }}>
                    {['Student Profile', 'Guardian 1', 'Guardian 2', 'Guardian 3', 'Guardian 4'].map((tab) => (
                      <div
                        key={tab}
                        onClick={() => setProfileTabSection(tab)}
                        style={{
                          padding: '10px 18px',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          backgroundColor: profileTabSection === tab ? '#FFFFFF' : '#FFF5F0',
                          border: '1px solid #E6DFD8',
                          borderBottom: profileTabSection === tab ? '1px solid #FFFFFF' : '1px solid #E6DFD8',
                          borderRadius: '6px 6px 0 0',
                          fontWeight: profileTabSection === tab ? '600' : 'normal',
                          color: profileTabSection === tab ? '#B81D24' : '#52606D',
                          marginBottom: profileTabSection === tab ? '-1px' : '0'
                        }}
                      >
                        {tab}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      disabled={isSavingProfile}
                      onClick={handleUpdateStudentProfile}
                      style={{
                        backgroundColor: '#F26D3D',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '7px 16px',
                        borderRadius: '6px',
                        fontWeight: '600',
                        cursor: isSavingProfile ? 'not-allowed' : 'pointer',
                        fontSize: '0.9rem'
                      }}
                    >
                      {isSavingProfile ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openStudentProfile(selectedStudent, true);
                        setProfileSubView('Overview');
                      }}
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: '#334E68',
                        border: '1px solid #E6DFD8',
                        padding: '6px 16px',
                        borderRadius: '6px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        fontSize: '0.9rem'
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>

                {profileTabSection === 'Student Profile' && (
                  <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <tbody>
                        {[
                          { label: 'Last Name', field: 'lastName' },
                          { label: 'First Name', field: 'firstName' },
                          { label: 'Middle Name', field: 'middleName' },
                          { label: 'Suffix', field: 'suffix' },
                          { label: 'Nickname', field: 'nickname' },
                          { label: 'ID Number', field: 'idNumber' },
                          {
                            label: 'Grade',
                            field: 'gradeLevel',
                            type: 'select',
                            options: ['Unspecified', 'K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']
                          },
                          { label: 'Email', field: 'email', type: 'email' },
                          { label: 'Phone', field: 'phone' },
                          { label: 'Street Address 1', field: 'streetAddress1' },
                          { label: 'Street Address 2', field: 'streetAddress2' },
                          { label: 'City', field: 'city' },
                          { label: 'State', field: 'state' },
                          { label: 'Zip Code', field: 'zipCode' },
                          { label: 'Country', field: 'country' },
                          { label: 'Enrollment Date', field: 'enrollmentDate', type: 'date' },
                          { label: 'Departure Date', field: 'departureDate', type: 'date' },
                          { label: 'Birthdate', field: 'birthdate', type: 'date' },
                          {
                            label: 'Gender',
                            field: 'gender',
                            type: 'select',
                            options: ['Unspecified', 'Male', 'Female', 'Other']
                          },
                          {
                            label: 'Ethnicity',
                            field: 'ethnicity',
                            type: 'select',
                            options: ['Unspecified', 'Hispanic/Latino', 'Caucasian', 'African American', 'Asian', 'Other']
                          },
                          { label: 'Height', field: 'height' },
                          { label: 'Weight', field: 'weight' },
                          { label: 'Eye Color', field: 'eyeColor' },
                          { label: 'Hair Color', field: 'hairColor' },
                          { label: 'Notes', field: 'notes', type: 'textarea' }
                        ].map((row, i) => (
                          <tr key={i} style={{ borderBottom: '1px solid #FAF8F6' }}>
                            <td
                              style={{
                                padding: '10px 15px',
                                backgroundColor: '#FFF5F0',
                                width: '25%',
                                fontWeight: '600',
                                color: '#1F2933'
                              }}
                            >
                              {row.label}
                            </td>
                            <td style={{ padding: '8px 15px', color: '#1F2933' }}>
                              {row.type === 'select' ? (
                                <select
                                  value={formData[row.field] || 'Unspecified'}
                                  onChange={(e) => handleProfileChange(row.field, e.target.value)}
                                  style={{
                                    width: '100%',
                                    padding: '6px',
                                    borderRadius: '4px',
                                    border: '1px solid #E6DFD8',
                                    outline: 'none',
                                    background: '#FFFFFF'
                                  }}
                                >
                                  {row.options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : row.type === 'textarea' ? (
                                <textarea
                                  rows="3"
                                  value={formData[row.field] || ''}
                                  onChange={(e) => handleProfileChange(row.field, e.target.value)}
                                  style={{ width: '100%', padding: '6px', borderRadius: '4px', border: '1px solid #E6DFD8', outline: 'none' }}
                                />
                              ) : (
                                <input
                                  type={row.type || 'text'}
                                  value={formData[row.field] || ''}
                                  onChange={(e) => handleProfileChange(row.field, e.target.value)}
                                  style={{ width: '100%', padding: '6px', borderRadius: '4px', border: '1px solid #E6DFD8', outline: 'none' }}
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeGuardianIndex !== null && (
                  <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <tbody>
                        {GUARDIAN_FIELD_DEFS.map((row, i) => {
                          const fieldKey = `g${activeGuardianIndex}${row.suffix}`;
                          return (
                            <tr key={i} style={{ borderBottom: '1px solid #FAF8F6' }}>
                              <td
                                style={{
                                  padding: '10px 15px',
                                  backgroundColor: '#FFF5F0',
                                  width: '25%',
                                  fontWeight: '600',
                                  color: '#1F2933'
                                }}
                              >
                                {row.label}
                              </td>
                              <td style={{ padding: '8px 15px', color: '#1F2933' }}>
                                <input
                                  type={row.suffix === 'Email' ? 'email' : 'text'}
                                  value={formData[fieldKey] || ''}
                                  onChange={(e) => handleProfileChange(fieldKey, e.target.value)}
                                  style={{ width: '100%', padding: '6px', borderRadius: '4px', border: '1px solid #E6DFD8', outline: 'none' }}
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {profileSubView === 'Class Schedule' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '15px', fontWeight: '600' }}>
                  Class Schedule
                </h3>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '25px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px', width: '40%' }}>Class</th>
                        <th style={{ padding: '10px 15px', width: '40%' }}>Status</th>
                        <th style={{ padding: '10px 15px', textAlign: 'center', width: '20%' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrolledCourses.length === 0 ? (
                        <tr>
                          <td colSpan="3" style={{ padding: '20px 15px', textAlign: 'center', color: '#52606D', fontStyle: 'italic' }}>
                            No classes assigned to this student.
                          </td>
                        </tr>
                      ) : (
                        enrolledCourses.map((course, idx) => (
                          <tr key={course.id || idx} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                            <td style={{ padding: '12px 15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span
                                style={{
                                  width: '12px',
                                  height: '12px',
                                  backgroundColor: '#2E5A36',
                                  display: 'inline-block',
                                  borderRadius: '2px'
                                }}
                              ></span>
                              <span style={{ color: '#B81D24', fontWeight: '600' }}>
                                {course.title || course.className || 'Unnamed Class'}
                              </span>
                            </td>
                            <td style={{ padding: '12px 15px', color: '#2E5A36', fontWeight: '600' }}>Active</td>
                            <td
                              style={{
                                padding: '12px 15px',
                                textAlign: 'center',
                                color: '#52606D',
                                cursor: 'pointer',
                                letterSpacing: '2px',
                                fontWeight: 'bold'
                              }}
                            >
                              •••
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    border: '1px solid #E6DFD8',
                    borderRadius: '6px',
                    overflow: 'hidden',
                    marginBottom: '25px',
                    backgroundColor: '#FFFFFF'
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'center' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#52606D' }}>
                        <th style={{ padding: '8px', borderRight: '1px solid #E6DFD8', width: '10%' }}></th>
                        {['8 am', '9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm'].map((time, i) => (
                          <th key={i} style={{ padding: '8px', borderRight: '1px solid #E6DFD8', fontWeight: 'normal' }}>
                            {time}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #E6DFD8', height: '35px' }}>
                          <td
                            style={{
                              padding: '8px',
                              borderRight: '1px solid #E6DFD8',
                              backgroundColor: '#FAF8F6',
                              fontWeight: '600',
                              color: '#1F2933'
                            }}
                          >
                            {day}
                          </td>
                          {Array.from({ length: 10 }).map((_, cIdx) => (
                            <td key={cIdx} style={{ borderRight: '1px solid #FAF8F6' }}></td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px' }}>Weekday</th>
                        <th style={{ padding: '10px 15px' }}>Period</th>
                        <th style={{ padding: '10px 15px' }}>Start Time</th>
                        <th style={{ padding: '10px 15px' }}>End Time</th>
                        <th style={{ padding: '10px 15px' }}>Class</th>
                        <th style={{ padding: '10px 15px' }}>Room</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933', height: '45px' }}>
                        <td style={{ padding: '10px 15px' }}></td>
                        <td style={{ padding: '10px 15px' }}></td>
                        <td style={{ padding: '10px 15px' }}></td>
                        <td style={{ padding: '10px 15px' }}></td>
                        <td style={{ padding: '10px 15px' }}></td>
                        <td style={{ padding: '10px 15px' }}></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {profileSubView === 'Class Performance' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '15px', fontWeight: '600' }}>
                  Performance Overview
                </h3>

                {enrolledCourses.length === 0 ? (
                  <div
                    style={{
                      padding: '30px',
                      color: '#52606D',
                      textAlign: 'center',
                      fontStyle: 'italic',
                      border: '1px solid #E6DFD8',
                      borderRadius: '6px'
                    }}
                  >
                    No enrolled classes or performance records available for this student.
                  </div>
                ) : (
                  enrolledCourses.map((course, cIdx) => (
                    <div
                      key={course.id || cIdx}
                      style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '20px' }}
                    >
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                            <th style={{ padding: '10px 15px', width: '28%' }}>
                              {course.title || course.className || 'Class'}
                            </th>
                            <th style={{ padding: '10px 15px', width: '15%' }}>T1</th>
                            <th style={{ padding: '10px 15px', width: '15%' }}>T2</th>
                            <th style={{ padding: '10px 15px', width: '15%' }}>T3</th>
                            <th style={{ padding: '10px 15px', width: '15%' }}>F</th>
                            <th style={{ padding: '10px 15px', width: '12%' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933', height: '40px' }}>
                            <td style={{ padding: '10px 15px', color: '#B81D24', fontWeight: '600' }}>Overall Grade</td>
                            <td style={{ padding: '10px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T1')}
                            </td>
                            <td style={{ padding: '10px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T2')}
                            </td>
                            <td style={{ padding: '10px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'T3')}
                            </td>
                            <td style={{ padding: '10px 15px' }}>
                              {computePeriodGradeForCourse(selectedStudent, course, 'F')}
                            </td>
                            <td style={{ padding: '10px 15px' }}></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  ))
                )}
              </div>
            )}

            {profileSubView === 'Assignments' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '15px', fontWeight: '600' }}>
                  Assignment Scores
                </h3>

                <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
                  {['All Classes', 'All Grading Periods', 'All Categories', 'All Statuses'].map((filter, i) => (
                    <select
                      key={i}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #E6DFD8',
                        background: '#FFFFFF',
                        fontSize: '0.85rem',
                        color: '#1F2933',
                        outline: 'none'
                      }}
                    >
                      <option>{filter}</option>
                    </select>
                  ))}
                </div>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933', fontSize: '0.8rem' }}>
                        <th style={{ padding: '10px 15px', width: '24%' }}>Assignment</th>
                        <th style={{ padding: '10px 10px', width: '8%' }}>Period</th>
                        <th style={{ padding: '10px 10px', width: '12%' }}>Due</th>
                        <th style={{ padding: '10px 10px', width: '16%' }}>Class</th>
                        <th style={{ padding: '10px 10px', width: '12%' }}>Value</th>
                        <th style={{ padding: '10px 10px', width: '12%' }}>Score</th>
                        <th style={{ padding: '10px 15px', width: '16%' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.length === 0 ? (
                        <tr>
                          <td colSpan="7" style={{ padding: '30px 15px', textAlign: 'center', color: '#52606D', fontStyle: 'italic' }}>
                            No assignments found for this student.
                          </td>
                        </tr>
                      ) : (
                        assignments.map((a, idx) => (
                          <tr key={a.id || idx} style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933' }}>
                            <td style={{ padding: '10px 15px', color: '#B81D24', fontWeight: '600' }}>{a.title}</td>
                            <td style={{ padding: '10px 10px' }}>{a.gradingPeriod || a.period || 'T1'}</td>
                            <td style={{ padding: '10px 10px' }}>{a.dueDate || ''}</td>
                            <td style={{ padding: '10px 10px' }}>{a.course?.title || a.className || ''}</td>
                            <td style={{ padding: '10px 10px' }}>{a.maxScore ?? a.value ?? ''}</td>
                            <td style={{ padding: '10px 10px' }}>{a.score ?? ''}</td>
                            <td style={{ padding: '10px 15px', color: '#F26D3D', fontSize: '0.8rem', cursor: 'pointer', fontWeight: '500' }}>
                              Edit Score
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {profileSubView === 'Behavior' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '15px', fontWeight: '600' }}>
                  Student Behavior
                </h3>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px', width: '18%' }}>Date</th>
                        <th style={{ padding: '10px 15px', width: '22%' }}>Class</th>
                        <th style={{ padding: '10px 15px', width: '20%' }}>Status</th>
                        <th style={{ padding: '10px 15px', width: '40%' }}>Comments</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan="4" style={{ padding: '30px 15px', textAlign: 'center', color: '#52606D', fontStyle: 'italic' }}>
                          No behavior incidents recorded.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {profileSubView === 'Documents' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '5px', fontWeight: '600' }}>
                  Student Documents
                </h3>
                <p style={{ color: '#52606D', fontSize: '0.85rem', marginBottom: '20px' }}>
                  You can upload and store any documents pertaining to this student here.
                </p>

                <div style={{ border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden', marginBottom: '10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FFF5F0', borderBottom: '1px solid #E6DFD8', color: '#1F2933' }}>
                        <th style={{ padding: '10px 15px', width: '50%' }}>Document</th>
                        <th style={{ padding: '10px 15px', width: '25%' }}>Uploaded</th>
                        <th style={{ padding: '10px 15px', width: '25%' }}>Size</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid #FAF8F6', color: '#1F2933', height: '45px' }}>
                        <td colSpan="3" style={{ textAlign: 'center', padding: '40px', color: '#52606D', fontStyle: 'italic' }}>
                          No documents uploaded yet.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#52606D', fontWeight: 'bold', textTransform: 'uppercase' }}>
                  ITEMS: 0
                </div>
              </div>
            )}

            {profileSubView === 'Journal' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '5px', fontWeight: '600' }}>
                  Student Journal
                </h3>
                <p style={{ color: '#52606D', fontSize: '0.85rem', marginBottom: '20px' }}>
                  A student journal can be used to keep notes about a particular student for your own private purposes.
                  Student journal data is not shared with the student or their guardians.
                </p>

                <div
                  style={{
                    padding: '40px',
                    color: '#52606D',
                    textAlign: 'center',
                    fontStyle: 'italic',
                    border: '1px solid #E6DFD8',
                    borderRadius: '6px',
                    backgroundColor: '#FAF8F6'
                  }}
                >
                  No journal entries recorded. Click &quot;Add Journal Entry&quot; above to begin.
                </div>
              </div>
            )}

            {profileSubView === 'Contact Log' && (
              <div>
                <h3 style={{ fontSize: '1.1rem', color: '#1F2933', marginBottom: '20px', fontWeight: '600' }}>
                  Contact Log
                </h3>

                <div
                  style={{
                    padding: '40px',
                    color: '#52606D',
                    textAlign: 'center',
                    fontStyle: 'italic',
                    border: '1px solid #E6DFD8',
                    borderRadius: '6px',
                    backgroundColor: '#FAF8F6'
                  }}
                >
                  No contact log entries recorded. Click &quot;Add Log Entry&quot; above to create one.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}