import React, { useEffect, useState } from 'react';
import { CornerUpLeft } from 'lucide-react';
import { HIBISCUS_COLORS, cardStyle, getInitialsFromName } from '../shared/HibiscusTheme';

const API_BASE = 'http://localhost:8080/api';
const DEFAULT_COVER_BANNER = 'linear-gradient(125deg, #23533A 0%, #D9532F 60%, #E5A920 100%)';

const isImageSource = (val) =>
  typeof val === 'string' &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/') ||
    val.startsWith('blob:'));

const readLocalTeacherOverrides = () => {
  const overrides = {};
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (!key) continue;
    const low = key.toLowerCase();
    if (!low.includes('teacher') && !low.includes('profile') && !low.includes('cover')) {
      continue;
    }
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key) || 'null');
      if (!parsed || typeof parsed !== 'object') continue;
      const candidates = Array.isArray(parsed)
        ? parsed
        : parsed.teacher && typeof parsed.teacher === 'object'
        ? [parsed.teacher, parsed]
        : parsed.profile && typeof parsed.profile === 'object'
        ? [parsed.profile, parsed]
        : [parsed];

      candidates.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const handle = String(
          item.teacherUsername || item.username || item.handle || ''
        )
          .trim()
          .toLowerCase();
        const name = String(
          item.sharedName ||
            item.name ||
            item.fullName ||
            (item.firstName && item.lastName ? `${item.firstName} ${item.lastName}` : '') ||
            ''
        ).trim();
        const email = String(item.email || item.teacherEmail || '').trim();
        const avatarUrl = String(
          item.avatarImage || item.avatarUrl || item.photoUrl || ''
        ).trim();
        const coverValue = String(
          item.coverImage ||
            item.coverUrl ||
            item.coverGradient ||
            item.coverColor ||
            item.banner ||
            ''
        ).trim();
        const avatarBg = String(item.avatarBg || item.accentColor || '').trim();

        const record = { name, email, avatarUrl, coverValue, avatarBg };
        if (handle) overrides[handle] = { ...overrides[handle], ...record };
        if (name) overrides[name.toLowerCase()] = { ...overrides[name.toLowerCase()], ...record };
      });
    } catch {
      // ignore non-JSON storage entries
    }
  }
  return overrides;
};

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
  const [liveTeacherMap, setLiveTeacherMap] = useState({});
  const [localOverrides, setLocalOverrides] = useState(() => readLocalTeacherOverrides());

  useEffect(() => {
    const syncLocal = () => setLocalOverrides(readLocalTeacherOverrides());
    syncLocal();
    window.addEventListener('hibiscus:data-changed', syncLocal);
    window.addEventListener('storage', syncLocal);
    return () => {
      window.removeEventListener('hibiscus:data-changed', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const handles = new Set();
    (classesList || []).forEach((cls) => {
      const h = String(
        cls?.teacher?.handle ||
          cls?.teacherUsername ||
          cls?.ownerUsername ||
          ''
      )
        .trim()
        .toLowerCase();
      if (h && h !== 'default') handles.add(h);
    });
    const profHandle = String(
      teacherProfile?.handle || teacherProfile?.username || ''
    )
      .trim()
      .toLowerCase();
    if (profHandle && profHandle !== 'default') handles.add(profHandle);

    if (handles.size === 0) return undefined;

    Promise.all(
      Array.from(handles).map(async (handle) => {
        try {
          const res = await fetch(
            `${API_BASE}/teacher/dashboard?teacherUsername=${encodeURIComponent(handle)}`
          );
          if (!res.ok) return [handle, null];
          const data = await res.json();
          const t = data?.teacher || data?.profile || data;
          if (!t || typeof t !== 'object') return [handle, null];

          const fullName = String(
            (t.firstName && t.lastName ? `${t.firstName} ${t.lastName}` : '') ||
              t.sharedName ||
              t.name ||
              t.fullName ||
              ''
          ).trim();
          const email = String(t.email || t.teacherEmail || '').trim();
          const avatarUrl = String(
            t.avatarImage || t.avatarUrl || t.photoUrl || data?.avatarUrl || ''
          ).trim();
          const coverValue = String(
            t.coverImage ||
              t.coverUrl ||
              t.coverGradient ||
              t.coverColor ||
              data?.coverImage ||
              data?.coverGradient ||
              data?.coverColor ||
              ''
          ).trim();
          const avatarBg = String(t.avatarBg || t.accentColor || '').trim();

          return [
            handle,
            {
              name: fullName,
              email,
              avatarUrl,
              coverValue,
              avatarBg
            }
          ];
        } catch {
          return [handle, null];
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const next = {};
      entries.forEach(([h, info]) => {
        if (info) next[h] = info;
      });
      setLiveTeacherMap(next);
    });

    return () => {
      cancelled = true;
    };
  }, [classesList, teacherProfile]);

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
      teacherProfile?.coverGradient ||
      teacherProfile?.coverColor ||
      DEFAULT_COVER_BANNER
  ).trim();
  const defaultInitials = String(teacherProfile?.initials || '').trim();
  const defaultAvatarBg = String(
    teacherProfile?.avatarBg || teacherProfile?.accentColor || HIBISCUS_COLORS.coral
  ).trim();

  const teacherMap = new Map();

  (classesList || []).forEach((cls) => {
    const handle = String(
      cls?.teacher?.handle ||
        cls?.teacherUsername ||
        cls?.ownerUsername ||
        ''
    )
      .trim()
      .toLowerCase();
    const live = (handle && liveTeacherMap[handle]) || null;
    const rawName = String(cls?.teacherName || live?.name || defaultName || '').trim();
    if (!rawName) return;

    const local =
      (handle && localOverrides[handle]) ||
      localOverrides[rawName.toLowerCase()] ||
      null;

    const finalName = local?.name || live?.name || rawName;
    const key = (handle || finalName).toLowerCase();

    const clsCover = String(
      local?.coverValue ||
        live?.coverValue ||
        cls?.teacher?.coverImage ||
        cls?.teacher?.coverGradient ||
        cls?.teacher?.coverColor ||
        cls?.teacherCoverImage ||
        cls?.teacherCoverUrl ||
        defaultCover ||
        DEFAULT_COVER_BANNER
    ).trim();

    const clsAvatar = String(
      local?.avatarUrl ||
        live?.avatarUrl ||
        cls?.teacher?.avatarUrl ||
        cls?.teacher?.avatarImage ||
        cls?.teacherAvatarImage ||
        cls?.teacherAvatarUrl ||
        defaultAvatar ||
        ''
    ).trim();

    const clsAvatarBg = String(
      local?.avatarBg ||
        live?.avatarBg ||
        cls?.teacher?.avatarBg ||
        cls?.teacher?.accentColor ||
        cls?.teacherAvatarBg ||
        cls?.teacherAccentColor ||
        defaultAvatarBg ||
        HIBISCUS_COLORS.coral
    ).trim();

    if (!teacherMap.has(key)) {
      teacherMap.set(key, {
        name: finalName,
        email: String(
          local?.email || live?.email || cls?.teacherEmail || defaultEmail || ''
        ).trim(),
        initials: String(cls?.teacherInitials || defaultInitials || '').trim(),
        avatarUrl: clsAvatar,
        coverValue: clsCover,
        avatarBg: clsAvatarBg,
        classes: cls?.name ? [cls.name] : []
      });
    } else {
      const existing = teacherMap.get(key);
      if (finalName) existing.name = finalName;
      if (local?.email || live?.email || cls?.teacherEmail || defaultEmail) {
        existing.email = String(
          local?.email || live?.email || cls?.teacherEmail || defaultEmail
        ).trim();
      }
      if (clsAvatar) existing.avatarUrl = clsAvatar;
      if (clsCover) existing.coverValue = clsCover;
      if (clsAvatarBg) existing.avatarBg = clsAvatarBg;
      if (cls?.name && !existing.classes.includes(cls.name)) {
        existing.classes.push(cls.name);
      }
    }
  });

  if (teacherMap.size === 0 && defaultName) {
    const local = localOverrides[defaultName.toLowerCase()] || null;
    const finalName = local?.name || defaultName;
    teacherMap.set(finalName.toLowerCase(), {
      name: finalName,
      email: local?.email || defaultEmail,
      initials: defaultInitials,
      avatarUrl: local?.avatarUrl || defaultAvatar,
      coverValue: local?.coverValue || defaultCover,
      avatarBg: local?.avatarBg || defaultAvatarBg,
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