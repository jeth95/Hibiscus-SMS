import React from 'react';
import { BookOpen, ClipboardList, Bell, Clock } from 'lucide-react';
import { HIBISCUS_COLORS, cardStyle, getInitialsFromName } from '../shared/HibiscusTheme';

const DEFAULT_COVER_BANNER = 'linear-gradient(125deg, #23533A 0%, #D9532F 60%, #E5A920 100%)';

const isImageSource = (val) =>
  typeof val === 'string' &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/') ||
    val.startsWith('blob:'));

export default function StudentHomeTab({
  teacherName,
  teacherEmail,
  teacherProfile = null,
  teacherAvatarUrl = '',
  teacherCoverUrl = '',
  termLabel,
  termRange,
  classesList,
  financialHold,
  newsItems,
  upcomingEvents,
  isLoading,
  onSelectClass,
  onNavigate
}) {
  const displayTeacherName =
    teacherProfile?.sharedName || teacherProfile?.name || teacherName || 'Assigned Teacher';
  const displayTeacherEmail = teacherProfile?.email || teacherEmail || '';
  const avatarUrl =
    teacherProfile?.avatarImage || teacherProfile?.avatarUrl || teacherAvatarUrl || '';
  const coverValue =
    teacherProfile?.coverImage ||
    teacherProfile?.coverUrl ||
    teacherCoverUrl ||
    teacherProfile?.coverColor ||
    DEFAULT_COVER_BANNER;
  const avatarBg =
    teacherProfile?.avatarBg || teacherProfile?.accentColor || HIBISCUS_COLORS.coral;
  const initials =
    teacherProfile?.initials || getInitialsFromName(displayTeacherName, 'T');
  const isHeld = Boolean(financialHold?.hasHold);

  const bannerStyle = isImageSource(coverValue)
    ? {
        height: '68px',
        backgroundImage: `url("${coverValue}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundColor: '#FFF5F0'
      }
    : {
        height: '68px',
        background: coverValue
      };

  return (
    <main
      style={{
        padding: '16px 24px 28px',
        display: 'grid',
        gridTemplateColumns: '260px minmax(340px, 1fr) minmax(290px, 0.95fr)',
        gap: '16px',
        alignItems: 'start'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section style={{ ...cardStyle(HIBISCUS_COLORS.gold), overflow: 'hidden' }}>
          <div style={bannerStyle} />
          <div style={{ padding: '0 16px 18px' }}>
            {isImageSource(avatarUrl) ? (
              <img
                src={avatarUrl}
                alt={displayTeacherName}
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  marginTop: '-27px',
                  marginBottom: '10px',
                  border: '3px solid #FFFFFF',
                  backgroundColor: avatarBg,
                  display: 'block'
                }}
              />
            ) : (
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '50%',
                  backgroundColor: avatarBg,
                  color: '#FFFFFF',
                  fontWeight: '700',
                  fontSize: '1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '-27px',
                  marginBottom: '10px',
                  border: '3px solid #FFFFFF'
                }}
              >
                {initials}
              </div>
            )}
            <div style={{ fontSize: '0.96rem', fontWeight: '700', color: HIBISCUS_COLORS.charcoal }}>
              {displayTeacherName}
            </div>
            {displayTeacherEmail && (
              <div
                style={{
                  fontSize: '0.78rem',
                  color: HIBISCUS_COLORS.textMuted,
                  marginTop: '3px',
                  wordBreak: 'break-word'
                }}
              >
                {displayTeacherEmail}
              </div>
            )}
          </div>
        </section>

        <section style={{ ...cardStyle(HIBISCUS_COLORS.leafGreen), padding: '16px' }}>
          <h2
            style={{
              margin: '0 0 8px 0',
              fontSize: '0.94rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            {termLabel}
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '0.8rem',
              color: HIBISCUS_COLORS.textMuted,
              whiteSpace: 'pre-line',
              lineHeight: 1.45
            }}
          >
            {termRange}
          </p>
        </section>

        <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '16px' }}>
          <h2
            style={{
              margin: '0 0 12px 0',
              fontSize: '0.94rem',
              fontWeight: '700',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            Classes
          </h2>

          {isLoading ? (
            <p style={{ margin: 0, fontSize: '0.8rem', color: HIBISCUS_COLORS.textMuted }}>
              Loading classes...
            </p>
          ) : classesList.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.8rem', color: HIBISCUS_COLORS.textMuted }}>
              No enrolled classes found for this student.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {classesList.map((cls) => (
                <div
                  key={cls.id}
                  onClick={() => onSelectClass(cls)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.84rem',
                    color: HIBISCUS_COLORS.charcoal,
                    cursor: 'pointer',
                    padding: '4px 6px',
                    borderRadius: '4px'
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      color: HIBISCUS_COLORS.crimson,
                      fontWeight: '500'
                    }}
                  >
                    <BookOpen size={14} style={{ color: HIBISCUS_COLORS.coral }} />
                    <span>{cls.name}</span>
                  </span>
                  <span
                    style={{
                      fontWeight: '700',
                      color: isHeld ? HIBISCUS_COLORS.crimson : HIBISCUS_COLORS.charcoal
                    }}
                  >
                    {isHeld ? 'Hold' : cls.shortGrade}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section
        style={{
          ...cardStyle(HIBISCUS_COLORS.coral),
          padding: '18px 20px',
          minHeight: '460px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
            paddingBottom: '10px',
            borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
          }}
        >
          <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '700', color: HIBISCUS_COLORS.charcoal }}>
            News Feed
          </h2>
          <Bell size={16} style={{ color: HIBISCUS_COLORS.coral }} />
        </div>

        {isLoading ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
            Loading announcements...
          </p>
        ) : newsItems.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
            No announcements posted yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {newsItems.map((item) => (
              <article
                key={item.id}
                style={{
                  padding: '12px 14px',
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  borderLeft: `3px solid ${HIBISCUS_COLORS.coral}`,
                  borderRadius: '6px',
                  backgroundColor: HIBISCUS_COLORS.surfaceWarm
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '0.88rem', color: HIBISCUS_COLORS.charcoal }}>
                  {item.title}
                </div>
                {item.date && (
                  <div style={{ fontSize: '0.75rem', color: HIBISCUS_COLORS.textMuted, marginTop: '2px' }}>
                    {item.date}
                  </div>
                )}
                {item.body && (
                  <p
                    style={{
                      margin: '6px 0 0 0',
                      fontSize: '0.82rem',
                      color: HIBISCUS_COLORS.textBody,
                      lineHeight: 1.45
                    }}
                  >
                    {item.body}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section
        style={{
          ...cardStyle(HIBISCUS_COLORS.leafGreen),
          padding: '18px 20px',
          minHeight: '460px'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
            paddingBottom: '10px',
            borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
          }}
        >
          <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '700', color: HIBISCUS_COLORS.charcoal }}>
            Upcoming Events
          </h2>
          <Clock size={16} style={{ color: HIBISCUS_COLORS.leafGreen }} />
        </div>

        {isLoading ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
            Loading upcoming assignments...
          </p>
        ) : upcomingEvents.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: HIBISCUS_COLORS.textMuted }}>
            No upcoming assignments due soon.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => onNavigate('Assignments')}
                style={{
                  padding: '10px 12px',
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  borderLeft: `3px solid ${HIBISCUS_COLORS.gold}`,
                  borderRadius: '6px',
                  cursor: 'pointer',
                  backgroundColor: HIBISCUS_COLORS.surfaceWarm
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    color: HIBISCUS_COLORS.charcoal
                  }}
                >
                  <ClipboardList size={14} style={{ color: HIBISCUS_COLORS.crimson }} />
                  <span>{ev.title}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: HIBISCUS_COLORS.textMuted, marginTop: '3px' }}>
                  {ev.meta}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}