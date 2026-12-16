import React, { useState } from 'react';
import { Printer, Archive } from 'lucide-react';
import {
  HIBISCUS_COLORS,
  cardStyle,
  getInitialsFromName,
  scoreToLetterGrade
} from '../shared/HibiscusTheme';

const CLASS_SIDEBAR_ITEMS = [
  'Overview',
  'Performance',
  'Assignments',
  'Attendance',
  'Behavior',
  'Docs & Links',
  'Discussions',
  'Video Meetings',
  'Memos',
  'Bulletin Board',
  'Lesson Log',
  'Class Blog'
];

const normalizeKey = (val = '') =>
  String(val || '')
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractAssignmentScoreForClass = (assignment, selectedClass) => {
  if (!assignment || !selectedClass) return null;

  const isHeld = Boolean(selectedClass.hasHold || selectedClass.grade === 'Withheld');
  if (isHeld || assignment.hasHold) {
    return { isHold: true };
  }

  const candidateKeys = Array.from(
    new Set(
      [
        ...(Array.isArray(selectedClass.childKeys) ? selectedClass.childKeys : []),
        ...(Array.isArray(selectedClass.studentKeys) ? selectedClass.studentKeys : []),
        selectedClass.childId,
        selectedClass.studentId,
        selectedClass.childName,
        selectedClass.studentName
      ]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map((v) => String(v).trim())
    )
  );

  if (candidateKeys.length === 0) return null;

  const maxPts =
    Number(assignment?.maxScore) > 0
      ? Number(assignment.maxScore)
      : Number(assignment?.pointsPossible) > 0
      ? Number(assignment.pointsPossible)
      : Number(assignment?.totalPoints) > 0
      ? Number(assignment.totalPoints)
      : null;

  const parseRaw = (rawVal) => {
    if (rawVal === undefined || rawVal === null) return null;
    const str = String(rawVal).trim();
    if (str === '' || str === '—' || str === '-') return null;
    const isPct = str.endsWith('%');
    const num = Number(isPct ? str.slice(0, -1).trim() : str);
    if (Number.isNaN(num)) return null;
    if (isPct) {
      return {
        rawScore: maxPts ? (num / 100) * maxPts : num,
        pct: num
      };
    }
    const pct = maxPts && maxPts > 0 ? (num / maxPts) * 100 : num;
    return { rawScore: num, pct };
  };

  const exactLowerKeys = candidateKeys.map((k) => k.toLowerCase());
  const normKeys = new Set(candidateKeys.map((k) => normalizeKey(k)).filter(Boolean));

  if (
    assignment.scores &&
    typeof assignment.scores === 'object' &&
    !Array.isArray(assignment.scores)
  ) {
    const exactMap = {};
    const normMap = {};
    Object.entries(assignment.scores).forEach(([k, v]) => {
      const low = String(k ?? '').trim().toLowerCase();
      const nk = normalizeKey(k);
      if (low) exactMap[low] = v;
      if (nk) normMap[nk] = v;
    });

    for (const k of exactLowerKeys) {
      if (Object.prototype.hasOwnProperty.call(exactMap, k)) {
        const parsed = parseRaw(exactMap[k]);
        if (parsed) return parsed;
      }
    }
    for (const nk of normKeys) {
      if (Object.prototype.hasOwnProperty.call(normMap, nk)) {
        const parsed = parseRaw(normMap[nk]);
        if (parsed) return parsed;
      }
    }
  }

  const arrays = [
    assignment.scores,
    assignment.grades,
    assignment.studentScores,
    assignment.submissions
  ].filter(Array.isArray);

  for (const arr of arrays) {
    for (const entry of arr) {
      if (!entry || typeof entry !== 'object') continue;
      const eExact = [
        entry.studentId,
        entry.student_id,
        entry.id,
        entry.username,
        entry.email
      ]
        .map((v) => String(v ?? '').trim().toLowerCase())
        .filter(Boolean);

      const eNorm = [
        entry.studentId,
        entry.student_id,
        entry.id,
        entry.username,
        entry.email,
        entry.studentName,
        entry.name,
        `${entry.lastName || ''} ${entry.firstName || ''}`,
        `${entry.firstName || ''} ${entry.lastName || ''}`
      ]
        .map((v) => normalizeKey(v))
        .filter(Boolean);

      if (
        eExact.some((ek) => exactLowerKeys.includes(ek)) ||
        eNorm.some((en) => normKeys.has(en))
      ) {
        const parsed = parseRaw(
          entry.rawScore ??
            entry.score ??
            entry.points ??
            entry.earned ??
            entry.totalScore ??
            entry.grade
        );
        if (parsed) return parsed;
      }
    }
  }

  return null;
};

const renderTermCell = (termVal, hasHold) => {
  if (hasHold || termVal === 'Hold') {
    return <strong style={{ color: HIBISCUS_COLORS.crimson }}>Hold</strong>;
  }
  if (!termVal || termVal === '—') {
    return <span>—</span>;
  }
  if (typeof termVal === 'string') {
    return <span style={{ fontWeight: '600' }}>{termVal}</span>;
  }
  return (
    <span>
      {termVal.pctText}{' '}
      <strong style={{ marginLeft: '6px' }}>{termVal.letter}</strong>
    </span>
  );
};

export default function StudentClassesTab({
  classesList = [],
  allAssignments = [],
  childrenList = [],
  newsItems = [],
  teacherName = 'Teacher',
  teacherEmail = '',
  isLoading = false,
  selectedClass = null,
  onSelectClass
}) {
  const [classSubTab, setClassSubTab] = useState('Overview');
  const [classFeedTab, setClassFeedTab] = useState('News Feed');
  const [showArchived, setShowArchived] = useState(false);

  const showChildColumn =
    (Array.isArray(childrenList) && childrenList.length > 0) ||
    classesList.some((c) => Boolean(c?.childName || c?.studentName));

  if (selectedClass) {
    const isHeld = Boolean(selectedClass.hasHold || selectedClass.grade === 'Withheld');
    const classAssignments = isHeld
      ? []
      : allAssignments.filter((a) => {
          const aCourseId = a?.course?.id ?? a?.courseId ?? a?.course_id;
          const aTitle = String(a?.course?.title || a?.courseTitle || '')
            .trim()
            .toLowerCase();
          const matchesCourse =
            (aCourseId != null && String(aCourseId) === String(selectedClass.id)) ||
            (aTitle && aTitle === String(selectedClass.name || '').trim().toLowerCase());

          if (!matchesCourse) return false;
          if (selectedClass.childId != null && a?.childId != null) {
            return String(a.childId) === String(selectedClass.childId);
          }
          return true;
        });

    const activeTeacherName = selectedClass.teacherName || teacherName;
    const activeTeacherEmail = selectedClass.teacherEmail || teacherEmail;
    const teacherInitials = getInitialsFromName(activeTeacherName, 'T');
    const classInitials = getInitialsFromName(selectedClass.name, 'CL');

    return (
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 128px)' }}>
        <aside
          style={{
            width: '190px',
            backgroundColor: HIBISCUS_COLORS.charcoal,
            color: HIBISCUS_COLORS.surfaceWarm,
            paddingTop: '10px',
            flexShrink: 0,
            borderRight: `2px solid ${HIBISCUS_COLORS.coral}`
          }}
        >
          {CLASS_SIDEBAR_ITEMS.map((sub) => {
            const active = classSubTab === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setClassSubTab(sub)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  backgroundColor: active ? HIBISCUS_COLORS.charcoalDark : 'transparent',
                  color: active ? HIBISCUS_COLORS.gold : '#D1D5DB',
                  border: 'none',
                  borderLeft: active
                    ? `3px solid ${HIBISCUS_COLORS.coral}`
                    : '3px solid transparent',
                  padding: '9px 16px',
                  fontSize: '0.82rem',
                  fontWeight: active ? '700' : '400',
                  cursor: 'pointer'
                }}
              >
                {sub}
              </button>
            );
          })}
        </aside>

        <div style={{ flex: 1, padding: '16px 24px 28px' }}>
          <div
            style={{
              fontSize: '0.92rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.leafGreen,
              marginBottom: '12px'
            }}
          >
            {classSubTab}
          </div>

          {classSubTab === 'Overview' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '260px 1fr',
                gap: '16px',
                alignItems: 'start'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <section style={{ ...cardStyle(HIBISCUS_COLORS.crimson), overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '66px',
                      background: 'linear-gradient(135deg, #FFF5F0 0%, #FDE8DC 100%)'
                    }}
                  />
                  <div style={{ padding: '0 16px 16px' }}>
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '50%',
                        backgroundColor: HIBISCUS_COLORS.crimson,
                        color: '#FFFFFF',
                        fontWeight: '700',
                        fontSize: '1rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: '-26px',
                        marginBottom: '8px',
                        border: '3px solid #FFFFFF'
                      }}
                    >
                      {classInitials}
                    </div>
                    <div
                      style={{
                        fontSize: '0.96rem',
                        fontWeight: '700',
                        color: HIBISCUS_COLORS.charcoal
                      }}
                    >
                      {selectedClass.name}
                    </div>
                    {(selectedClass.childName || selectedClass.studentName) && (
                      <div
                        style={{
                          fontSize: '0.78rem',
                          color: HIBISCUS_COLORS.textMuted,
                          marginTop: '2px'
                        }}
                      >
                        Child: {selectedClass.childName || selectedClass.studentName}
                      </div>
                    )}
                  </div>
                </section>

                <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '16px' }}>
                  <h3
                    style={{
                      margin: '0 0 12px 0',
                      fontSize: '0.92rem',
                      fontWeight: '700',
                      color: HIBISCUS_COLORS.charcoal
                    }}
                  >
                    My Grades
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '9px',
                      fontSize: '0.82rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: HIBISCUS_COLORS.textMuted }}>Trimester 1</span>
                      <span style={{ fontWeight: '600' }}>
                        {renderTermCell(selectedClass.t1, isHeld)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: HIBISCUS_COLORS.textMuted }}>Trimester 2</span>
                      <span style={{ fontWeight: '600' }}>
                        {renderTermCell(selectedClass.t2, isHeld)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: HIBISCUS_COLORS.textMuted }}>Trimester 3</span>
                      <span style={{ fontWeight: '600' }}>
                        {renderTermCell(selectedClass.t3, isHeld)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        paddingTop: '6px',
                        borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}`
                      }}
                    >
                      <span style={{ color: HIBISCUS_COLORS.charcoal, fontWeight: '600' }}>
                        Final
                      </span>
                      <span
                        style={{
                          fontWeight: '700',
                          color: isHeld ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal
                        }}
                      >
                        {isHeld ? 'Hold' : selectedClass.grade}
                      </span>
                    </div>
                  </div>
                </section>

                <section
                  style={{
                    ...cardStyle(HIBISCUS_COLORS.gold),
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                >
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: HIBISCUS_COLORS.leafGreen,
                      color: '#FFFFFF',
                      fontWeight: '700',
                      fontSize: '0.9rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {teacherInitials}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '0.88rem',
                        fontWeight: '700',
                        color: HIBISCUS_COLORS.charcoal
                      }}
                    >
                      {activeTeacherName}
                    </div>
                    {activeTeacherEmail && (
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: HIBISCUS_COLORS.textMuted,
                          marginTop: '2px'
                        }}
                      >
                        {activeTeacherEmail}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <section
                style={{
                  ...cardStyle(HIBISCUS_COLORS.leafGreen),
                  padding: '18px 20px',
                  minHeight: '420px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    gap: '20px',
                    borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                    paddingBottom: '10px',
                    marginBottom: '14px'
                  }}
                >
                  {['News Feed', 'Upcoming Events'].map((tab) => {
                    const isTabActive = classFeedTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setClassFeedTab(tab)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          fontSize: '0.9rem',
                          fontWeight: '700',
                          color: isTabActive
                            ? HIBISCUS_COLORS.leafGreen
                            : HIBISCUS_COLORS.textMuted
                        }}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>

                {classFeedTab === 'News Feed' ? (
                  newsItems.length === 0 ? (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.84rem',
                        color: HIBISCUS_COLORS.textMuted
                      }}
                    >
                      This widget displays the most recent memos, bulletins, and lesson log entries
                      for this class.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {newsItems.map((n) => (
                        <div
                          key={n.id}
                          style={{
                            padding: '12px',
                            border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                            borderLeft: `3px solid ${HIBISCUS_COLORS.coral}`,
                            borderRadius: '6px',
                            backgroundColor: HIBISCUS_COLORS.surfaceWarm
                          }}
                        >
                          <div
                            style={{
                              fontWeight: '700',
                              fontSize: '0.86rem',
                              color: HIBISCUS_COLORS.charcoal
                            }}
                          >
                            {n.title}
                          </div>
                          {n.date && (
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: HIBISCUS_COLORS.textMuted,
                                marginTop: '2px'
                              }}
                            >
                              {n.date}
                            </div>
                          )}
                          {n.body && (
                            <p
                              style={{
                                margin: '6px 0 0 0',
                                fontSize: '0.82rem',
                                color: HIBISCUS_COLORS.textBody
                              }}
                            >
                              {n.body}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                ) : classAssignments.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                    No assignments recorded for {selectedClass.name}.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {classAssignments.map((a, i) => (
                      <div
                        key={a?._childRowKey || a?.id || i}
                        style={{
                          padding: '10px 12px',
                          border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                          borderLeft: `3px solid ${HIBISCUS_COLORS.gold}`,
                          borderRadius: '6px',
                          backgroundColor: HIBISCUS_COLORS.surfaceWarm
                        }}
                      >
                        <div
                          style={{
                            fontWeight: '700',
                            fontSize: '0.85rem',
                            color: HIBISCUS_COLORS.charcoal
                          }}
                        >
                          {a?.title || `Assignment ${i + 1}`}
                        </div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: HIBISCUS_COLORS.textMuted,
                            marginTop: '2px'
                          }}
                        >
                          {a?.dueDate ? `Due ${a.dueDate}` : 'No due date set'}
                          {a?.maxScore ? ` · ${a.maxScore} pts` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : classSubTab === 'Assignments' ? (
            <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '18px 20px' }}>
              <h3
                style={{
                  margin: '0 0 12px 0',
                  fontSize: '0.96rem',
                  fontWeight: '700',
                  color: HIBISCUS_COLORS.charcoal
                }}
              >
                {selectedClass.name} — Assignments
              </h3>
              {isHeld ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.84rem',
                    color: HIBISCUS_COLORS.crimson,
                    fontWeight: '600'
                  }}
                >
                  Grades and scores are withheld due to a financial hold.
                </p>
              ) : classAssignments.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                  No assignments records available yet for {selectedClass.name}.
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr
                        style={{
                          backgroundColor: HIBISCUS_COLORS.navWarm,
                          borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                          textAlign: 'left'
                        }}
                      >
                        <th style={thStyle}>Assignment</th>
                        <th style={thStyle}>Category</th>
                        <th style={thStyle}>Due</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Score</th>
                        <th style={thStyle}>Grade</th>
                        <th style={{ ...thStyle, textAlign: 'right' }}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classAssignments.map((a, i) => {
                        const scoreInfo = extractAssignmentScoreForClass(a, selectedClass);
                        const hasScore =
                          scoreInfo &&
                          !scoreInfo.isHold &&
                          typeof scoreInfo.rawScore === 'number' &&
                          !Number.isNaN(scoreInfo.rawScore);
                        const letter =
                          hasScore && typeof scoreInfo.pct === 'number'
                            ? scoreToLetterGrade(scoreInfo.pct)
                            : '';
                        return (
                          <tr
                            key={a?._childRowKey || a?.id || i}
                            style={{ borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}` }}
                          >
                            <td style={{ ...tdStyle, fontWeight: '600' }}>
                              {a?.title || `Assignment ${i + 1}`}
                            </td>
                            <td style={tdStyle}>{a?.category || a?.categoryName || '—'}</td>
                            <td style={tdStyle}>{a?.dueDate || '—'}</td>
                            <td style={{ ...tdStyle, textAlign: 'right' }}>
                              {scoreInfo?.isHold ? (
                                <strong style={{ color: HIBISCUS_COLORS.crimson }}>Hold</strong>
                              ) : hasScore ? (
                                Number(scoreInfo.rawScore).toFixed(1)
                              ) : (
                                '—'
                              )}
                            </td>
                            <td style={tdStyle}>
                              {scoreInfo?.isHold ? (
                                <strong style={{ color: HIBISCUS_COLORS.crimson }}>Hold</strong>
                              ) : hasScore ? (
                                <span>
                                  {scoreInfo.pct.toFixed(2)}%{' '}
                                  <strong style={{ marginLeft: '6px' }}>{letter}</strong>
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td style={{ ...tdStyle, textAlign: 'right' }}>
                              {a?.maxScore != null ? Number(a.maxScore).toFixed(2) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : (
            <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '18px 20px' }}>
              <h3
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '0.96rem',
                  fontWeight: '700',
                  color: HIBISCUS_COLORS.charcoal
                }}
              >
                {selectedClass.name} — {classSubTab}
              </h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                No {classSubTab.toLowerCase()} records available yet for {selectedClass.name}.
              </p>
            </section>
          )}
        </div>
      </div>
    );
  }

  const visibleClasses = showArchived
    ? classesList
    : classesList.filter((c) => !c.archived);

  const colSpanCount = showChildColumn ? 8 : 7;

  return (
    <main style={{ padding: '16px 24px 28px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px'
        }}
      >
        <div
          style={{
            fontSize: '0.88rem',
            fontWeight: '700',
            color: HIBISCUS_COLORS.leafGreen
          }}
        >
          Overview
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            style={{
              backgroundColor: HIBISCUS_COLORS.cardBg,
              border: '1px solid #D1D5DB',
              borderRadius: '4px',
              padding: '6px 12px',
              fontSize: '0.8rem',
              fontWeight: '600',
              color: HIBISCUS_COLORS.charcoal,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Archive size={13} color={HIBISCUS_COLORS.coral} />
            <span>{showArchived ? 'Active Classes' : 'Archive Classes'}</span>
          </button>

          <button
            type="button"
            title="Print Classes"
            onClick={() => window.print()}
            style={{
              backgroundColor: HIBISCUS_COLORS.cardBg,
              border: '1px solid #D1D5DB',
              borderRadius: '4px',
              padding: '6px 8px',
              cursor: 'pointer',
              color: HIBISCUS_COLORS.charcoal,
              display: 'inline-flex',
              alignItems: 'center'
            }}
          >
            <Printer size={15} />
          </button>
        </div>
      </div>

      <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.84rem',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: HIBISCUS_COLORS.navWarm,
                  borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  textAlign: 'left'
                }}
              >
                <th style={thStyle}>Class</th>
                {showChildColumn && <th style={thStyle}>Child</th>}
                <th style={thStyle}>Teacher</th>
                <th style={thStyle}>T1</th>
                <th style={thStyle}>T2</th>
                <th style={thStyle}>T3</th>
                <th style={thStyle}>F</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={colSpanCount} style={emptyTdStyle}>
                    Loading classes...
                  </td>
                </tr>
              ) : visibleClasses.length === 0 ? (
                <tr>
                  <td colSpan={colSpanCount} style={emptyTdStyle}>
                    No enrolled classes found for this student.
                  </td>
                </tr>
              ) : (
                visibleClasses.map((cls, idx) => {
                  const isHeld = Boolean(cls.hasHold || cls.grade === 'Withheld');
                  const childLabel = cls.childName || cls.studentName || '—';
                  return (
                    <tr
                      key={cls.rowKey || `${cls.id}-${idx}`}
                      style={{
                        borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                        backgroundColor: HIBISCUS_COLORS.cardBg
                      }}
                    >
                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => onSelectClass && onSelectClass(cls)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            color: HIBISCUS_COLORS.crimson,
                            fontWeight: '600',
                            fontSize: '0.84rem'
                          }}
                        >
                          {cls.name}
                        </button>
                      </td>
                      {showChildColumn && (
                        <td style={{ ...tdStyle, fontWeight: '500' }}>{childLabel}</td>
                      )}
                      <td style={tdStyle}>{cls.teacherName || teacherName}</td>
                      <td style={tdStyle}>{renderTermCell(cls.t1, isHeld)}</td>
                      <td style={tdStyle}>{renderTermCell(cls.t2, isHeld)}</td>
                      <td style={tdStyle}>{renderTermCell(cls.t3, isHeld)}</td>
                      <td style={tdStyle}>
                        <span
                          style={{
                            fontWeight: '600',
                            color: isHeld ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal
                          }}
                        >
                          {isHeld ? 'Hold' : cls.grade}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <button
                          type="button"
                          onClick={() => onSelectClass && onSelectClass(cls)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                            color: HIBISCUS_COLORS.textMuted,
                            fontSize: '0.8rem'
                          }}
                        >
                          Performance Details
                        </button>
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
            padding: '10px 14px',
            backgroundColor: HIBISCUS_COLORS.surfaceWarm,
            borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
            fontSize: '0.75rem',
            fontWeight: '700',
            color: HIBISCUS_COLORS.textMuted
          }}
        >
          ITEMS: {visibleClasses.length}
        </div>
      </section>
    </main>
  );
}

const thStyle = {
  padding: '10px 14px',
  fontWeight: '700',
  fontSize: '0.8rem',
  color: HIBISCUS_COLORS.charcoal
};

const tdStyle = {
  padding: '11px 14px',
  fontSize: '0.82rem',
  color: HIBISCUS_COLORS.charcoal
};

const emptyTdStyle = {
  padding: '20px 14px',
  fontSize: '0.84rem',
  color: HIBISCUS_COLORS.textMuted
};