import React from 'react';
import { CornerUpLeft } from 'lucide-react';
import { HIBISCUS_COLORS, cardStyle, getInitialsFromName } from '../shared/HibiscusTheme';

const DEFAULT_COVER_BANNER = 'linear-gradient(125deg, #23533A 0%, #D9532F 60%, #E5A920 100%)';

const isImageSource = (val) =>
  typeof val === 'string' &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/') ||
    val.startsWith('blob:'));

export default function StudentTeachersTab({
  classesList = [],
  teacherName = '',
  teacherEmail = '',
  teacherProfile = null,
  teacherAvatarUrl = '',
  teacherCoverUrl = '',
  isLoading = false,
  onBackHome
}) {
  const defaultName = String(
    teacherProfile?.sharedName || teacherProfile?.name || teacherName || ''
  ).trim();
  const defaultEmail = String(teacherProfile?.email || teacherEmail || '').trim();
  const defaultAvatar = String(
    teacherProfile?.avatarImage || teacherProfile?.avatarUrl || teacherAvatarUrl || ''
  ).trim();
  const defaultCover = String(
    teacherProfile?.coverImage ||
      teacherProfile?.coverUrl ||
      teacherCoverUrl ||
      teacherProfile?.coverColor ||
      DEFAULT_COVER_BANNER
  ).trim();
  const defaultInitials = String(teacherProfile?.initials || '').trim();
  const defaultAvatarBg = String(
    teacherProfile?.avatarBg || teacherProfile?.accentColor || HIBISCUS_COLORS.coral
  ).trim();

  const teacherMap = new Map();

  (classesList || []).forEach((cls) => {
    const name = String(cls?.teacherName || defaultName || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    const clsCover = String(
      cls?.teacherCoverImage || cls?.teacherCoverUrl || defaultCover || DEFAULT_COVER_BANNER
    ).trim();
    const clsAvatar = String(
      cls?.teacherAvatarImage || cls?.teacherAvatarUrl || defaultAvatar || ''
    ).trim();
    const clsAvatarBg = String(
      cls?.teacherAvatarBg || cls?.teacherAccentColor || defaultAvatarBg || HIBISCUS_COLORS.coral
    ).trim();

    if (!teacherMap.has(key)) {
      teacherMap.set(key, {
        name,
        email: String(cls?.teacherEmail || defaultEmail || '').trim(),
        initials: String(cls?.teacherInitials || defaultInitials || '').trim(),
        avatarUrl: clsAvatar,
        coverValue: clsCover,
        avatarBg: clsAvatarBg,
        classes: cls?.name ? [cls.name] : []
      });
    } else {
      const existing = teacherMap.get(key);
      if (!existing.email && (cls?.teacherEmail || defaultEmail)) {
        existing.email = String(cls?.teacherEmail || defaultEmail).trim();
      }
      if (!existing.initials && (cls?.teacherInitials || defaultInitials)) {
        existing.initials = String(cls?.teacherInitials || defaultInitials).trim();
      }
      if (!existing.avatarUrl && clsAvatar) {
        existing.avatarUrl = clsAvatar;
      }
      if (!existing.coverValue && clsCover) {
        existing.coverValue = clsCover;
      }
      if (!existing.avatarBg && clsAvatarBg) {
        existing.avatarBg = clsAvatarBg;
      }
      if (cls?.name && !existing.classes.includes(cls.name)) {
        existing.classes.push(cls.name);
      }
    }
  });

  if (teacherMap.size === 0 && defaultName) {
    teacherMap.set(defaultName.toLowerCase(), {
      name: defaultName,
      email: defaultEmail,
      initials: defaultInitials,
      avatarUrl: defaultAvatar,
      coverValue: defaultCover,
      avatarBg: defaultAvatarBg,
      classes: []
    });
  }

  const teachers = Array.from(teacherMap.values());

  return (
    <main style={{ padding: '16px 24px 28px' }}>
      {typeof onBackHome === 'function' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginBottom: '12px'
          }}
        >
          <button
            type="button"
            title="Back to Home"
            onClick={onBackHome}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              color: HIBISCUS_COLORS.textMuted
            }}
          >
            <CornerUpLeft size={18} />
          </button>
        </div>
      )}

      {isLoading ? (
        <section style={{ ...cardStyle(HIBISCUS_COLORS.coral), padding: '20px' }}>
          Loading teachers...
        </section>
      ) : teachers.length === 0 ? (
        <section
          style={{
            ...cardStyle(HIBISCUS_COLORS.coral),
            padding: '20px',
            fontSize: '0.84rem',
            color: HIBISCUS_COLORS.textMuted
          }}
        >
          No teacher assigned yet.
        </section>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 340px))',
            gap: '18px'
          }}
        >
          {teachers.map((t) => {
            const initials = t.initials || getInitialsFromName(t.name, 'T');
            const bannerStyle = isImageSource(t.coverValue)
              ? {
                  height: '58px',
                  backgroundImage: `url("${t.coverValue}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundColor: '#FFF5F0'
                }
              : {
                  height: '58px',
                  background: t.coverValue || DEFAULT_COVER_BANNER
                };

            return (
              <article
                key={t.name}
                style={{
                  backgroundColor: HIBISCUS_COLORS.cardBg,
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  borderTop: `3px solid ${HIBISCUS_COLORS.coral}`,
                  borderRadius: '8px',
                  overflow: 'hidden'
                }}
              >
                <div style={bannerStyle} />
                <div
                  style={{
                    padding: '14px 18px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px'
                  }}
                >
                  {isImageSource(t.avatarUrl) ? (
                    <img
                      src={t.avatarUrl}
                      alt={t.name}
                      style={{
                        width: '74px',
                        height: '74px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: `3px solid ${HIBISCUS_COLORS.cardBg}`,
                        backgroundColor: t.avatarBg,
                        marginTop: '-46px',
                        flexShrink: 0,
                        display: 'block'
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '74px',
                        height: '74px',
                        borderRadius: '50%',
                        backgroundColor: t.avatarBg,
                        border: `3px solid ${HIBISCUS_COLORS.cardBg}`,
                        color: '#FFFFFF',
                        fontWeight: '700',
                        fontSize: '1.35rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: '-46px',
                        flexShrink: 0
                      }}
                    >
                      {initials}
                    </div>
                  )}
                  <div style={{ textAlign: 'right', minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: '700',
                        fontSize: '0.94rem',
                        color: HIBISCUS_COLORS.charcoal
                      }}
                    >
                      {t.name}
                    </div>
                    {t.email && (
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: HIBISCUS_COLORS.textBody,
                          marginTop: '3px',
                          wordBreak: 'break-word'
                        }}
                      >
                        {t.email}
                      </div>
                    )}
                    {t.classes.length > 0 && (
                      <div
                        style={{
                          fontSize: '0.77rem',
                          color: HIBISCUS_COLORS.textMuted,
                          marginTop: '4px'
                        }}
                      >
                        {t.classes.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}