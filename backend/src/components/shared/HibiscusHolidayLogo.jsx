import React from 'react';

export function isDecemberSeason(date = new Date()) {
  return date instanceof Date && !Number.isNaN(date.getTime()) && date.getMonth() === 11;
}

export default function HibiscusHolidayLogo({
  size = 36,
  forceChristmas = undefined,
  date = new Date()
}) {
  const showChristmas =
    typeof forceChristmas === 'boolean' ? forceChristmas : isDecemberSeason(date);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={showChristmas ? 'Hibiscus Christmas Logo' : 'Hibiscus Logo'}
    >
      <defs>
        <linearGradient
          id="hibiscusPetalGrad"
          x1="10"
          y1="8"
          x2="54"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={showChristmas ? '#FF4D4D' : '#F7B733'} />
          <stop offset="55%" stopColor={showChristmas ? '#D92626' : '#F26D3D'} />
          <stop offset="100%" stopColor={showChristmas ? '#9E1B1B' : '#E3532B'} />
        </linearGradient>

        <linearGradient id="santaHatGrad" x1="18" y1="4" x2="48" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
      </defs>

      {/* Hibiscus Blossom */}
      <path
        d="M32 8C37.4 8 41.2 14.2 39.5 21.5C46.2 18.8 53.2 22.4 53.2 29C53.2 34.6 46.8 38.2 40.4 37.2C43.8 43.8 40 50.8 33.4 50.8C29.8 50.8 27.4 47.6 26.2 44C22.2 48.5 15 48.3 12.2 42.8C9.6 37.6 13.2 31.4 18.6 29.3C13.2 26.7 11.5 19.6 16 14.9C20.5 10.4 27 12.8 29.8 17.5C29 11.8 30 8 32 8Z"
        fill="url(#hibiscusPetalGrad)"
        stroke={showChristmas ? '#14532D' : '#B81D24'}
        strokeWidth="1.6"
      />

      {/* Center Stamen */}
      <circle cx="32" cy="30" r="6.8" fill={showChristmas ? '#FBBF24' : '#B81D24'} />
      <path
        d="M32 30L42 18"
        stroke={showChristmas ? '#166534' : '#B81D24'}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="43.5" cy="16.5" r="2.5" fill="#FDE047" stroke="#166534" strokeWidth="1" />

      {/* Festive December Accents: Santa Cap + Holly Leaves */}
      {showChristmas && (
        <g>
          <path
            d="M21 15C22.5 7.5 31.5 4.5 39.5 8.5C44.5 11 47.5 15.5 49 20.5L22 18.5Z"
            fill="url(#santaHatGrad)"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="19.5" y="15" width="24" height="4.5" rx="2.2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <circle cx="50" cy="21" r="3.6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />

          {/* Holly & Berries near bottom left */}
          <path
            d="M8 42C11.5 39.5 15.5 40.5 17.5 43.5C14.5 45.5 10.5 45 8 42Z"
            fill="#15803D"
            stroke="#052E16"
            strokeWidth="1"
          />
          <circle cx="17.5" cy="45.5" r="2" fill="#EF4444" />
          <circle cx="20.5" cy="44" r="1.8" fill="#DC2626" />
        </g>
      )}

      {/* Open Book Base */}
      <path
        d="M16 45.5C21.5 42.8 27 43.2 32 46.2C37 43.2 42.5 42.8 48 45.5V56C42.5 53.6 37 54.1 32 57C27 54.1 21.5 53.6 16 56V45.5Z"
        fill="#FFFFFF"
        stroke={showChristmas ? '#15803D' : '#2E5A36'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line x1="32" y1="46.2" x2="32" y2="57" stroke={showChristmas ? '#15803D' : '#2E5A36'} strokeWidth="1.8" />
    </svg>
  );
}