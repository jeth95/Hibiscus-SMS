import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  BookOpen,
  ClipboardList,
  Users,
  MoreHorizontal,
  ChevronDown,
  ChevronRight,
  LogOut,
  Wifi,
  WifiOff,
  HelpCircle
} from 'lucide-react';
import { HIBISCUS_COLORS } from '../shared/HibiscusTheme';
import { HibiscusBrandMark } from '../../App';

const SIDEBAR_MAIN_ITEMS = [
  { key: 'Home', label: 'Home', Icon: Home },
  { key: 'Classes', label: 'Classes', Icon: BookOpen },
  { key: 'Assignments', label: 'Assignments', Icon: ClipboardList },
  { key: 'Teachers', label: 'Teachers', Icon: Users }
];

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
  'Blogs',
  'My Account',
  'Customer Support'
];

export default function ParentPortalChrome({
  activeNav,
  moreOpen,
  setMoreOpen,
  onNavClick,
  onLogout,
  formattedDate,
  guardianName = 'Guardian',
  linkedStudents = [],
  selectedStudentId = null,
  onSelectStudent
}) {
  const sidebarRef = useRef(null);
  const [shortDate, setShortDate] = useState('');

  useEffect(() => {
    const now = new Date();
    setShortDate(
      new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric'
      }).format(now)
    );
  }, [formattedDate]);

  useEffect(() => {
    if (!moreOpen) return;

    const handleOutsideClick = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setMoreOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen, setMoreOpen]);

  const isMoreActive = MORE_MENU_ITEMS.includes(activeNav);

  return (
    <aside
      ref={sidebarRef}
      aria-label="Parent Portal Sidebar"
      style={{
        width: '220px',
        flexShrink: 0,
        backgroundColor: '#FFFFFF',
        borderRight: '1px solid #ECEEF2',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 30
      }}
    >
      <div style={{ padding: '16px 12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '2px 6px 12px'
          }}
        >
          <HibiscusBrandMark size={26} />
        </div>

        <div
          style={{
            backgroundColor: '#EAF6EC',
            color: '#1E6B34',
            fontSize: '0.78rem',
            fontWeight: '600',
            padding: '7px 12px',
            borderRadius: '8px',
            marginBottom: '14px'
          }}
        >
          Parent Portal
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {SIDEBAR_MAIN_ITEMS.map(({ key, label, Icon }) => {
            const active = activeNav === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavClick(key)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: active ? '#FCECE6' : 'transparent',
                  color: active ? '#D94E28' : '#334155',
                  fontWeight: active ? '600' : '500',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <Icon size={16} color={active ? '#D94E28' : '#64748B'} />
                <span>{label}</span>
              </button>
            );
          })}

          <div>
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => onNavClick('More')}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: isMoreActive ? '#FCECE6' : 'transparent',
                color: isMoreActive ? '#D94E28' : '#334155',
                fontWeight: isMoreActive ? '600' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <MoreHorizontal
                  size={16}
                  color={isMoreActive ? '#D94E28' : '#64748B'}
                />
                <span>More</span>
              </span>
              {moreOpen ? (
                <ChevronDown size={14} color="#64748B" />
              ) : (
                <ChevronRight size={14} color="#64748B" />
              )}
            </button>

            {moreOpen && (
              <div
                style={{
                  marginTop: '4px',
                  marginLeft: '14px',
                  paddingLeft: '10px',
                  borderLeft: '1px solid #ECEEF2',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px'
                }}
              >
                {MORE_MENU_ITEMS.map((sub) => {
                  const subActive = activeNav === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => onNavClick(sub)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '6px 8px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: subActive ? '#FCECE6' : 'transparent',
                        color: subActive ? '#D94E28' : '#475569',
                        fontWeight: subActive ? '600' : '400',
                        fontSize: '0.79rem',
                        cursor: 'pointer'
                      }}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {Array.isArray(linkedStudents) && linkedStudents.length > 0 && (
          <div style={{ marginTop: '18px', padding: '0 4px' }}>
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: '#94A3B8',
                marginBottom: '6px',
                padding: '0 6px'
              }}
            >
              Students
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {linkedStudents.map((st) => {
                const selected = String(st.id) === String(selectedStudentId);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStudent && onSelectStudent(st)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '6px 10px',
                      borderRadius: '7px',
                      border: 'none',
                      backgroundColor: selected ? '#F1F5F9' : 'transparent',
                      color: selected ? HIBISCUS_COLORS.charcoal : '#475569',
                      fontWeight: selected ? '600' : '400',
                      fontSize: '0.79rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {st.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          borderTop: '1px solid #ECEEF2',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          backgroundColor: '#FFFFFF'
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.8rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {guardianName}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '1px' }}>
            {shortDate}
          </div>
        </div>

        {typeof onLogout === 'function' && (
          <button
            type="button"
            onClick={onLogout}
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: '7px',
              padding: '5px 9px',
              fontSize: '0.75rem',
              fontWeight: '500',
              color: '#334155',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              flexShrink: 0
            }}
          >
            <LogOut size={12} />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
  );
}

export function ParentContentHeader({
  contextTitle,
  isLiveData = false,
  statusTooltip = '',
  onHelpClick
}) {
  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 20,
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #E5E7EB',
        padding: '14px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: '1.35rem',
            fontWeight: '700',
            color: HIBISCUS_COLORS.charcoal,
            letterSpacing: '-0.2px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {contextTitle}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <span
          title={statusTooltip}
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            backgroundColor: isLiveData ? '#1E3A2F' : '#64748B',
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
          title="Parent Portal Help"
          onClick={onHelpClick}
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#334155',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <HelpCircle size={13} />
        </button>
      </div>
    </header>
  );
}