import React, { useMemo, useState } from "react";

/**
 * Normalizes a numeric score or percentage safely.
 * Returns null when blank/null/undefined/NaN so ungraded items are not treated as 0.
 */
export function parseNumericScore(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Computes assignment score summary (graded, passing, failing, ungraded, average %).
 */
export function computeAssignmentStats(assignment, passingThreshold = 70) {
  const scoresObj =
    assignment && typeof assignment.scores === "object" && assignment.scores !== null
      ? assignment.scores
      : {};
  const maxPoints = parseNumericScore(assignment?.maxPoints ?? assignment?.pointsPossible);
  const entries = Object.values(scoresObj);

  let gradedCount = 0;
  let passingCount = 0;
  let failingCount = 0;
  let ungradedCount = 0;
  let pctSum = 0;

  for (const raw of entries) {
    const rawScore =
      raw && typeof raw === "object"
        ? parseNumericScore(raw.score ?? raw.points ?? raw.value)
        : parseNumericScore(raw);

    if (rawScore === null) {
      ungradedCount += 1;
      continue;
    }

    const pct =
      maxPoints && maxPoints > 0 ? (rawScore / maxPoints) * 100 : rawScore;

    gradedCount += 1;
    pctSum += pct;

    if (pct >= passingThreshold) {
      passingCount += 1;
    } else {
      failingCount += 1;
    }
  }

  const averagePct = gradedCount > 0 ? Number((pctSum / gradedCount).toFixed(1)) : null;

  return {
    totalEntries: entries.length,
    gradedCount,
    passingCount,
    failingCount,
    ungradedCount,
    averagePct,
  };
}

export default function AssignmentsTableView({
  assignments = [],
  classes = [],
  students = [],
  lockedClassId = null,
  lockedClassName = "",
  passingThreshold = 70,
  onNewAssignment,
  onEditAssignment,
  onDeleteAssignment,
  onSelectClassOverview,
  onViewClassStudents,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClassId, setSelectedClassId] = useState(lockedClassId || "ALL");
  const [selectedPeriod, setSelectedPeriod] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | HAS_FAILING | ALL_PASSING | UNGRADED

  const effectiveClassId = lockedClassId || selectedClassId;

  const classMap = useMemo(() => {
    const map = new Map();
    for (const c of classes) {
      const id = String(c.id ?? c.classId ?? "");
      if (id) map.set(id, c);
    }
    return map;
  }, [classes]);

  const studentCountByClass = useMemo(() => {
    const counts = new Map();
    for (const c of classes) {
      const cid = String(c.id ?? c.classId ?? "");
      if (cid) counts.set(cid, 0);
    }
    for (const s of students) {
      const enrolledIds = Array.isArray(s.classIds)
        ? s.classIds.map(String)
        : s.classId !== undefined && s.classId !== null
        ? [String(s.classId)]
        : [];
      for (const cid of enrolledIds) {
        if (cid) counts.set(cid, (counts.get(cid) || 0) + 1);
      }
    }
    return counts;
  }, [classes, students]);

  const periods = useMemo(() => {
    const set = new Set();
    for (const a of assignments) {
      if (a.gradingPeriod) set.add(String(a.gradingPeriod));
    }
    return ["ALL", ...Array.from(set)];
  }, [assignments]);

  const categories = useMemo(() => {
    const set = new Set();
    for (const a of assignments) {
      if (a.category) set.add(String(a.category));
    }
    return ["ALL", ...Array.from(set)];
  }, [assignments]);

  const enrichedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return assignments
      .map((a) => {
        const cid = String(a.classId ?? "");
        const cls = classMap.get(cid);
        const className =
          cls?.name || cls?.title || a.className || lockedClassName || "Unassigned Class";
        const stats = computeAssignmentStats(a, passingThreshold);
        const classStudentCount =
          studentCountByClass.get(cid) ??
          (Array.isArray(cls?.studentIds) ? cls.studentIds.length : 0);

        return {
          ...a,
          _classId: cid,
          _className: className,
          _classStudentCount: classStudentCount,
          _stats: stats,
        };
      })
      .filter((row) => {
        if (effectiveClassId !== "ALL" && row._classId !== String(effectiveClassId)) {
          return false;
        }
        if (selectedPeriod !== "ALL" && String(row.gradingPeriod || "") !== selectedPeriod) {
          return false;
        }
        if (selectedCategory !== "ALL" && String(row.category || "") !== selectedCategory) {
          return false;
        }
        if (statusFilter === "HAS_FAILING" && row._stats.failingCount === 0) {
          return false;
        }
        if (statusFilter === "ALL_PASSING" && (row._stats.gradedCount === 0 || row._stats.failingCount > 0)) {
          return false;
        }
        if (statusFilter === "UNGRADED" && row._stats.ungradedCount === 0) {
          return false;
        }
        if (q) {
          const hay = `${row.title || ""} ${row._className} ${row.category || ""} ${row.gradingPeriod || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [
    assignments,
    classMap,
    studentCountByClass,
    passingThreshold,
    effectiveClassId,
    selectedPeriod,
    selectedCategory,
    statusFilter,
    searchQuery,
    lockedClassName,
  ]);

  const summaryCounts = useMemo(() => {
    let totalFailing = 0;
    let totalPassing = 0;
    let totalUngraded = 0;
    let assignmentsWithFailures = 0;

    for (const row of enrichedRows) {
      totalFailing += row._stats.failingCount;
      totalPassing += row._stats.passingCount;
      totalUngraded += row._stats.ungradedCount;
      if (row._stats.failingCount > 0) assignmentsWithFailures += 1;
    }

    return {
      shownAssignments: enrichedRows.length,
      totalAssignments: assignments.length,
      totalFailing,
      totalPassing,
      totalUngraded,
      assignmentsWithFailures,
    };
  }, [enrichedRows, assignments.length]);

  const handleClassClick = (e, row) => {
    e.preventDefault();
    if (!row._classId) return;
    onSelectClassOverview?.(row._classId, row._className);
  };

  const handleStudentCountClick = (e, row) => {
    e.preventDefault();
    if (!row._classId) return;
    onViewClassStudents?.(row._classId, row._className);
  };

  return (
    <div className="assignments-table-view">
      {/* Accurate Summary Bar including Failing Counts */}
      <div className="table-summary-bar" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        <span>
          <strong>Assignments:</strong> {summaryCounts.shownAssignments}
          {summaryCounts.shownAssignments !== summaryCounts.totalAssignments
            ? ` of ${summaryCounts.totalAssignments}`
            : ""}
        </span>
        <span>
          <strong>Passing Scores:</strong> {summaryCounts.totalPassing}
        </span>
        <span style={{ color: summaryCounts.totalFailing > 0 ? "#b91c1c" : "inherit" }}>
          <strong>Failing Scores (&lt;{passingThreshold}%):</strong> {summaryCounts.totalFailing} (
          {summaryCounts.assignmentsWithFailures} assignment
          {summaryCounts.assignmentsWithFailures === 1 ? "" : "s"} affected)
        </span>
        <span>
          <strong>Ungraded:</strong> {summaryCounts.totalUngraded}
        </span>
      </div>

      {/* Filters & Action */}
      <div className="table-toolbar" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
        <input
          type="search"
          placeholder="Search assignments or class..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        {!lockedClassId ? (
          <select
            aria-label="Filter by class"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <option value="ALL">All Classes ({classes.length})</option>
            {classes.map((c) => {
              const id = String(c.id ?? c.classId ?? "");
              return (
                <option key={id} value={id}>
                  {c.name || c.title || id}
                </option>
              );
            })}
          </select>
        ) : (
          <span className="locked-class-badge">Class: {lockedClassName || lockedClassId}</span>
        )}

        <select
          aria-label="Filter by grading period"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
        >
          {periods.map((p) => (
            <option key={p} value={p}>
              {p === "ALL" ? "All Periods" : p}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === "ALL" ? "All Categories" : cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by score status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="HAS_FAILING">Has Failing Scores</option>
          <option value="ALL_PASSING">All Graded Passing</option>
          <option value="UNGRADED">Has Ungraded</option>
        </select>

        {onNewAssignment && (
          <button type="button" onClick={() => onNewAssignment(effectiveClassId !== "ALL" ? effectiveClassId : "")}>
            + New Assignment
          </button>
        )}
      </div>

      {/* Table */}
      <div className="table-scroll-wrapper" style={{ overflowX: "auto", overflowY: "visible" }}>
        <table className="assignments-table" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th>Assignment</th>
              <th>Class</th>
              <th>Students</th>
              <th>Category</th>
              <th>Period</th>
              <th>Max Pts</th>
              <th>Avg</th>
              <th>Passing</th>
              <th>Failing</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {enrichedRows.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: "center", padding: "1rem" }}>
                  No assignments match the current filters.
                </td>
              </tr>
            ) : (
              enrichedRows.map((row, idx) => {
                const rowId = row.id ?? row.assignmentId ?? `row-${idx}`;
                return (
                  <tr key={rowId}>
                    <td>
                      <strong>{row.title || "Untitled Assignment"}</strong>
                    </td>
                    <td>
                      {row._classId ? (
                        <button
                          type="button"
                          className="link-button"
                          onClick={(e) => handleClassClick(e, row)}
                          title={`Open ${row._className} Overview`}
                        >
                          {row._className}
                        </button>
                      ) : (
                        row._className
                      )}
                    </td>
                    <td>
                      {row._classId ? (
                        <button
                          type="button"
                          className="link-button"
                          onClick={(e) => handleStudentCountClick(e, row)}
                          title={`View students in ${row._className}`}
                        >
                          {row._classStudentCount} student{row._classStudentCount === 1 ? "" : "s"}
                        </button>
                      ) : (
                        `${row._classStudentCount}`
                      )}
                    </td>
                    <td>{row.category || "—"}</td>
                    <td>{row.gradingPeriod || "—"}</td>
                    <td>{row.maxPoints ?? row.pointsPossible ?? "—"}</td>
                    <td>
                      {row._stats.averagePct !== null ? `${row._stats.averagePct}%` : "—"}
                    </td>
                    <td>{row._stats.passingCount}</td>
                    <td style={{ color: row._stats.failingCount > 0 ? "#b91c1c" : "inherit", fontWeight: row._stats.failingCount > 0 ? 600 : 400 }}>
                      {row._stats.failingCount}
                    </td>
                    <td>
                      <button type="button" onClick={() => onEditAssignment?.(row)}>
                        Edit / Scores
                      </button>{" "}
                      <button type="button" onClick={() => onDeleteAssignment?.(row)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}