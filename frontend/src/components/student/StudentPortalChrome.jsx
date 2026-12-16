import React from 'react';
import { ChevronDown, Calendar, Wifi, WifiOff, HelpCircle, ArrowLeft } from 'lucide-react';
import { HIBISCUS_COLORS, HibiscusFlowerMark } from '../shared/HibiscusTheme';

const TOP_NAV_ITEMS = ['Home', 'Classes', 'Assignments', 'Teachers'];
const MORE_NAV_ITEMS = [
  'Attendance',
  'Behavior',
  'Reports',
  'Calendar',
  'Video Meetings',
  'Memos',
  'Bulletins',
  'Lessons',
  'Blogs'
];

export default function StudentPortalChrome({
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
  const isMoreSectionActive = MORE_NAV_ITEMS.includes(activeNav);

  return (
    <>
      <header
        style={{
          backgroundColor: HIBISCUS_COLORS.charcoalDark,
          color: HIBISCUS_COLORS.surfaceWarm,
          padding: '0 24px',
          minHeight: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `2px solid ${HIBISCUS_COLORS.coral}`,
          fontSize: '0.95rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontWeight: '700' }}>
          <HibiscusFlowerMark size={38} />
          <span
            style={{
              color: HIBISCUS_COLORS.gold,
              letterSpacing: '0.4px',
              fontSize: '1.05rem'
            }}
          >
            Hibiscus
          </span>
          <span style={{ fontWeight: '600' }}>Student Portal</span>
        </div>

        <nav
          aria-label="Utility Navigation"
          style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem' }}
        >
          <button type="button" onClick={() => onNavClick('Home')} style={utilityBtnStyle}>
            Home
          </button>
          <span style={{ color: '#64748B' }}>|</span>
          <button type="button" onClick={() => onNavClick('My Account')} style={utilityBtnStyle}>
            My Account
          </button>
          <span style={{ color: '#64748B' }}>|</span>
          <button
            type="button"
            onClick={() => onNavClick('Customer Support')}
            style={utilityBtnStyle}
          >
            Customer Support
          </button>
          <span style={{ color: '#64748B' }}>|</span>
          <button
            type="button"
            onClick={() => {
              if (typeof onLogout === 'function') onLogout();
              else onNavClick('Logout');
            }}
            style={logoutBtnStyle}
          >
            Logout
          </button>
        </nav>
      </header>

      <div
        style={{
          backgroundColor: HIBISCUS_COLORS.navWarm,
          color: HIBISCUS_COLORS.charcoal,
          padding: '0 24px',
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `2px solid ${HIBISCUS_COLORS.gold}`,
          fontSize: '0.86rem',
          position: 'relative'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
          {TOP_NAV_ITEMS.map((item) => {
            const isSelected = activeNav === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onNavClick(item)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px 2px',
                  cursor: 'pointer',
                  fontSize: '0.86rem',
                  fontWeight: isSelected ? '700' : '500',
                  color: isSelected ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal,
                  borderBottom: isSelected
                    ? `2px solid ${HIBISCUS_COLORS.coral}`
                    : '2px solid transparent'
                }}
              >
                {item}
              </button>
            );
          })}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                padding: '6px 2px',
                cursor: 'pointer',
                fontSize: '0.86rem',
                fontWeight: isMoreSectionActive || moreOpen ? '700' : '500',
                color: isMoreSectionActive ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal,
                borderBottom: isMoreSectionActive
                  ? `2px solid ${HIBISCUS_COLORS.coral}`
                  : '2px solid transparent',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>More</span>
              <ChevronDown size={14} color={HIBISCUS_COLORS.coral} />
            </button>

            {moreOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '34px',
                  left: 0,
                  backgroundColor: HIBISCUS_COLORS.cardBg,
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  borderRadius: '6px',
                  boxShadow: '0 8px 20px rgba(31, 41, 51, 0.14)',
                  minWidth: '170px',
                  zIndex: 40,
                  padding: '4px 0'
                }}
              >
                {MORE_NAV_ITEMS.map((subItem) => {
                  const isSubSelected = activeNav === subItem;
                  return (
                    <button
                      key={subItem}
                      type="button"
                      onClick={() => onNavClick(subItem)}
                      style={{
                        display: 'block',
                        width: '100%',
                        textAlign: 'left',
                        background: isSubSelected ? '#FFF5F0' : 'none',
                        border: 'none',
                        padding: '8px 14px',
                        fontSize: '0.84rem',
                        fontWeight: isSubSelected ? '700' : '500',
                        color: isSubSelected ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal,
                        cursor: 'pointer'
                      }}
                    >
                      {subItem}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.84rem',
            color: HIBISCUS_COLORS.charcoal,
            fontWeight: '500'
          }}
        >
          <span>{formattedDate}</span>
          <Calendar size={16} strokeWidth={2} color={HIBISCUS_COLORS.crimson} />
        </div>
      </div>

      <div
        style={{
          backgroundColor: HIBISCUS_COLORS.cardBg,
          padding: '10px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {showBackButton && (
            <button
              type="button"
              title="Back to Classes"
              onClick={onBackClick}
              style={{
                background: HIBISCUS_COLORS.navWarm,
                border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                borderRadius: '4px',
                padding: '4px 8px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                color: HIBISCUS_COLORS.crimson
              }}
            >
              <ArrowLeft size={15} />
            </button>
          )}
          <span
            style={{
              fontSize: '0.98rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            {contextTitle || 'Student'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            title={statusTooltip}
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: isLiveData ? HIBISCUS_COLORS.leafGreen : HIBISCUS_COLORS.crimson,
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isLiveData ? <Wifi size={13} /> : <WifiOff size={13} />}
          </span>
          <button
            type="button"
            title="Portal Help"
            onClick={() => onNavClick('Customer Support')}
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: HIBISCUS_COLORS.charcoal,
              color: HIBISCUS_COLORS.gold,
              border: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0
            }}
          >
            <HelpCircle size={14} />
          </button>
        </div>
      </div>
    </>
  );
}

const utilityBtnStyle = {
  background: 'none',
  border: 'none',
  color: HIBISCUS_COLORS.surfaceWarm,
  cursor: 'pointer',
  padding: '2px 4px',
  fontSize: '0.82rem',
  fontWeight: '400'
};

const logoutBtnStyle = {
  backgroundColor: HIBISCUS_COLORS.coral,
  border: 'none',
  borderRadius: '4px',
  color: '#FFFFFF',
  cursor: 'pointer',
  padding: '4px 10px',
  fontSize: '0.8rem',
  fontWeight: '600'
};