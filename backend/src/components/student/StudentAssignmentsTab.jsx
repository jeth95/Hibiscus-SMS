import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import {
  HIBISCUS_COLORS,
  cardStyle,
  scoreToLetterGrade,
  extractStudentScorePercent,
  parseDueDateMs
} from '../shared/HibiscusTheme';

const SUB_TABS = ['All Assignments', 'Todo', 'Upcoming', 'Recent', 'Problematic'];

const formatCompactDate = (raw) => {
  if (!raw) return '—';
  const str = String(raw).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (iso) return `${iso[1]}.${iso[2]}.${iso[3]}`;
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return str;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
};

const normalizeGradingPeriod = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return 'T1';
  const upper = s.toUpperCase();
  if (upper === 'T1' || upper.includes('1')) return 'T1';
  if (upper === 'T2' || upper.includes('2')) return 'T2';
  if (upper === 'T3' || upper.includes('3')) return 'T3';
  return upper;
};

const normalizeCategoryCode = (raw) => {
  const s = String(raw || '').trim();
  if (!s) return 'ASGN';
  const upper = s.toUpperCase();
  if (upper.startsWith('HOMEWORK') || upper === 'HW' || upper === 'HMWK') return 'HMWK';
  if (upper.startsWith('CLASSWORK') || upper === 'CW' || upper === 'CLWK') return 'CLWK';
  if (upper.startsWith('QUIZ')) return 'QUIZ';
  if (upper.startsWith('TEST') || upper.includes('EXAM')) return 'TEST';
  if (upper.startsWith('PROJECT') || upper === 'PROJ') return 'PROJ';
  if (upper.startsWith('LAB')) return 'LAB';
  return upper.slice(0, 6);
};

const extractStudentRawScore = (assignment, studentKeys = []) => {
  if (!assignment || !studentKeys.length) return null;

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
          if (!Number.isNaN(num)) return num;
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
          if (!Number.isNaN(num)) return num;
        }
      }
    }
  }

  for (const key of studentKeys) {
    const pct = extractStudentScorePercent(assignment, key);
    if (typeof pct === 'number' && !Number.isNaN(pct)) {
      const maxPts = Number(assignment.maxScore) > 0 ? Number(assignment.maxScore) : 100;
      return (pct / 100) * maxPts;
    }
  }

  return null;
};

export default function StudentAssignmentsTab({
  classesList = [],
  allAssignments = [],
  studentKeys = [],
  childrenList = [],
  isLoading = false,
  onSelectClass
}) {
  const [subTab, setSubTab] = useState('All Assignments');
  const [classFilter, setClassFilter] = useState('ALL');
  const [childFilter, setChildFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const nowMs = Date.now();
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

  const showChildColumn =
    (Array.isArray(childrenList) && childrenList.length > 0) ||
    allAssignments.some((a) => Boolean(a?.childName || a?.studentName));

  const childMapById = useMemo(() => {
    const map = new Map();
    (childrenList || []).forEach((c) => {
      if (c?.id != null) map.set(String(c.id).trim(), c);
    });
    return map;
  }, [childrenList]);

  const classFilterOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    (classesList || []).forEach((cls) => {
      const key = String(cls?.id ?? cls?.name ?? cls?.title ?? '');
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push(cls);
      }
    });
    return list;
  }, [classesList]);

  const normalizedRows = useMemo(() => {
    const enrolledIdSet = new Set(
      (classesList || [])
        .map((c) => (c?.id != null ? String(c.id).trim() : ''))
        .filter(Boolean)
    );
    const enrolledTitleMap = new Map(
      (classesList || [])
        .map((c) => [String(c?.name || c?.title || '').trim().toLowerCase(), c])
        .filter(([title]) => Boolean(title))
    );

    if (enrolledIdSet.size === 0 && enrolledTitleMap.size === 0) {
      return [];
    }

    return (allAssignments || [])
      .filter((a) => {
        const aCourseId = a?.course?.id ?? a?.courseId ?? a?.course_id;
        const aTitle = String(a?.course?.title || a?.courseTitle || '')
          .trim()
          .toLowerCase();
        return (
          (aCourseId != null && enrolledIdSet.has(String(aCourseId).trim())) ||
          (aTitle && enrolledTitleMap.has(aTitle))
        );
      })
      .map((a, idx) => {
        const aCourseId = a?.course?.id ?? a?.courseId ?? a?.course_id;
        const aTitleRaw = String(a?.course?.title || a?.courseTitle || '').trim();
        const matchedClass =
          (classesList || []).find(
            (c) =>
              aCourseId != null &&
              String(c?.id).trim() === String(aCourseId).trim() &&
              (a?.childId == null ||
                c?.childId == null ||
                String(c.childId) === String(a.childId))
          ) ||
          (classesList || []).find(
            (c) => aCourseId != null && String(c?.id).trim() === String(aCourseId).trim()
          ) ||
          enrolledTitleMap.get(aTitleRaw.toLowerCase()) ||
          null;

        const className = matchedClass?.name || matchedClass?.title || aTitleRaw || 'General';
        const classId = matchedClass?.id != null ? String(matchedClass.id) : className;

        const rowChildId = a?.childId ?? a?.studentId ?? matchedClass?.childId ?? null;
        const matchedChild =
          rowChildId != null ? childMapById.get(String(rowChildId).trim()) : null;
        const childName =
          a?.childName || a?.studentName || matchedChild?.name || matchedClass?.childName || '';
        const hasHold = Boolean(
          a?.hasHold || matchedClass?.hasHold || matchedChild?.holdStatus?.hasHold
        );
        const effectiveKeys = hasHold
          ? []
          : Array.isArray(a?.childKeys) && a.childKeys.length > 0
          ? a.childKeys
          : Array.isArray(matchedChild?.keys) && matchedChild.keys.length > 0
          ? matchedChild.keys
          : studentKeys;

        const maxPts =
          Number(a?.maxScore) > 0
            ? Number(a.maxScore)
            : Number(a?.pointsPossible) > 0
            ? Number(a.pointsPossible)
            : null;

        const rawScore = hasHold ? null : extractStudentRawScore(a, effectiveKeys);
        const hasScore = !hasHold && rawScore !== null && !Number.isNaN(rawScore);

        const pct =
          hasScore && maxPts && maxPts > 0
            ? (rawScore / maxPts) * 100
            : hasScore
            ? rawScore
            : null;

        const letter = pct !== null ? scoreToLetterGrade(pct) : '';
        const dueMs = parseDueDateMs(a?.dueDate);
        const isPastDue = dueMs !== null && dueMs < nowMs;
        const countsInGrade = a?.counts !== false;

        let statusCode = hasHold ? 'H' : 'U';
        let statusLabel = hasHold ? 'Withheld (Financial Hold)' : 'Ungraded / Pending';
        if (!hasHold) {
          if (hasScore) {
            statusCode = 'C';
            statusLabel = 'Completed & Graded';
          } else if (isPastDue) {
            statusCode = 'M';
            statusLabel = 'Missing / Past Due';
          }
        }

        const typeCode = !countsInGrade
          ? 'E'
          : String(a?.type || a?.scoreType || 'S').trim().charAt(0).toUpperCase() || 'S';

        const grdPrd = normalizeGradingPeriod(a?.gradingPeriod || a?.term);
        const catCode = normalizeCategoryCode(a?.category || a?.categoryName || a?.type);

        return {
          id: a?._childRowKey || a?.id || `asgn-${idx}`,
          raw: a,
          title: a?.title || `Assignment ${idx + 1}`,
          childId: rowChildId != null ? String(rowChildId) : '',
          childName: childName || '—',
          hasHold,
          statusCode,
          statusLabel,
          hasScore,
          scoreText: hasHold ? 'Hold' : hasScore ? Number(rawScore).toFixed(1) : '',
          pct,
          pctText: pct !== null ? `${pct.toFixed(2)}%` : '',
          letter,
          grdPrd,
          assignedRaw: a?.assignedDate || a?.createdAt || a?.dueDate || '',
          assignedText: formatCompactDate(a?.assignedDate || a?.createdAt || a?.dueDate),
          dueRaw: a?.dueDate || '',
          dueText: formatCompactDate(a?.dueDate),
          dueMs,
          typeCode,
          typeLabel: typeCode === 'E' ? 'Extra / Excluded from average' : 'Standard Scored Item',
          classId,
          className,
          matchedClass,
          catCode,
          catFull: String(a?.category || a?.categoryName || catCode),
          valueText: maxPts !== null ? maxPts.toFixed(2) : '',
          isPastDue
        };
      });
  }, [allAssignments, classesList, studentKeys, childMapById, nowMs]);

  const gradingPeriodOptions = useMemo(() => {
    const set = new Set(['T1', 'T2', 'T3']);
    normalizedRows.forEach((r) => {
      if (r.grdPrd) set.add(r.grdPrd);
    });
    return Array.from(set);
  }, [normalizedRows]);

  const categoryOptions = useMemo(() => {
    const set = new Set();
    normalizedRows.forEach((r) => {
      if (r.catCode) set.add(r.catCode);
    });
    return Array.from(set).sort();
  }, [normalizedRows]);

  const filteredRows = useMemo(() => {
    return normalizedRows.filter((row) => {
      if (subTab === 'Todo' && (row.hasScore || row.hasHold)) return false;
      if (subTab === 'Upcoming' && !(row.dueMs !== null && row.dueMs >= nowMs)) return false;
      if (subTab === 'Recent') {
        const isRecent =
          row.hasScore ||
          (row.dueMs !== null && Math.abs(nowMs - row.dueMs) <= fourteenDaysMs);
        if (!isRecent) return false;
      }
      if (subTab === 'Problematic') {
        if (row.hasHold) return false;
        const isLowScore = row.pct !== null && row.pct < 70;
        const isMissing = !row.hasScore && row.isPastDue;
        if (!isLowScore && !isMissing) return false;
      }

      if (childFilter !== 'ALL' && row.childId !== childFilter) return false;
      if (classFilter !== 'ALL' && row.classId !== classFilter) return false;
      if (periodFilter !== 'ALL' && row.grdPrd !== periodFilter) return false;
      if (categoryFilter !== 'ALL' && row.catCode !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && row.statusCode !== statusFilter) return false;

      return true;
    });
  }, [
    normalizedRows,
    subTab,
    childFilter,
    classFilter,
    periodFilter,
    categoryFilter,
    statusFilter,
    nowMs,
    fourteenDaysMs
  ]);

  const colSpanCount = showChildColumn ? 12 : 11;

  return (
    <main style={{ padding: '6px 24px 28px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '12px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '22px',
            paddingTop: '4px',
            flexWrap: 'wrap'
          }}
        >
          {SUB_TABS.map((tab) => {
            const active = subTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSubTab(tab)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: active
                    ? `2px solid ${HIBISCUS_COLORS.coral}`
                    : '2px solid transparent',
                  padding: '4px 2px',
                  cursor: 'pointer',
                  fontSize: '0.86rem',
                  fontWeight: '700',
                  color: active ? HIBISCUS_COLORS.leafGreen : HIBISCUS_COLORS.charcoal
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          title="Print Assignments"
          onClick={() => window.print()}
          style={{
            backgroundColor: HIBISCUS_COLORS.cardBg,
            border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
            borderRadius: '5px',
            padding: '5px 8px',
            cursor: 'pointer',
            color: HIBISCUS_COLORS.charcoal,
            display: 'inline-flex',
            alignItems: 'center',
            flexShrink: 0
          }}
        >
          <Printer size={15} />
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '14px',
          flexWrap: 'wrap'
        }}
      >
        {showChildColumn && childrenList.length > 0 && (
          <select
            value={childFilter}
            onChange={(e) => setChildFilter(e.target.value)}
            style={selectStyle}
            aria-label="Filter by child"
          >
            <option value="ALL">All Children</option>
            {childrenList.map((ch) => (
              <option key={ch.id} value={String(ch.id)}>
                {ch.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          style={selectStyle}
          aria-label="Filter by class"
        >
          <option value="ALL">All Classes</option>
          {classFilterOptions.map((cls) => (
            <option key={cls.id ?? cls.name} value={String(cls.id ?? cls.name)}>
              {cls.name || cls.title}
            </option>
          ))}
        </select>

        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          style={selectStyle}
          aria-label="Filter by grading period"
        >
          <option value="ALL">All Grading Periods</option>
          {gradingPeriodOptions.map((gp) => (
            <option key={gp} value={gp}>
              {gp}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={selectStyle}
          aria-label="Filter by category"
        >
          <option value="ALL">All Categories</option>
          {categoryOptions.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={selectStyle}
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="C">Completed (C)</option>
          <option value="U">Ungraded (U)</option>
          <option value="M">Missing (M)</option>
          <option value="H">Hold (H)</option>
        </select>
      </div>

      <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto', maxHeight: '62vh' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.82rem',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
              <tr
                style={{
                  backgroundColor: HIBISCUS_COLORS.navWarm,
                  borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  textAlign: 'left'
                }}
              >
                <th style={thStyle}>Assignment</th>
                {showChildColumn && <th style={thStyle}>Child</th>}
                <th style={{ ...thStyle, textAlign: 'center' }}>Status</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Score</th>
                <th style={thStyle}>Grade</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Grd Prd</th>
                <th style={thStyle}>Assigned</th>
                <th style={thStyle}>Due</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Type</th>
                <th style={thStyle}>Class</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Cat</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Value</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={colSpanCount} style={emptyTdStyle}>
                    Loading assignments...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={colSpanCount} style={emptyTdStyle}>
                    No assignments match the current filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => {
                  const isFailing = row.pct !== null && row.pct < 70;
                  return (
                    <tr
                      key={row.id}
                      style={{
                        borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                        backgroundColor:
                          idx % 2 === 0 ? HIBISCUS_COLORS.cardBg : '#FCFBF9'
                      }}
                    >
                      <td style={{ ...tdStyle, fontWeight: '500' }}>{row.title}</td>
                      {showChildColumn && (
                        <td style={{ ...tdStyle, fontWeight: '500' }}>{row.childName}</td>
                      )}

                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <span
                          title={row.statusLabel}
                          style={{
                            ...codeBadgeStyle,
                            color:
                              row.statusCode === 'M' || row.statusCode === 'H'
                                ? HIBISCUS_COLORS.crimson
                                : row.statusCode === 'C'
                                ? HIBISCUS_COLORS.leafGreen
                                : HIBISCUS_COLORS.textMuted
                          }}
                        >
                          {row.statusCode}
                        </span>
                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums',
                          color: row.hasHold ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.textBody,
                          fontWeight: row.hasHold ? '600' : '400'
                        }}
                      >
                        {row.scoreText}
                      </td>

                      <td style={tdStyle}>
                        {row.hasHold ? (
                          <strong style={{ color: HIBISCUS_COLORS.crimson }}>Hold</strong>
                        ) : row.hasScore ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '10px',
                              fontVariantNumeric: 'tabular-nums'
                            }}
                          >
                            <span>{row.pctText}</span>
                            <strong
                              style={{
                                color: isFailing
                                  ? HIBISCUS_COLORS.crimson
                                  : HIBISCUS_COLORS.charcoal
                              }}
                            >
                              {row.letter}
                            </strong>
                          </span>
                        ) : null}
                      </td>

                      <td style={{ ...tdStyle, textAlign: 'center' }}>{row.grdPrd}</td>
                      <td style={tdStyle}>{row.assignedText}</td>
                      <td style={tdStyle}>{row.dueText}</td>

                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <span title={row.typeLabel} style={codeBadgeStyle}>
                          {row.typeCode}
                        </span>
                      </td>

                      <td style={tdStyle}>
                        {row.matchedClass && onSelectClass ? (
                          <button
                            type="button"
                            onClick={() => onSelectClass(row.matchedClass)}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              color: HIBISCUS_COLORS.crimson,
                              fontSize: '0.82rem',
                              fontWeight: '500'
                            }}
                          >
                            {row.className}
                          </button>
                        ) : (
                          row.className
                        )}
                      </td>

                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <span title={row.catFull} style={codeBadgeStyle}>
                          {row.catCode}
                        </span>
                      </td>

                      <td
                        style={{
                          ...tdStyle,
                          textAlign: 'right',
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        {row.valueText}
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
            padding: '9px 14px',
            backgroundColor: HIBISCUS_COLORS.surfaceWarm,
            borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
            fontSize: '0.75rem',
            fontWeight: '700',
            color: HIBISCUS_COLORS.textMuted,
            letterSpacing: '0.3px'
          }}
        >
          ITEMS: {filteredRows.length}
        </div>
      </section>
    </main>
  );
}

const selectStyle = {
  backgroundColor: HIBISCUS_COLORS.cardBg,
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  borderRadius: '4px',
  padding: '6px 10px',
  fontSize: '0.82rem',
  color: HIBISCUS_COLORS.charcoal,
  cursor: 'pointer',
  outline: 'none'
};

const thStyle = {
  padding: '10px 12px',
  fontWeight: '700',
  fontSize: '0.79rem',
  color: HIBISCUS_COLORS.charcoal,
  whiteSpace: 'nowrap'
};

const tdStyle = {
  padding: '10px 12px',
  fontSize: '0.81rem',
  color: HIBISCUS_COLORS.textBody,
  whiteSpace: 'nowrap'
};

const codeBadgeStyle = {
  borderBottom: `1px dotted ${HIBISCUS_COLORS.textMuted}`,
  paddingBottom: '1px',
  cursor: 'help',
  fontSize: '0.79rem',
  fontWeight: '600'
};

const emptyTdStyle = {
  padding: '22px 14px',
  fontSize: '0.84rem',
  color: HIBISCUS_COLORS.textMuted
};