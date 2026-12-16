import React, { useEffect, useState, useMemo } from 'react';
import {
  CornerUpLeft,
  Calendar as CalendarIcon,
  Video,
  FileText,
  Megaphone,
  BookOpen,
  Rss,
  ClipboardList,
  ShieldAlert,
  Award,
  GraduationCap,
  FolderOpen,
  Mail,
  User
} from 'lucide-react';
import {
  HIBISCUS_COLORS,
  cardStyle,
  normalizeList,
  parseDueDateMs
} from '../shared/HibiscusTheme';

const API_BASE = 'http://localhost:8080/api';

const MORE_ITEMS = [
  'Attendance',
  'Behavior',
  'Reports',
  'Grades',
  'Calendar',
  'Video Meetings',
  'Memos',
  'Bulletins',
  'Announcements',
  'Messages',
  'Lessons',
  'Blogs',
  'Files',
  'Profile'
];

const normalizePersonKey = (val = '') =>
  String(val || '')
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export default function StudentMoreTab({
  activeSection = 'Attendance',
  studentId = null,
  studentName = '',
  studentKeys = [],
  classesList = [],
  allAssignments = [],
  newsItems = [],
  upcomingEvents = [],
  tenantId = 'mrwoo',
  teacherUsername = 'mrwoo',
  onSelectMoreSection,
  onBackHome
}) {
  const section = MORE_ITEMS.includes(activeSection) ? activeSection : 'Attendance';
  const ownerKey = String(teacherUsername || 'mrwoo').trim().toLowerCase() || 'mrwoo';
  const effectiveTenant =
    !tenantId || String(tenantId).trim().toLowerCase() === 'default_school'
      ? ownerKey
      : String(tenantId).trim();

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [behaviorRecords, setBehaviorRecords] = useState([]);
  const [extraItems, setExtraItems] = useState([]);
  const [isLoadingSection, setIsLoadingSection] = useState(false);

  const keySet = useMemo(() => {
    const set = new Set(
      (Array.isArray(studentKeys) ? studentKeys : [])
        .map((k) => String(k ?? '').trim().toLowerCase())
        .filter(Boolean)
    );
    if (studentId != null && String(studentId).trim() !== '') {
      set.add(String(studentId).trim().toLowerCase());
    }
    if (studentName) {
      set.add(normalizePersonKey(studentName));
    }
    return set;
  }, [studentKeys, studentId, studentName]);

  useEffect(() => {
    let cancelled = false;
    const query = `tenantId=${encodeURIComponent(effectiveTenant)}&teacherUsername=${encodeURIComponent(ownerKey)}`;

    const matchesCurrentStudent = (rec) => {
      if (!rec || typeof rec !== 'object') return false;
      if (keySet.size === 0) return true;

      const candidateIds = [
        rec.studentId,
        rec.student_id,
        rec.student?.id,
        rec.student?.studentId,
        rec.student?.username,
        rec.student?.email
      ]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map((v) => String(v).trim().toLowerCase());

      if (candidateIds.some((id) => keySet.has(id))) return true;

      const fullNameNorm = normalizePersonKey(
        rec.studentName ||
          rec.student_name ||
          (rec.student
            ? `${rec.student.firstName || ''} ${rec.student.lastName || ''} ${rec.student.name || ''}`
            : '')
      );
      return Boolean(fullNameNorm && keySet.has(fullNameNorm));
    };

    const loadSectionData = async () => {
      setIsLoadingSection(true);
      setExtraItems([]);

      try {
        if (section === 'Attendance') {
          const res = await fetch(`${API_BASE}/attendance?${query}`, {
            headers: { 'X-Tenant-Id': effectiveTenant }
          });
          if (res.ok && !cancelled) {
            const list = normalizeList(await res.json(), 'attendance');
            const filtered = list.filter(matchesCurrentStudent);
            setAttendanceRecords(filtered.length > 0 || keySet.size === 0 ? filtered : list);
          }
        } else if (section === 'Behavior') {
          const res = await fetch(`${API_BASE}/behavior?${query}`, {
            headers: { 'X-Tenant-Id': effectiveTenant }
          });
          if (res.ok && !cancelled) {
            const list = normalizeList(await res.json(), 'behavior');
            const filtered = list.filter(matchesCurrentStudent);
            setBehaviorRecords(filtered.length > 0 || keySet.size === 0 ? filtered : list);
          }
        } else if (
          [
            'Memos',
            'Lessons',
            'Blogs',
            'Video Meetings',
            'Announcements',
            'Messages',
            'Files'
          ].includes(section)
        ) {
          const endpointMap = {
            Memos: 'memos',
            Lessons: 'lessons',
            Blogs: 'blogs',
            'Video Meetings': 'meetings',
            Announcements: 'billboard',
            Messages: 'messages',
            Files: 'files'
          };
          const ep = endpointMap[section];
          const res = await fetch(`${API_BASE}/${ep}?${query}`, {
            headers: { 'X-Tenant-Id': effectiveTenant }
          });
          if (res.ok && !cancelled) {
            const raw = await res.json();
            const list = Array.isArray(raw) ? raw : normalizeList(raw, ep);
            setExtraItems(list);
          }
        }
      } catch {
        // Keep clean empty/fallback states when endpoint isn't available yet
      } finally {
        if (!cancelled) setIsLoadingSection(false);
      }
    };

    loadSectionData();
    return () => {
      cancelled = true;
    };
  }, [section, effectiveTenant, ownerKey, keySet]);

  const calendarEntries = useMemo(() => {
    const items = [];
    upcomingEvents.forEach((ev, idx) => {
      items.push({
        id: ev.id ?? `up-${idx}`,
        dateLabel: ev.meta || 'Upcoming',
        title: ev.title,
        tag: 'Due Date',
        accent: HIBISCUS_COLORS.coral
      });
    });
    allAssignments.forEach((a, idx) => {
      if (!a?.dueDate) return;
      const ms = parseDueDateMs(a.dueDate);
      items.push({
        id: a.id ?? `asgn-cal-${idx}`,
        dateLabel: a.dueDate,
        title: a.title || `Assignment ${idx + 1}`,
        tag: a?.course?.title || a?.courseTitle || 'Class',
        accent: HIBISCUS_COLORS.leafGreen,
        sortMs: ms ?? Number.MAX_SAFE_INTEGER
      });
    });
    return items.slice(0, 12);
  }, [upcomingEvents, allAssignments]);

  const renderSectionBody = () => {
    if (isLoadingSection) {
      return (
        <div style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '20px' }}>
          <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
            Loading {section.toLowerCase()}...
          </p>
        </div>
      );
    }

    switch (section) {
      case 'Attendance': {
        const presentCount = attendanceRecords.filter((r) =>
          String(r?.status || '').toLowerCase().includes('present')
        ).length;
        const absentCount = attendanceRecords.filter((r) =>
          String(r?.status || '').toLowerCase().includes('absent')
        ).length;
        const tardyCount = attendanceRecords.filter((r) =>
          String(r?.status || '').toLowerCase().includes('tardy')
        ).length;

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '14px'
              }}
            >
              <div style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '14px 16px' }}>
                <div style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted }}>Present</div>
                <div style={{ fontSize: '1.3rem', fontWeight: '700', color: HIBISCUS_COLORS.leafGreen }}>
                  {presentCount}
                </div>
              </div>
              <div style={{ ...cardStyle(HIBISCUS_COLORS.gold), padding: '14px 16px' }}>
                <div style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted }}>Tardy</div>
                <div style={{ fontSize: '1.3rem', fontWeight: '700', color: HIBISCUS_COLORS.coral }}>
                  {tardyCount}
                </div>
              </div>
              <div style={{ ...cardStyle(HIBISCUS_COLORS.crimson), padding: '14px 16px' }}>
                <div style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted }}>Absent</div>
                <div style={{ fontSize: '1.3rem', fontWeight: '700', color: HIBISCUS_COLORS.crimson }}>
                  {absentCount}
                </div>
              </div>
            </div>

            <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: HIBISCUS_COLORS.navWarm,
                      borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      textAlign: 'left'
                    }}
                  >
                    <th style={thStyle}>Date</th>
                    <th style={thStyle}>Class</th>
                    <th style={thStyle}>Status</th>
                    <th style={thStyle}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceRecords.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={emptyTdStyle}>
                        No attendance entries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    attendanceRecords.map((rec, i) => (
                      <tr
                        key={rec?.id ?? `att-${i}`}
                        style={{ borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}` }}
                      >
                        <td style={tdStyle}>{rec?.date || rec?.attendanceDate || '—'}</td>
                        <td style={tdStyle}>{rec?.courseTitle || rec?.course?.title || 'All Classes'}</td>
                        <td style={tdStyle}>
                          <strong>{rec?.status || 'Recorded'}</strong>
                        </td>
                        <td style={tdStyle}>{rec?.notes || rec?.note || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div style={footerBarStyle}>ITEMS: {attendanceRecords.length}</div>
            </section>
          </div>
        );
      }

      case 'Behavior':
        return (
          <section style={{ ...cardStyle(HIBISCUS_COLORS.gold), overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: HIBISCUS_COLORS.navWarm,
                    borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                    textAlign: 'left'
                  }}
                >
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Type / Category</th>
                  <th style={thStyle}>Class</th>
                  <th style={thStyle}>Details</th>
                </tr>
              </thead>
              <tbody>
                {behaviorRecords.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={emptyTdStyle}>
                      No behavior log entries recorded for {studentName || 'this student'}.
                    </td>
                  </tr>
                ) : (
                  behaviorRecords.map((rec, i) => (
                    <tr
                      key={rec?.id ?? `beh-${i}`}
                      style={{ borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}` }}
                    >
                      <td style={tdStyle}>{rec?.date || rec?.createdAt || '—'}</td>
                      <td style={tdStyle}>
                        <strong>{rec?.type || rec?.category || 'Log Entry'}</strong>
                      </td>
                      <td style={tdStyle}>{rec?.courseTitle || rec?.course?.title || 'General'}</td>
                      <td style={tdStyle}>{rec?.description || rec?.notes || rec?.note || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div style={footerBarStyle}>ITEMS: {behaviorRecords.length}</div>
          </section>
        );

      case 'Reports':
      case 'Grades':
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '0.96rem', fontWeight: '700' }}>
                    {section === 'Grades' ? 'Course Grade Breakdown' : 'Academic Progress Summary'}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: HIBISCUS_COLORS.textMuted }}>
                    Current course averages across grading periods for {studentName || 'Student'}.
                  </p>
                </div>
                <button type="button" onClick={() => window.print()} style={primaryBtnStyle}>
                  Print Summary
                </button>
              </div>
            </section>

            <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: HIBISCUS_COLORS.navWarm,
                      borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      textAlign: 'left'
                    }}
                  >
                    <th style={thStyle}>Class</th>
                    <th style={thStyle}>Teacher</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>T1</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>T2</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>T3</th>
                    <th style={thStyle}>Overall</th>
                  </tr>
                </thead>
                <tbody>
                  {classesList.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={emptyTdStyle}>
                        No course grade data available.
                      </td>
                    </tr>
                  ) : (
                    classesList.map((cls) => (
                      <tr
                        key={cls.id}
                        style={{ borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}` }}
                      >
                        <td style={{ ...tdStyle, fontWeight: '600' }}>{cls.name}</td>
                        <td style={tdStyle}>{cls.teacherName || '—'}</td>
                        <td style={{ ...tdStyle, textAlign: 'center' }}>{cls.t1 || '—'}</td>
                        <td style={{ ...tdStyle, textAlign: 'center' }}>{cls.t2 || '—'}</td>
                        <td style={{ ...tdStyle, textAlign: 'center' }}>{cls.t3 || '—'}</td>
                        <td style={{ ...tdStyle, fontWeight: '700', color: HIBISCUS_COLORS.leafGreen }}>
                          {cls.grade || cls.shortGrade || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div style={footerBarStyle}>ITEMS: {classesList.length}</div>
            </section>
          </div>
        );

      case 'Calendar':
        return (
          <section style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '18px 20px' }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '700' }}>
              Upcoming Dates & Deadlines
            </h2>
            {calendarEntries.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                No scheduled events or assignment due dates on the calendar.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {calendarEntries.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 14px',
                      borderRadius: '6px',
                      backgroundColor: HIBISCUS_COLORS.surfaceWarm,
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      borderLeft: `3px solid ${item.accent}`
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.84rem' }}>{item.title}</div>
                      <div style={{ fontSize: '0.76rem', color: HIBISCUS_COLORS.textMuted }}>
                        {item.dateLabel}
                      </div>
                    </div>
                    <span style={pillStyle}>{item.tag}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'Bulletins':
        return (
          <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '18px 20px' }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '700' }}>
              School & Class Bulletins
            </h2>
            {newsItems.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                No announcements posted yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {newsItems.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      backgroundColor: HIBISCUS_COLORS.surfaceWarm
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                      <strong style={{ fontSize: '0.86rem' }}>{n.title}</strong>
                      {n.date && (
                        <span style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted }}>
                          {n.date}
                        </span>
                      )}
                    </div>
                    {n.body && (
                      <p style={{ margin: '6px 0 0 0', fontSize: '0.81rem', color: HIBISCUS_COLORS.textBody }}>
                        {n.body}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'Profile':
        return (
          <section style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '18px 20px' }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: '700' }}>
              Student Profile Details
            </h2>
            <div style={{ fontSize: '0.84rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>Student:</strong> {studentName || '—'}</div>
              <div><strong>Student ID:</strong> {studentId ?? '—'}</div>
              <div><strong>Enrolled Classes:</strong> {classesList.length}</div>
              <div><strong>Portal Scope:</strong> {ownerKey} ({effectiveTenant})</div>
            </div>
          </section>
        );

      default: {
        const itemsToShow =
          extraItems.length > 0 ? extraItems : section === 'Announcements' ? newsItems : [];

        return (
          <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '18px 20px' }}>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', fontWeight: '700' }}>
              {section}
            </h2>
            {itemsToShow.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
                No {section.toLowerCase()} available right now.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                {itemsToShow.map((it, idx) => (
                  <div
                    key={it?.id ?? `${section}-${idx}`}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '6px',
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      backgroundColor: HIBISCUS_COLORS.surfaceWarm
                    }}
                  >
                    <div style={{ fontWeight: '600', fontSize: '0.85rem' }}>
                      {it?.title || it?.subject || `${section} Item ${idx + 1}`}
                    </div>
                    {(it?.body || it?.content || it?.description || it?.summary) && (
                      <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: HIBISCUS_COLORS.textBody }}>
                        {it?.body || it?.content || it?.description || it?.summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      }
    }
  };

  const sectionIcon = () => {
    switch (section) {
      case 'Attendance':
        return <ClipboardList size={16} color={HIBISCUS_COLORS.leafGreen} />;
      case 'Behavior':
        return <ShieldAlert size={16} color={HIBISCUS_COLORS.crimson} />;
      case 'Reports':
      case 'Grades':
        return section === 'Grades' ? (
          <GraduationCap size={16} color={HIBISCUS_COLORS.leafGreen} />
        ) : (
          <Award size={16} color={HIBISCUS_COLORS.coral} />
        );
      case 'Calendar':
        return <CalendarIcon size={16} color={HIBISCUS_COLORS.leafGreen} />;
      case 'Video Meetings':
        return <Video size={16} color={HIBISCUS_COLORS.coral} />;
      case 'Memos':
        return <FileText size={16} color={HIBISCUS_COLORS.charcoal} />;
      case 'Bulletins':
      case 'Announcements':
        return <Megaphone size={16} color={HIBISCUS_COLORS.crimson} />;
      case 'Messages':
        return <Mail size={16} color={HIBISCUS_COLORS.coral} />;
      case 'Lessons':
        return <BookOpen size={16} color={HIBISCUS_COLORS.leafGreen} />;
      case 'Files':
        return <FolderOpen size={16} color={HIBISCUS_COLORS.charcoal} />;
      case 'Profile':
        return <User size={16} color={HIBISCUS_COLORS.leafGreen} />;
      case 'Blogs':
      default:
        return <Rss size={16} color={HIBISCUS_COLORS.coral} />;
    }
  };

  return (
    <main style={{ padding: '16px 24px 28px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {sectionIcon()}
          <span
            style={{
              fontSize: '0.88rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.leafGreen
            }}
          >
            {section}
          </span>
        </div>

        {typeof onBackHome === 'function' && (
          <button
            type="button"
            title="Back to Home"
            onClick={onBackHome}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              color: HIBISCUS_COLORS.textMuted,
              display: 'inline-flex',
              alignItems: 'center'
            }}
          >
            <CornerUpLeft size={18} />
          </button>
        )}
      </div>

      {typeof onSelectMoreSection === 'function' && (
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '14px'
          }}
        >
          {MORE_ITEMS.map((item) => {
            const active = item === section;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onSelectMoreSection(item)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? HIBISCUS_COLORS.coral : HIBISCUS_COLORS.borderWarm}`,
                  backgroundColor: active ? '#FFF5F0' : HIBISCUS_COLORS.cardBg,
                  color: active ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.textBody,
                  fontWeight: active ? '700' : '500',
                  fontSize: '0.77rem',
                  cursor: 'pointer'
                }}
              >
                {item}
              </button>
            );
          })}
        </div>
      )}

      {renderSectionBody()}
    </main>
  );
}

const thStyle = {
  padding: '10px 12px',
  fontWeight: '700',
  fontSize: '0.79rem',
  color: HIBISCUS_COLORS.charcoal
};

const tdStyle = {
  padding: '10px 12px',
  fontSize: '0.81rem',
  color: HIBISCUS_COLORS.textBody
};

const emptyTdStyle = {
  padding: '20px 14px',
  fontSize: '0.83rem',
  color: HIBISCUS_COLORS.textMuted
};

const footerBarStyle = {
  padding: '9px 14px',
  backgroundColor: HIBISCUS_COLORS.surfaceWarm,
  borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  fontSize: '0.75rem',
  fontWeight: '700',
  color: HIBISCUS_COLORS.textMuted
};

const pillStyle = {
  fontSize: '0.73rem',
  fontWeight: '600',
  padding: '3px 9px',
  borderRadius: '999px',
  backgroundColor: HIBISCUS_COLORS.cardBg,
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  color: HIBISCUS_COLORS.charcoal
};

const primaryBtnStyle = {
  backgroundColor: HIBISCUS_COLORS.coral,
  color: '#FFFFFF',
  border: 'none',
  borderRadius: '6px',
  padding: '7px 14px',
  fontSize: '0.8rem',
  fontWeight: '700',
  cursor: 'pointer'
};