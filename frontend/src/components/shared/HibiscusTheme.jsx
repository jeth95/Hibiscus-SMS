import React, { useId } from 'react';

export const HIBISCUS_COLORS = {
  charcoalDark: '#161E27',
  charcoal: '#1F2933',
  surfaceWarm: '#FAF8F6',
  navWarm: '#FFF5F0',
  cardBg: '#FFFFFF',
  borderWarm: '#E6DFD8',
  coral: '#F26D3D',
  gold: '#F7B733',
  crimson: '#B81D24',
  leafGreen: '#2E5A36',
  textMuted: '#52606D',
  textBody: '#323F4B'
};

const HOLIDAY_THEMES = {
  new_year: {
    id: 'new_year',
    label: 'New Year',
    petalStart: '#FEF08A',
    petalMid: '#F59E0B',
    petalEnd: '#6366F1',
    stroke: '#1E1B4B',
    center: '#FBBF24'
  },
  valentines: {
    id: 'valentines',
    label: "Valentine's Day",
    petalStart: '#FF85A1',
    petalMid: '#FB7185',
    petalEnd: '#E11D48',
    stroke: '#881337',
    center: '#FFE4E6'
  },
  st_patricks: {
    id: 'st_patricks',
    label: "St. Patrick's Day",
    petalStart: '#86EFAC',
    petalMid: '#22C55E',
    petalEnd: '#15803D',
    stroke: '#052E16',
    center: '#FACC15'
  },
  easter: {
    id: 'easter',
    label: 'Easter',
    petalStart: '#FDE68A',
    petalMid: '#F472B6',
    petalEnd: '#C084FC',
    stroke: '#581C87',
    center: '#FEF9C3'
  },
  flag_day: {
    id: 'flag_day',
    label: 'Flag Day',
    petalStart: '#EF4444',
    petalMid: '#F8FAFC',
    petalEnd: '#1D4ED8',
    stroke: '#1E3A8A',
    center: '#FACC15'
  },
  independence: {
    id: 'independence',
    label: 'Independence Day',
    petalStart: '#EF4444',
    petalMid: '#F8FAFC',
    petalEnd: '#2563EB',
    stroke: '#1E3A8A',
    center: '#FACC15'
  },
  halloween: {
    id: 'halloween',
    label: 'Halloween',
    petalStart: '#FB923C',
    petalMid: '#EA580C',
    petalEnd: '#581C87',
    stroke: '#1E1B4B',
    center: '#A855F7'
  },
  thanksgiving: {
    id: 'thanksgiving',
    label: 'Thanksgiving',
    petalStart: '#FBBF24',
    petalMid: '#D97706',
    petalEnd: '#92400E',
    stroke: '#451A03',
    center: '#B45309'
  },
  christmas: {
    id: 'christmas',
    label: 'Christmas',
    petalStart: '#FF4D4D',
    petalMid: '#D92626',
    petalEnd: '#9E1B1B',
    stroke: '#14532D',
    center: '#FBBF24'
  }
};

export const getEasterSundayDate = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
};

export const detectHolidayKey = (date = new Date()) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const month = date.getMonth();
  const day = date.getDate();

  const easter = getEasterSundayDate(date.getFullYear());
  if (month === easter.getMonth() && Math.abs(day - easter.getDate()) <= 1) {
    return 'easter';
  }

  if (month === 0 && day <= 3) return 'new_year';
  if (month === 1 && day >= 10 && day <= 15) return 'valentines';
  if (month === 2 && day >= 14 && day <= 18) return 'st_patricks';
  if (month === 5 && day === 14) return 'flag_day';
  if (month === 6 && day >= 1 && day <= 5) return 'independence';
  if (month === 9 && day >= 24 && day <= 31) return 'halloween';
  if (month === 10 && day >= 20 && day <= 29) return 'thanksgiving';
  if (month === 11) return 'christmas';

  return null;
};

export const getActiveHolidayTheme = (date = new Date(), override = undefined) => {
  if (override === 'none' || override === false) return null;
  if (override && HOLIDAY_THEMES[override]) return HOLIDAY_THEMES[override];
  const detectedKey = detectHolidayKey(date);
  return detectedKey ? HOLIDAY_THEMES[detectedKey] : null;
};

export const HibiscusFlowerMark = ({
  size = 32,
  date = new Date(),
  holidayOverride = undefined
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `hibiscusGrad_${uid}`;
  const holiday = getActiveHolidayTheme(date, holidayOverride);
  const isChristmas = holiday?.id === 'christmas';

  const petalStart = holiday ? holiday.petalStart : '#F7B733';
  const petalMid = holiday ? holiday.petalMid : '#F26D3D';
  const petalEnd = holiday ? holiday.petalEnd : '#E3532B';
  const strokeColor = holiday ? holiday.stroke : '#B81D24';
  const centerColor = holiday ? holiday.center : '#B81D24';

  return (
    <svg
      width={size}
      height={size}
      viewBox={isChristmas ? '-6 -6 76 76' : '0 0 64 64'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={holiday ? `Hibiscus (${holiday.label})` : 'Hibiscus'}
      style={{ flexShrink: 0, overflow: 'visible' }}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="10"
          y1="8"
          x2="54"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={petalStart} />
          <stop offset="55%" stopColor={petalMid} />
          <stop offset="100%" stopColor={petalEnd} />
        </linearGradient>
      </defs>

      {/* Christmas Mistletoe Wreath Framing the Flower */}
      {isChristmas && (
        <g>
          {/* Left mistletoe branch & leaves */}
          <path
            d="M32 61C15 59 3 46 3 30C3 20 8 11 16 6"
            stroke="#166534"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx="7"
            cy="44"
            rx="7"
            ry="3.6"
            transform="rotate(-38 7 44)"
            fill="#22C55E"
            stroke="#052E16"
            strokeWidth="1.2"
          />
          <ellipse
            cx="4.5"
            cy="29"
            rx="7"
            ry="3.6"
            transform="rotate(-8 4.5 29)"
            fill="#16A34A"
            stroke="#052E16"
            strokeWidth="1.2"
          />
          <ellipse
            cx="15"
            cy="55.5"
            rx="6.5"
            ry="3.4"
            transform="rotate(-18 15 55.5)"
            fill="#22C55E"
            stroke="#052E16"
            strokeWidth="1.2"
          />

          {/* Right mistletoe branch & leaves */}
          <path
            d="M32 61C49 59 61 46 61 30C61 20 56 11 48 6"
            stroke="#166534"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx="57"
            cy="44"
            rx="7"
            ry="3.6"
            transform="rotate(38 57 44)"
            fill="#22C55E"
            stroke="#052E16"
            strokeWidth="1.2"
          />
          <ellipse
            cx="59.5"
            cy="29"
            rx="7"
            ry="3.6"
            transform="rotate(8 59.5 29)"
            fill="#16A34A"
            stroke="#052E16"
            strokeWidth="1.2"
          />
          <ellipse
            cx="49"
            cy="55.5"
            rx="6.5"
            ry="3.4"
            transform="rotate(18 49 55.5)"
            fill="#22C55E"
            stroke="#052E16"
            strokeWidth="1.2"
          />

          {/* Mistletoe berries */}
          <circle cx="9.5" cy="49.5" r="2.6" fill="#F8FAFC" stroke="#14532D" strokeWidth="1" />
          <circle cx="54.5" cy="49.5" r="2.6" fill="#F8FAFC" stroke="#14532D" strokeWidth="1" />
          <circle cx="30" cy="61.5" r="2.5" fill="#EF4444" stroke="#7F1D1D" strokeWidth="0.9" />
          <circle cx="34.5" cy="61.5" r="2.5" fill="#F8FAFC" stroke="#14532D" strokeWidth="0.9" />
        </g>
      )}

      {/* Hibiscus Blossom */}
      <path
        d="M32 7C37.8 7 41.8 13.4 40 20.8C47 18.2 54.6 21.8 54.6 28.5C54.6 34.3 47.8 37.9 41 37C44.6 43.7 40.6 50.9 33.6 50.9C29.8 50.9 27.2 47.7 26 44.1C21.8 48.7 14.2 48.5 11.2 42.9C8.4 37.6 12.2 31.3 18 29.2C12.2 26.5 10.4 19.3 15.2 14.5C20 9.9 27 12.4 30 17.1C29.2 11.4 30.2 7 32 7Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="2"
      />

      {/* Center Stamen */}
      <circle cx="32" cy="29.5" r="7.2" fill={centerColor} />
      <path
        d="M32 29.5L42.5 16.5"
        stroke="#FAF8F6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="44" cy="15" r="2.6" fill="#F7B733" stroke={strokeColor} strokeWidth="1.2" />

      {/* Festive Bonnet / Holiday Cap on Crown */}
      {isChristmas && (
        <g>
          <path
            d="M20 12C22 4.5 32.5 1.5 41.5 6.2C46.5 8.8 49.5 13 51 17.5L21 15.5Z"
            fill="#DC2626"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <rect
            x="18.5"
            y="12"
            width="26.5"
            height="4.8"
            rx="2.4"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="0.9"
          />
          <circle
            cx="52"
            cy="18"
            r="4"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="0.9"
          />
        </g>
      )}

      {holiday?.id === 'valentines' && (
        <path
          d="M46 10C44.5 8.5 42 8.8 41 10.6C40 8.8 37.5 8.5 36 10C34.2 11.8 34.4 14.7 36.4 16.5L41 20.8L45.6 16.5C47.6 14.7 47.8 11.8 46 10Z"
          fill="#FFE4E6"
          stroke="#BE123C"
          strokeWidth="1.2"
        />
      )}

      {holiday?.id === 'halloween' && (
        <g fill="#FACC15">
          <circle cx="29.5" cy="28" r="1.3" />
          <circle cx="34.5" cy="28" r="1.3" />
          <path
            d="M28.5 31.5C30.5 33.5 33.5 33.5 35.5 31.5"
            stroke="#FACC15"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
    </svg>
  );
};

export const HibiscusBrandMark = ({
  size = 32,
  label = 'Hibiscus',
  date = new Date(),
  holidayOverride = undefined
}) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
    <HibiscusFlowerMark size={size} date={date} holidayOverride={holidayOverride} />
    {label && (
      <span
        style={{
          fontWeight: '800',
          fontSize: '1.02rem',
          color: HIBISCUS_COLORS.gold,
          letterSpacing: '0.4px'
        }}
      >
        {label}
      </span>
    )}
  </span>
);

export const normalizeEmail = (rawEmail = '') => {
  const trimmed = String(rawEmail || '').trim();
  if (!trimmed || trimmed.toLowerCase().endsWith('@hibiscus.edu')) return '';
  return trimmed;
};

export const scoreToLetterGrade = (pct) => {
  if (pct === null || pct === undefined || Number.isNaN(Number(pct))) return '';
  const n = Number(pct);
  if (n >= 97) return 'A+';
  if (n >= 93) return 'A';
  if (n >= 90) return 'A-';
  if (n >= 87) return 'B+';
  if (n >= 83) return 'B';
  if (n >= 80) return 'B-';
  if (n >= 77) return 'C+';
  if (n >= 73) return 'C';
  if (n >= 70) return 'C-';
  if (n >= 67) return 'D+';
  if (n >= 60) return 'D';
  return 'F';
};

export const formatTermScoreCell = (pctValue) => {
  if (
    pctValue === null ||
    pctValue === undefined ||
    pctValue === '' ||
    Number.isNaN(Number(pctValue))
  ) {
    return null;
  }
  const n = Number(pctValue);
  return {
    pctText: `${n.toFixed(2)}%`,
    letter: scoreToLetterGrade(n)
  };
};

export const normalizeList = (data, keyName = '') => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (keyName && data && Array.isArray(data[keyName])) return data[keyName];
  if (data && Array.isArray(data.courses)) return data.courses;
  if (data && Array.isArray(data.assignments)) return data.assignments;
  if (data && Array.isArray(data.students)) return data.students;
  if (data && Array.isArray(data.announcements)) return data.announcements;
  return [];
};

export const getStudentLabel = (st) => {
  if (!st) return '';
  if (st.lastName && st.firstName) return `${st.firstName} ${st.lastName}`;
  if (st.last_name && st.first_name) return `${st.first_name} ${st.last_name}`;
  return st.name || st.fullName || st.firstName || st.lastName || st.username || '';
};

export const extractStudentScorePercent = (assignment, studentId) => {
  if (!assignment || studentId == null) return null;
  const sid = String(studentId).trim();
  const scores =
    assignment.scores && typeof assignment.scores === 'object'
      ? assignment.scores
      : null;
  if (!scores) return null;

  const raw = scores[sid];
  if (raw === undefined || raw === null || raw === '') return null;

  const num = Number(raw);
  if (Number.isNaN(num)) return null;

  const maxPts = Number(assignment.maxScore) > 0 ? Number(assignment.maxScore) : 100;
  return (num / maxPts) * 100;
};

export const parseDueDateMs = (rawDue) => {
  if (!rawDue) return null;
  const str = String(rawDue).trim();
  if (!str) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoMatch) {
    const dt = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
      23,
      59,
      59,
      999
    );
    return Number.isNaN(dt.getTime()) ? null : dt.getTime();
  }
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
};

export const getInitialsFromName = (label = '', fallback = 'T') => {
  const cleaned = String(label)
    .replace(/^(Mr\.|Ms\.|Mrs\.|Dr\.|Prof\.)\s*/i, '')
    .trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};

export const cardStyle = (accentColor = HIBISCUS_COLORS.coral) => ({
  backgroundColor: HIBISCUS_COLORS.cardBg,
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  borderTop: `3px solid ${accentColor}`,
  borderRadius: '6px',
  boxShadow: '0 2px 6px rgba(31, 41, 51, 0.04)'
});