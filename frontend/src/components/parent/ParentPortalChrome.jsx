import React from 'react';
import { Calendar, Wifi, WifiOff, HelpCircle, ArrowLeft, LogOut } from 'lucide-react';
import { HIBISCUS_COLORS } from '../shared/HibiscusTheme';
import { HibiscusBrandMark } from '../../App';

const TOP_UTILITY_LINKS = ['Home', 'My Account', 'Customer Support'];
const PRIMARY_NAV_ITEMS = ['Home', 'Classes', 'Assignments', 'Teachers', 'More'];
const MORE_MENU_ITEMS = [
  'Student Profile',
  'Attendance',
  'Behavior',
  'Reports',
  'Calendar',
  'Video Meetings',
  'Memos',
  'Bulletin Board',
  'Lessons',
  'Blogs'
];

export default function ParentPortalChrome({
  activeNav,
  moreOpen,
  setMoreOpen,
  onNavClick,
  onLogout,
  formattedDate,
  contextTitle,
  showBackButton = false,
  onBackClick,
  isLiveData = false,
  statusTooltip = ''
}) {
  return (
    <>
      <header
        style={{
          backgroundColor: HIBISCUS_COLORS.cardBg || '#FFFFFF',
          color: HIBISCUS_COLORS.charcoal,
          height: '44px',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `2px solid ${HIBISCUS_COLORS.coral}`,
          fontSize: '0.82rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HibiscusBrandMark size={26} />
          <span
            style={{
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal,
              letterSpacing: '0.2px'
            }}
          >
            Hibiscus Parent Portal
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {TOP_UTILITY_LINKS.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavClick(label === 'Home' ? 'Home' : label)}
              style={{
                background: 'none',
                border: 'none',
                color: HIBISCUS_COLORS.textBody,
                fontWeight: '500',
                cursor: 'pointer',
                fontSize: '0.82rem',
                padding: 0
              }}
            >
              {label}
            </button>
          ))}
          {typeof onLogout === 'function' && (
            <button
              type="button"
              onClick={onLogout}
              style={{
                backgroundColor: HIBISCUS_COLORS.coral,
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: '4px 10px',
                fontSize: '0.78rem',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <LogOut size={13} />
              <span>Logout</span>
            </button>
          )}
        </div>
      </header>

      <nav
        aria-label="Parent Portal Navigation"
        style={{
          backgroundColor: HIBISCUS_COLORS.cardBg,
          borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
          padding: '0 24px',
          height: '42px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'relative',
          zIndex: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px', height: '100%' }}>
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              activeNav === item ||
              (item === 'More' && MORE_MENU_ITEMS.includes(activeNav));
            return (
              <button
                key={item}
                type="button"
                onClick={() => onNavClick(item)}
                style={{
                  height: '100%',
                  background: 'none',
                  border: 'none',
                  borderBottom: isActive
                    ? `3px solid ${HIBISCUS_COLORS.crimson}`
                    : '3px solid transparent',
                  color: isActive ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.textBody,
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  padding: '0 2px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>{item}</span>
                {item === 'More' && <span style={{ fontSize: '0.7rem' }}>▾</span>}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            fontSize: '0.82rem',
            color: HIBISCUS_COLORS.textBody,
            fontWeight: '500'
          }}
        >
          <Calendar size={15} color={HIBISCUS_COLORS.crimson} />
          <span>{formattedDate}</span>
        </div>

        {moreOpen && (
          <div
            style={{
              position: 'absolute',
              top: '42px',
              left: '240px',
              backgroundColor: HIBISCUS_COLORS.cardBg,
              border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
              borderRadius: '6px',
              boxShadow: '0 8px 20px rgba(31, 41, 51, 0.14)',
              minWidth: '175px',
              padding: '6px 0',
              zIndex: 50
            }}
          >
            {MORE_MENU_ITEMS.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => onNavClick(sub)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 14px',
                  background: activeNav === sub ? HIBISCUS_COLORS.surfacePeach : 'none',
                  border: 'none',
                  color: activeNav === sub ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.textBody,
                  fontWeight: activeNav === sub ? '600' : '400',
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </nav>

      <div
        style={{
          padding: '14px 24px 6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {showBackButton && (
            <button
              type="button"
              onClick={onBackClick}
              style={{
                backgroundColor: HIBISCUS_COLORS.cardBg,
                border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                borderRadius: '5px',
                padding: '5px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.8rem',
                color: HIBISCUS_COLORS.charcoal,
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          )}
          <h1
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            {contextTitle}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            title={statusTooltip}
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: isLiveData ? HIBISCUS_COLORS.leafGreen : '#64748B',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isLiveData ? <Wifi size={13} /> : <WifiOff size={13} />}
          </span>
          <span
            title="Parent Portal"
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '50%',
              backgroundColor: HIBISCUS_COLORS.charcoal,
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <HelpCircle size={13} />
          </span>
        </div>
      </div>
    </>
  );
}