import React, { useState, useEffect, useRef } from 'react';
import { loadGradebookOptions, saveGradebookOptionsSection } from './gradebookOptionsStore';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const getTermNamingRule = (count) => {
  const n = Number(count);
  if (n === 2) {
    return { label: 'Semester', abbrPrefix: 'S' };
  }
  if (n === 3) {
    return { label: 'Trimester', abbrPrefix: 'T' };
  }
  if (n === 4) {
    return { label: 'Quarter', abbrPrefix: 'Q' };
  }
  return { label: 'Term', abbrPrefix: 'T' };
};

const parseIsoDate = (isoStr) => {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, dateObj: d };
};

const toIsoDate = (year, month, day) => {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
};

const formatDisplayDate = (isoStr) => {
  const parsed = parseIsoDate(isoStr);
  if (!parsed) return '';
  const monthName = MONTHS_LONG[parsed.month - 1];
  const dayPadded = String(parsed.day).padStart(2, '0');
  const weekday = WEEKDAYS_LONG[parsed.dateObj.getUTCDay()];
  return `${monthName} ${dayPadded}, ${parsed.year} (${weekday})`;
};

function CalendarDatePicker({ value, placeholder, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const initialParsed = parseIsoDate(value);
  const now = new Date();
  const [viewYear, setViewYear] = useState(initialParsed ? initialParsed.year : now.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialParsed ? initialParsed.month : now.getMonth() + 1);

  useEffect(() => {
    const p = parseIsoDate(value);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(d);
  }

  const stepMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const selectDay = (day) => {
    const iso = toIsoDate(viewYear, viewMonth, day);
    onChange(iso);
    setOpen(false);
  };

  const displayText = value ? formatDisplayDate(value) : '';

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <div
        onClick={() => setOpen((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          border: open ? '1px solid #F26D3D' : '1px solid #CBD5E1',
          borderRadius: '4px',
          padding: '6px 10px',
          backgroundColor: '#FFFFFF',
          cursor: 'pointer',
          fontSize: '0.84rem',
          color: displayText ? '#1F2933' : '#94A3B8',
          minHeight: '32px',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {displayText || placeholder || 'Select date from calendar'}
        </span>
        <span style={{ fontSize: '0.95rem', flexShrink: 0 }} aria-hidden="true">
          📅
        </span>
      </div>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 50,
            width: '268px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '6px',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)',
            padding: '10px'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px'
            }}
          >
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              style={{
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                borderRadius: '4px',
                padding: '2px 8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                color: '#334E68'
              }}
            >
              ‹
            </button>
            <div style={{ fontWeight: '700', fontSize: '0.84rem', color: '#1F2933' }}>
              {MONTHS_SHORT[viewMonth - 1]} {viewYear}
            </div>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              style={{
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                borderRadius: '4px',
                padding: '2px 8px',
                cursor: 'pointer',
                fontWeight: 'bold',
                color: '#334E68'
              }}
            >
              ›
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '2px',
              textAlign: 'center',
              marginBottom: '4px'
            }}
          >
            {WEEKDAYS_SHORT.map((wd) => (
              <div
                key={wd}
                style={{ fontSize: '0.72rem', fontWeight: '700', color: '#64748B', padding: '2px 0' }}
              >
                {wd}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '2px',
              textAlign: 'center'
            }}
          >
            {cells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} style={{ height: '28px' }} />;
              }
              const cellIso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = value === cellIso;
              return (
                <button
                  key={cellIso}
                  type="button"
                  onClick={() => selectDay(day)}
                  style={{
                    height: '28px',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    fontWeight: isSelected ? '700' : '400',
                    backgroundColor: isSelected ? '#F26D3D' : 'transparent',
                    color: isSelected ? '#FFFFFF' : '#1F2933',
                    cursor: 'pointer'
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '8px',
              paddingTop: '6px',
              borderTop: '1px solid #F1F5F9',
              fontSize: '0.76rem'
            }}
          >
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748B',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#334E68',
                fontWeight: '700',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const buildPeriodsForCount = (count, existingPeriods = []) => {
  const safeCount = Math.max(1, Math.min(12, Number(count) || 1));
  const { label, abbrPrefix } = getTermNamingRule(safeCount);
  return Array.from({ length: safeCount }, (_, idx) => {
    const existing = existingPeriods[idx] || {};
    return {
      id: existing.id || `gp-${safeCount}-${idx + 1}`,
      name: `${label} ${idx + 1}`,
      abbr: `${abbrPrefix}${idx + 1}`,
      startDate: existing.startDate || '',
      endDate: existing.endDate || ''
    };
  });
};

const DEFAULT_PERIODS = buildPeriodsForCount(3, [
  { id: 'gp-1', startDate: '2026-09-01', endDate: '2026-11-13' },
  { id: 'gp-2', startDate: '2026-11-16', endDate: '2027-01-22' },
  { id: 'gp-3', startDate: '2027-01-25', endDate: '2027-04-02' }
]);

const DEFAULT_GRADING_PERIODS_STATE = {
  schoolYear: '2026 - 2027',
  periodCount: 3,
  periods: DEFAULT_PERIODS,
  summaries: [
    {
      id: 'sum-1',
      name: 'Final',
      abbr: 'F',
      starts: DEFAULT_PERIODS[0].name,
      ends: DEFAULT_PERIODS[DEFAULT_PERIODS.length - 1].name,
      method: 'Average'
    }
  ]
};

export default function GradingPeriodsTab({
  teacherUsername = 'mrwoo',
  tenantId = 'mrwoo',
  onSaved
}) {
  const loadInitialState = () => {
    const opts = loadGradebookOptions(tenantId, teacherUsername);
    const savedGp = opts?.gradingPeriods;
    if (savedGp && Array.isArray(savedGp.periods) && savedGp.periods.length > 0) {
      const count = Math.max(1, Math.min(12, Number(savedGp.periodCount) || savedGp.periods.length));
      const periods = buildPeriodsForCount(count, savedGp.periods);
      return {
        ...DEFAULT_GRADING_PERIODS_STATE,
        ...savedGp,
        periodCount: count,
        periods,
        summaries:
          Array.isArray(savedGp.summaries) && savedGp.summaries.length > 0
            ? savedGp.summaries.map((s, i) =>
                i === 0
                  ? { ...s, starts: periods[0].name, ends: periods[periods.length - 1].name }
                  : s
              )
            : [
                {
                  id: 'sum-1',
                  name: 'Final',
                  abbr: 'F',
                  starts: periods[0].name,
                  ends: periods[periods.length - 1].name,
                  method: 'Average'
                }
              ]
      };
    }
    return DEFAULT_GRADING_PERIODS_STATE;
  };

  const [savedSnapshot, setSavedSnapshot] = useState(loadInitialState);
  const [draft, setDraft] = useState(loadInitialState);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadInitialState();
    setSavedSnapshot(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handlePeriodCountChange = (e) => {
    const nextCount = Math.max(1, Math.min(12, Number(e.target.value) || 1));
    setDraft((prev) => {
      const nextPeriods = buildPeriodsForCount(nextCount, prev.periods);
      const firstName = nextPeriods[0]?.name || '';
      const lastName = nextPeriods[nextPeriods.length - 1]?.name || '';
      const nextSummaries = prev.summaries.map((sum, idx) =>
        idx === 0 ? { ...sum, starts: firstName, ends: lastName } : sum
      );
      return {
        ...prev,
        periodCount: nextCount,
        periods: nextPeriods,
        summaries: nextSummaries
      };
    });
    setStatusMessage('');
  };

  const handlePeriodFieldChange = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      periods: prev.periods.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    }));
    setStatusMessage('');
  };

  const handleAddSummary = () => {
    const firstName = draft.periods[0]?.name || '';
    const lastName = draft.periods[draft.periods.length - 1]?.name || '';
    setDraft((prev) => ({
      ...prev,
      summaries: [
        ...prev.summaries,
        {
          id: `sum-${Date.now()}-${prev.summaries.length}`,
          name: `Summary ${prev.summaries.length + 1}`,
          abbr: `S${prev.summaries.length + 1}`,
          starts: firstName,
          ends: lastName,
          method: 'Average'
        }
      ]
    }));
    setStatusMessage('');
  };

  const handleSummaryChange = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      summaries: prev.summaries.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    }));
    setStatusMessage('');
  };

  const handleRemoveSummary = (id) => {
    setDraft((prev) => ({
      ...prev,
      summaries: prev.summaries.filter((item) => item.id !== id)
    }));
    setStatusMessage('');
  };

  const handleSave = () => {
    const normalized = {
      ...draft,
      periodCount: draft.periods.length
    };
    saveGradebookOptionsSection(tenantId, teacherUsername, 'gradingPeriods', normalized);
    setSavedSnapshot(normalized);
    setDraft(normalized);
    setStatusMessage('Grading periods saved.');
    if (typeof onSaved === 'function') {
      onSaved(normalized);
    }
  };

  const handleCancel = () => {
    setDraft(savedSnapshot);
    setStatusMessage('Changes discarded.');
  };

  const activeLabelName = getTermNamingRule(draft.periods.length).label;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '980px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          flexWrap: 'wrap'
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 6px 0', color: '#2E5A36', fontSize: '1.15rem' }}>
            Grading Periods
          </h3>
          <p style={{ margin: 0, color: '#52606D', fontSize: '0.86rem', lineHeight: '1.5' }}>
            A gradebook is meant to be used to track your students&apos; grades for a finite period of time.
            For K-12 teachers this is usually a full school year and for college professors a single semester.
            Grading periods (terms, semesters, quarters) allow you to define how this finite amount of time
            should be divided up for the purpose of tracking grades. You can define up to 12 grading periods.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleSave}
            style={{
              backgroundColor: '#F26D3D',
              color: '#FFFFFF',
              border: '1px solid #E3532B',
              borderRadius: '5px',
              padding: '7px 18px',
              fontSize: '0.84rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Save
          </button>
          <button
            type="button"
            onClick={handleCancel}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#1F2933',
              border: '1px solid #CBD5E1',
              borderRadius: '5px',
              padding: '7px 16px',
              fontSize: '0.84rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '8px 14px',
            borderRadius: '6px',
            backgroundColor: '#FFF5F0',
            border: '1px solid #F7B733',
            color: '#1F2933',
            fontSize: '0.84rem',
            fontWeight: '600'
          }}
        >
          {statusMessage}
        </div>
      )}

      {/* School Year */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            backgroundColor: '#F3F4F6',
            padding: '8px 14px',
            fontSize: '0.82rem',
            fontWeight: '700',
            color: '#334E68',
            borderBottom: '1px solid #E6DFD8'
          }}
        >
          School Year
        </div>
        <div style={{ padding: '12px 14px' }}>
          <input
            type="text"
            value={draft.schoolYear}
            onChange={(e) => {
              setDraft((prev) => ({ ...prev, schoolYear: e.target.value }));
              setStatusMessage('');
            }}
            style={{
              border: '1px solid #CBD5E1',
              borderRadius: '4px',
              padding: '6px 10px',
              fontSize: '0.86rem',
              color: '#1F2933',
              minWidth: '180px'
            }}
          />
        </div>
      </div>

      {/* Number of Grading Periods */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            backgroundColor: '#F3F4F6',
            padding: '8px 14px',
            fontSize: '0.82rem',
            fontWeight: '700',
            color: '#334E68',
            borderBottom: '1px solid #E6DFD8'
          }}
        >
          Number of Grading Periods
        </div>
        <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <select
            value={draft.periods.length}
            onChange={handlePeriodCountChange}
            style={{
              border: '1px solid #CBD5E1',
              borderRadius: '4px',
              padding: '6px 12px',
              fontSize: '0.86rem',
              color: '#1F2933',
              backgroundColor: '#FFFFFF',
              minWidth: '80px',
              cursor: 'pointer'
            }}
          >
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                {num}
              </option>
            ))}
          </select>
          <span style={{ fontSize: '0.82rem', color: '#52606D' }}>
            Label type: <strong>{activeLabelName}</strong>
          </span>
        </div>
      </div>

      {/* Grading Periods Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          overflow: 'visible'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Grading Period</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '90px' }}>Abbr</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '240px' }}>Start Date</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '240px' }}>End Date</th>
            </tr>
          </thead>
          <tbody>
            {draft.periods.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => handlePeriodFieldChange(row.id, 'name', e.target.value)}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '6px 8px',
                      fontSize: '0.84rem'
                    }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.abbr}
                    onChange={(e) => handlePeriodFieldChange(row.id, 'abbr', e.target.value)}
                    style={{
                      width: '70px',
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '6px 8px',
                      fontSize: '0.84rem'
                    }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <CalendarDatePicker
                    value={row.startDate}
                    placeholder="e.g. November 16, 2026 (Monday)"
                    onChange={(iso) => handlePeriodFieldChange(row.id, 'startDate', iso)}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <CalendarDatePicker
                    value={row.endDate}
                    placeholder="e.g. January 22, 2027 (Friday)"
                    onChange={(iso) => handlePeriodFieldChange(row.id, 'endDate', iso)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Grading Periods Summary */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          overflowX: 'auto'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Grading Periods Summary</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '90px' }}>Abbr</th>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Starts</th>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Ends</th>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Method</th>
              <th style={{ padding: '9px 14px', width: '40px' }} />
            </tr>
          </thead>
          <tbody>
            {draft.summaries.map((sum) => (
              <tr key={sum.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={sum.name}
                    onChange={(e) => handleSummaryChange(sum.id, 'name', e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '5px 8px',
                      fontSize: '0.84rem',
                      width: '140px'
                    }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={sum.abbr}
                    onChange={(e) => handleSummaryChange(sum.id, 'abbr', e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '5px 8px',
                      fontSize: '0.84rem',
                      width: '60px'
                    }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <select
                    value={sum.starts}
                    onChange={(e) => handleSummaryChange(sum.id, 'starts', e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '5px 8px',
                      fontSize: '0.84rem',
                      backgroundColor: '#FFFFFF'
                    }}
                  >
                    {draft.periods.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <select
                    value={sum.ends}
                    onChange={(e) => handleSummaryChange(sum.id, 'ends', e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '5px 8px',
                      fontSize: '0.84rem',
                      backgroundColor: '#FFFFFF'
                    }}
                  >
                    {draft.periods.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <select
                    value={sum.method}
                    onChange={(e) => handleSummaryChange(sum.id, 'method', e.target.value)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '4px',
                      padding: '5px 8px',
                      fontSize: '0.84rem',
                      backgroundColor: '#FFFFFF'
                    }}
                  >
                    <option value="Average">Average</option>
                    <option value="Weighted Average">Weighted Average</option>
                    <option value="Cumulative Points">Cumulative Points</option>
                  </select>
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => handleRemoveSummary(sum.id)}
                    title="Remove summary"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#64748B',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: 'bold'
                    }}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={handleAddSummary}
          style={{
            backgroundColor: '#FFFFFF',
            color: '#334E68',
            border: '1px solid #CBD5E1',
            borderRadius: '4px',
            padding: '7px 14px',
            fontSize: '0.78rem',
            fontWeight: '700',
            letterSpacing: '0.4px',
            cursor: 'pointer'
          }}
        >
          + SUMMARY
        </button>
      </div>
    </div>
  );
}