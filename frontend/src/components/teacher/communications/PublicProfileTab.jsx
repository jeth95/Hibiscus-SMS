import React, { useState, useEffect, useRef } from 'react';
import { Undo2, Wifi, HelpCircle, Upload, X, Check } from 'lucide-react';
import { HIBISCUS_COLORS, getInitialsFromName } from '../../shared/HibiscusTheme';

const API_BASE = 'http://localhost:8080/api';

const COMMS_SIDEBAR_ITEMS = [
  { id: 'Portal Accounts', label: 'Portal Accounts' },
  { id: 'Your Public Profile', label: 'Public Profile' },
  { id: 'Email', label: 'Email' },
  { id: 'Calendar', label: 'Calendar' },
  { id: 'Video Meetings', label: 'Video Meetings' },
  { id: 'News Feed', label: 'News Feed' },
  { id: 'Memos', label: 'Memos' },
  { id: 'Bulletin Board', label: 'Bulletin Board' },
  { id: 'Lessons Log', label: 'Lessons Log' },
  { id: 'Blog', label: 'Blog' }
];

const COVER_PRESETS = [
  {
    id: 'lilac-mist',
    label: 'Soft Lilac',
    value: 'linear-gradient(90deg, #C4A5F7 0%, #B894F5 55%, #C8AEF8 100%)'
  },
  {
    id: 'hibiscus-sunset',
    label: 'Hibiscus Warmth',
    value: 'linear-gradient(120deg, #F26D3D 0%, #F7B733 55%, #B81D24 100%)'
  },
  {
    id: 'coastal-leaf',
    label: 'Coastal Canopy',
    value: 'linear-gradient(120deg, #2E5A36 0%, #4A8B57 60%, #F7B733 100%)'
  },
  {
    id: 'charcoal-gold',
    label: 'Charcoal & Gold',
    value: 'linear-gradient(120deg, #1F2933 0%, #3E4C59 65%, #F7B733 100%)'
  }
];

const AVATAR_PRESETS = [
  { id: 'violet', label: 'Violet', bg: '#7E22CE' },
  { id: 'crimson', label: 'Crimson', bg: '#B81D24' },
  { id: 'coral', label: 'Coral', bg: '#F26D3D' },
  { id: 'leaf', label: 'Leaf Green', bg: '#2E5A36' },
  { id: 'cobalt', label: 'Cobalt', bg: '#1D4ED8' },
  { id: 'amber', label: 'Amber', bg: '#B45309' }
];

const SPECTRUM_SWATCHES = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
  '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
  '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
  '#EC4899', '#F43F5E', '#475569', '#1F2933', '#000000'
];

const buildInitialProfile = (teacher = {}, username = 'mrwoo') => {
  const defaultName =
    teacher.name ||
    (username === 'msaul' ? 'Mr. Saul' : username === 'mrwoo' ? 'Mr. Woo' : 'Mr. Jethro Gue');
  const defaultEmail =
    teacher.email ||
    (username === 'msaul' ? 'saul@school.com' : 'guejethro9@gmail.com');

  return {
    sharedName: defaultName,
    email: defaultEmail,
    phone: '',
    location: '',
    credentials: '',
    title: '',
    tagline: '',
    personalUrl: '',
    bio: '',
    schoolName: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    phone1: '',
    phone2: '',
    contactEmail: '',
    websiteUrl: '',
    schoolSystem: '',
    principalName: '',
    principalEmail: '',
    principalPhone: '',
    asstPrincipalName: '',
    asstPrincipalEmail: '',
    asstPrincipalPhone: '',
    avatarBg: teacher.avatarBg || '#7E22CE',
    avatarImage: teacher.avatarImage || '',
    coverImage: teacher.coverImage || COVER_PRESETS[0].value
  };
};

const writeStorageSafely = (key, valueObj) => {
  try {
    localStorage.setItem(key, JSON.stringify(valueObj));
    return true;
  } catch {
    try {
      const lightweight = {
        ...valueObj,
        avatarImage:
          typeof valueObj.avatarImage === 'string' && valueObj.avatarImage.length > 250000
            ? ''
            : valueObj.avatarImage,
        coverImage:
          typeof valueObj.coverImage === 'string' && valueObj.coverImage.length > 250000
            ? COVER_PRESETS[0].value
            : valueObj.coverImage
      };
      localStorage.setItem(key, JSON.stringify(lightweight));
    } catch {
      // ignore quota error
    }
    return false;
  }
};

export default function PublicProfileTab({
  teacher = {},
  teacherUsername = 'mrwoo',
  tenantId = '',
  onProfileSaved,
  onNavigateTab
}) {
  const cleanUser = String(teacherUsername || 'mrwoo').trim().toLowerCase();
  const cleanTenant = String(tenantId || cleanUser).trim().toLowerCase();
  const storageKey = `hibiscus_public_profile_${cleanTenant}_${cleanUser}`;

  const [form, setForm] = useState(() => buildInitialProfile(teacher, cleanUser));
  const [savedSnapshot, setSavedSnapshot] = useState(() => buildInitialProfile(teacher, cleanUser));
  const [focusedField, setFocusedField] = useState(null);
  const [saveNotice, setSaveNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [modalType, setModalType] = useState(null);
  const [draftAvatarBg, setDraftAvatarBg] = useState('#7E22CE');
  const [draftAvatarImage, setDraftAvatarImage] = useState('');
  const [draftCoverValue, setDraftCoverValue] = useState(COVER_PRESETS[0].value);
  const [draftCoverSolidColor, setDraftCoverSolidColor] = useState('#2E5A36');

  const avatarFileRef = useRef(null);
  const coverFileRef = useRef(null);

  useEffect(() => {
    const base = buildInitialProfile(teacher, cleanUser);
    let merged = base;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        merged = { ...base, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage read error
    }
    setForm(merged);
    setSavedSnapshot(merged);
  }, [storageKey, cleanUser, teacher?.name, teacher?.email]);

  useEffect(() => {
    const params = new URLSearchParams({
      tenantId: cleanTenant,
      teacherUsername: cleanUser
    });
    fetch(`${API_BASE}/teacher/profile?${params.toString()}`, {
      headers: { 'X-Tenant-Id': cleanTenant }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data !== 'object') return;
        const profileObj = data.profile && typeof data.profile === 'object' ? data.profile : data;
        setForm((prev) => {
          const next = { ...prev, ...profileObj };
          setSavedSnapshot(next);
          writeStorageSafely(storageKey, next);
          return next;
        });
      })
      .catch(() => {});
  }, [cleanTenant, cleanUser, storageKey]);

  const updateField = (field, value) => {
    setSaveNotice('');
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const openAvatarModal = (e) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    setDraftAvatarBg(form.avatarBg || '#7E22CE');
    setDraftAvatarImage(form.avatarImage || '');
    setModalType('avatar');
  };

  const openCoverModal = (e) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    const currentCover = form.coverImage || COVER_PRESETS[0].value;
    setDraftCoverValue(currentCover);
    if (/^#[0-9a-f]{6}$/i.test(currentCover)) {
      setDraftCoverSolidColor(currentCover);
    }
    setModalType('cover');
  };

  const closeModal = () => setModalType(null);

  const handleImageFile = (e, onLoaded) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const persistProfile = async (nextForm, statusMessage) => {
    setIsSaving(true);
    setSaveNotice('');

    const initials = getInitialsFromName(nextForm.sharedName, teacher.initials || 'JE');
    const payload = {
      ...nextForm,
      name: nextForm.sharedName,
      initials,
      username: cleanUser,
      teacherUsername: cleanUser,
      tenantId: cleanTenant
    };

    writeStorageSafely(storageKey, payload);

    try {
      const savedUserRaw = localStorage.getItem('hibiscus_user');
      if (savedUserRaw) {
        const parsedUser = JSON.parse(savedUserRaw);
        if ((parsedUser.username || '').trim().toLowerCase() === cleanUser) {
          writeStorageSafely('hibiscus_user', {
            ...parsedUser,
            name: nextForm.sharedName,
            email: nextForm.email,
            initials,
            avatarBg: nextForm.avatarBg,
            avatarImage: nextForm.avatarImage
          });
        }
      }
    } catch {
      // ignore
    }

    try {
      await fetch(`${API_BASE}/teacher/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': cleanTenant
        },
        body: JSON.stringify(payload)
      }).catch(() => null);
    } finally {
      setForm(payload);
      setSavedSnapshot(payload);
      setIsSaving(false);
      setSaveNotice(statusMessage || 'Saved! Your Home card and profile are updated.');
      window.dispatchEvent(new CustomEvent('hibiscus:data-changed', { detail: payload }));
      if (typeof onProfileSaved === 'function') {
        onProfileSaved(payload);
      }
    }
  };

  const applyAvatarModal = async () => {
    const nextForm = {
      ...form,
      avatarBg: draftAvatarBg,
      avatarImage: draftAvatarImage
    };
    closeModal();
    await persistProfile(nextForm, 'Profile photo saved & synced to Home.');
  };

  const applyCoverModal = async () => {
    const nextForm = {
      ...form,
      coverImage: draftCoverValue
    };
    closeModal();
    await persistProfile(nextForm, 'Cover photo saved.');
  };

  const handleUndoChanges = () => {
    setForm(savedSnapshot);
    setSaveNotice('Reverted unsaved changes.');
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    await persistProfile(form, 'Saved! Your Home card and profile are updated.');
  };

  const initials = getInitialsFromName(form.sharedName, teacher.initials || 'JE');
  const isCustomCoverUrl =
    typeof form.coverImage === 'string' &&
    (form.coverImage.startsWith('data:') || form.coverImage.startsWith('http'));

  const isDraftCoverUrl =
    typeof draftCoverValue === 'string' &&
    (draftCoverValue.startsWith('data:') || draftCoverValue.startsWith('http'));

  const profileRows = [
    { key: 'sharedName', label: 'Shared Name', type: 'text' },
    { key: 'email', label: 'Email Address', type: 'email' },
    { key: 'phone', label: 'Phone Number', type: 'text' },
    { key: 'location', label: 'Location', type: 'text' },
    { key: 'credentials', label: 'Credentials', type: 'text' },
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'tagline', label: 'Tagline / Quote', type: 'text' },
    { key: 'personalUrl', label: 'Personal URL', type: 'text' },
    { key: 'bio', label: 'Bio', type: 'textarea' }
  ];

  const schoolRows = [
    { key: 'schoolName', label: 'School Name', type: 'text' },
    { key: 'address1', label: 'Address 1', type: 'text' },
    { key: 'address2', label: 'Address 2', type: 'text' },
    { key: 'city', label: 'City', type: 'text' },
    { key: 'state', label: 'State', type: 'text' },
    { key: 'zipCode', label: 'Zip Code', type: 'text' },
    { key: 'country', label: 'Country', type: 'text' },
    { key: 'phone1', label: 'Phone 1', type: 'text' },
    { key: 'phone2', label: 'Phone 2', type: 'text' },
    { key: 'contactEmail', label: 'Contact Email', type: 'email' },
    { key: 'websiteUrl', label: 'Website URL', type: 'text' },
    { key: 'schoolSystem', label: 'School System', type: 'text' },
    { key: 'principalName', label: 'Principal Name', type: 'text' },
    { key: 'principalEmail', label: 'Principal Email', type: 'email' },
    { key: 'principalPhone', label: 'Principal Phone', type: 'text' },
    { key: 'asstPrincipalName', label: 'Asst. Principal Name', type: 'text' },
    { key: 'asstPrincipalEmail', label: 'Asst. Principal Email', type: 'email' },
    { key: 'asstPrincipalPhone', label: 'Asst. Principal Phone', type: 'text' }
  ];

  return (
    <div style={{ backgroundColor: HIBISCUS_COLORS.cardBg, minHeight: 'calc(100vh - 82px)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 24px',
          backgroundColor: HIBISCUS_COLORS.cardBg,
          borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '1.15rem',
              fontWeight: '600',
              color: HIBISCUS_COLORS.charcoal
            }}
          >
            Communications
          </h2>
          {saveNotice && (
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                color: HIBISCUS_COLORS.leafGreen,
                backgroundColor: '#ECFDF5',
                border: '1px solid #A7F3D0',
                padding: '3px 10px',
                borderRadius: '4px'
              }}
            >
              {saveNotice}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button type="button" onClick={openAvatarModal} style={actionBtnStyle}>
            Change Profile Photo
          </button>
          <button type="button" onClick={openCoverModal} style={actionBtnStyle}>
            Change Cover Photo
          </button>
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={isSaving}
            style={saveBtnStyle}
          >
            {isSaving ? 'Saving...' : 'Save Profile'}
          </button>
          <button
            type="button"
            title="Revert unsaved changes"
            onClick={handleUndoChanges}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#64748B',
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px'
            }}
          >
            <Undo2 size={20} strokeWidth={2.2} />
          </button>
          <span
            title="Live sync active"
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: HIBISCUS_COLORS.leafGreen,
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Wifi size={13} />
          </span>
          <span
            title="Click initials to change profile photo; click banner space to change cover photo"
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#1D4ED8',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <HelpCircle size={14} />
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 130px)' }}>
        <aside
          aria-label="Communications Navigation"
          style={{
            width: '190px',
            backgroundColor: '#374151',
            color: '#E5E7EB',
            flexShrink: 0,
            paddingTop: '4px'
          }}
        >
          {COMMS_SIDEBAR_ITEMS.map((item) => {
            const isCurrent = item.id === 'Your Public Profile';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (typeof onNavigateTab === 'function') {
                    onNavigateTab(item.id);
                  }
                }}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px 18px',
                  border: 'none',
                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                  backgroundColor: isCurrent ? '#4B5563' : 'transparent',
                  color: '#FFFFFF',
                  fontWeight: isCurrent ? '600' : '400',
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                {item.label}
              </button>
            );
          })}
        </aside>

        <div style={{ flex: 1, minWidth: 0, backgroundColor: HIBISCUS_COLORS.cardBg }}>
          <div
            role="button"
            tabIndex={0}
            title="Click banner to change cover photo"
            onClick={openCoverModal}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') openCoverModal(e);
            }}
            style={{
              position: 'relative',
              height: '215px',
              width: '100%',
              cursor: 'pointer',
              background: isCustomCoverUrl
                ? `url("${form.coverImage}") center/cover no-repeat`
                : form.coverImage || COVER_PRESETS[0].value,
              display: 'flex',
              alignItems: 'center',
              padding: '0 44px',
              userSelect: 'none',
              boxSizing: 'border-box'
            }}
          >
            <div
              role="button"
              tabIndex={0}
              title="Click initials to change profile photo"
              onClick={openAvatarModal}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openAvatarModal(e);
              }}
              style={{
                width: '124px',
                height: '124px',
                borderRadius: '50%',
                backgroundColor: form.avatarBg || '#7E22CE',
                color: '#FFFFFF',
                fontSize: '2.5rem',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
                border: '3px solid rgba(255, 255, 255, 0.45)',
                flexShrink: 0
              }}
            >
              {form.avatarImage ? (
                <img
                  src={form.avatarImage}
                  alt={form.sharedName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                initials
              )}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} style={{ padding: '24px 36px 48px', maxWidth: '1080px' }}>
            <h3
              style={{
                margin: '0 0 8px 0',
                fontSize: '1.05rem',
                fontWeight: '700',
                color: HIBISCUS_COLORS.leafGreen
              }}
            >
              Your Public Profile
            </h3>
            <p
              style={{
                margin: '0 0 18px 0',
                fontSize: '0.82rem',
                lineHeight: 1.55,
                color: HIBISCUS_COLORS.charcoal
              }}
            >
              Your public profile is shared with students and parents via their web portals. Your
              shared name should be the name that students and parents know you by. Your shared
              email address should be the email address that you use to send emails and also that
              students and parents should use to contact you. Your shared phone number should be the
              phone number that you would like students and parents to use to contact you. And your
              biography should be any pertinent professional and/or personal information you would
              like to share with your students and their parents. Your public profile can also be
              included on generated reports that are sent to students and parents.
            </p>

            <div
              style={{
                borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                marginBottom: '34px'
              }}
            >
              {profileRows.map((row) => (
                <ProfileFieldRow
                  key={row.key}
                  row={row}
                  value={form[row.key] ?? ''}
                  isFocused={focusedField === row.key}
                  onFocus={() => setFocusedField(row.key)}
                  onBlur={() => setFocusedField(null)}
                  onChange={(val) => updateField(row.key, val)}
                />
              ))}
            </div>

            <h3
              style={{
                margin: '0 0 6px 0',
                fontSize: '1.05rem',
                fontWeight: '700',
                color: HIBISCUS_COLORS.leafGreen
              }}
            >
              School Information
            </h3>
            <p
              style={{
                margin: '0 0 18px 0',
                fontSize: '0.82rem',
                lineHeight: 1.5,
                color: HIBISCUS_COLORS.charcoal
              }}
            >
              Provide students and parents with pertinent information about your school. This
              information will be shared on portals and can also be included on generated reports.
            </p>

            <div style={{ borderTop: `1px solid ${HIBISCUS_COLORS.borderWarm}` }}>
              {schoolRows.map((row) => (
                <ProfileFieldRow
                  key={row.key}
                  row={row}
                  value={form[row.key] ?? ''}
                  isFocused={focusedField === row.key}
                  onFocus={() => setFocusedField(row.key)}
                  onBlur={() => setFocusedField(null)}
                  onChange={(val) => updateField(row.key, val)}
                />
              ))}
            </div>
          </form>
        </div>
      </div>

      {modalType === 'avatar' && (
        <div style={modalBackdropStyle} onClick={closeModal}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700' }}>
                Change Profile Photo
              </h3>
              <button type="button" onClick={closeModal} style={iconCloseBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
              <div
                style={{
                  width: '76px',
                  height: '76px',
                  borderRadius: '50%',
                  backgroundColor: draftAvatarBg,
                  color: '#FFFFFF',
                  fontSize: '1.6rem',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0
                }}
              >
                {draftAvatarImage ? (
                  <img
                    src={draftAvatarImage}
                    alt="Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  initials
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  ref={avatarFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleImageFile(e, (img) => setDraftAvatarImage(img))}
                />
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  style={secondaryModalBtnStyle}
                >
                  <Upload size={14} /> Upload Photo
                </button>
                {draftAvatarImage && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatarImage('')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: '0.78rem',
                      color: HIBISCUS_COLORS.crimson,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    Use initials instead
                  </button>
                )}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  color: HIBISCUS_COLORS.textMuted,
                  marginBottom: '8px'
                }}
              >
                Spectrum Color Picker
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <input
                  type="color"
                  aria-label="Profile badge spectrum color"
                  value={/^#[0-9a-f]{6}$/i.test(draftAvatarBg) ? draftAvatarBg : '#7E22CE'}
                  onChange={(e) => {
                    setDraftAvatarImage('');
                    setDraftAvatarBg(e.target.value);
                  }}
                  style={{ width: '44px', height: '30px', border: 'none', padding: 0, cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.8rem', color: HIBISCUS_COLORS.charcoal }}>{draftAvatarBg}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '6px', marginBottom: '10px' }}>
                {SPECTRUM_SWATCHES.map((hex) => {
                  const selected =
                    draftAvatarBg.toLowerCase() === hex.toLowerCase() && !draftAvatarImage;
                  return (
                    <button
                      key={hex}
                      type="button"
                      title={hex}
                      onClick={() => {
                        setDraftAvatarImage('');
                        setDraftAvatarBg(hex);
                      }}
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '4px',
                        backgroundColor: hex,
                        border: selected
                          ? `2px solid ${HIBISCUS_COLORS.charcoal}`
                          : '1px solid rgba(0,0,0,0.15)',
                        cursor: 'pointer',
                        padding: 0
                      }}
                    />
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {AVATAR_PRESETS.map((preset) => {
                  const selected = draftAvatarBg === preset.bg && !draftAvatarImage;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.label}
                      onClick={() => {
                        setDraftAvatarImage('');
                        setDraftAvatarBg(preset.bg);
                      }}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '50%',
                        backgroundColor: preset.bg,
                        border: selected
                          ? `3px solid ${HIBISCUS_COLORS.charcoal}`
                          : '2px solid transparent',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF'
                      }}
                    >
                      {selected && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={closeModal} style={secondaryModalBtnStyle}>
                Cancel
              </button>
              <button type="button" onClick={applyAvatarModal} style={saveBtnStyle}>
                Apply Photo
              </button>
            </div>
          </div>
        </div>
      )}

      {modalType === 'cover' && (
        <div style={modalBackdropStyle} onClick={closeModal}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700' }}>
                Change Cover Photo
              </h3>
              <button type="button" onClick={closeModal} style={iconCloseBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                height: '110px',
                borderRadius: '8px',
                marginBottom: '14px',
                background: isDraftCoverUrl
                  ? `url("${draftCoverValue}") center/cover no-repeat`
                  : draftCoverValue,
                border: `1px solid ${HIBISCUS_COLORS.borderWarm}`
              }}
            />

            <div style={{ marginBottom: '14px' }}>
              <input
                ref={coverFileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleImageFile(e, (img) => setDraftCoverValue(img))}
              />
              <button
                type="button"
                onClick={() => coverFileRef.current?.click()}
                style={secondaryModalBtnStyle}
              >
                <Upload size={14} /> Upload Cover Image
              </button>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  color: HIBISCUS_COLORS.textMuted,
                  marginBottom: '6px'
                }}
              >
                Spectrum Color
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <input
                  type="color"
                  aria-label="Cover banner spectrum color"
                  value={draftCoverSolidColor}
                  onChange={(e) => {
                    const hex = e.target.value;
                    setDraftCoverSolidColor(hex);
                    setDraftCoverValue(hex);
                  }}
                  style={{ width: '44px', height: '30px', border: 'none', padding: 0, cursor: 'pointer' }}
                />
                <span style={{ fontSize: '0.8rem', color: HIBISCUS_COLORS.charcoal }}>{draftCoverSolidColor}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '6px' }}>
                {SPECTRUM_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={hex}
                    onClick={() => {
                      setDraftCoverSolidColor(hex);
                      setDraftCoverValue(hex);
                    }}
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '4px',
                      backgroundColor: hex,
                      border:
                        draftCoverValue.toLowerCase() === hex.toLowerCase()
                          ? `2px solid ${HIBISCUS_COLORS.charcoal}`
                          : '1px solid rgba(0,0,0,0.15)',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  color: HIBISCUS_COLORS.textMuted,
                  marginBottom: '8px'
                }}
              >
                Banner Themes
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {COVER_PRESETS.map((preset) => {
                  const active = draftCoverValue === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setDraftCoverValue(preset.value)}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '6px',
                        border: active
                          ? `2px solid ${HIBISCUS_COLORS.coral}`
                          : `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                        background: preset.value,
                        color: preset.id === 'lilac-mist' ? '#1F2933' : '#FFFFFF',
                        fontWeight: '700',
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={closeModal} style={secondaryModalBtnStyle}>
                Cancel
              </button>
              <button type="button" onClick={applyCoverModal} style={saveBtnStyle}>
                Apply Cover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileFieldRow({ row, value, isFocused, onFocus, onBlur, onChange }) {
  const isTextarea = row.type === 'textarea';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '210px 1fr',
        alignItems: isTextarea ? 'start' : 'center',
        borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
        minHeight: isTextarea ? '130px' : '44px'
      }}
    >
      <label
        htmlFor={`profile-${row.key}`}
        style={{
          padding: '10px 14px',
          backgroundColor: '#F3F4F6',
          fontSize: '0.82rem',
          color: '#4B5563',
          height: '100%',
          display: 'flex',
          alignItems: isTextarea ? 'flex-start' : 'center',
          boxSizing: 'border-box'
        }}
      >
        {row.label}
      </label>

      <div
        style={{
          padding: isFocused ? '4px 8px' : '6px 14px',
          height: '100%',
          display: 'flex',
          alignItems: isTextarea ? 'stretch' : 'center',
          boxSizing: 'border-box',
          backgroundColor: isFocused ? '#ECFDF5' : HIBISCUS_COLORS.cardBg
        }}
      >
        {isTextarea ? (
          <textarea
            id={`profile-${row.key}`}
            rows={5}
            value={value}
            onFocus={onFocus}
            onBlur={onBlur}
            onChange={(e) => onChange(e.target.value)}
            style={{
              width: '100%',
              border: isFocused ? '1.5px solid #334155' : 'none',
              borderRadius: isFocused ? '2px' : '0',
              outline: 'none',
              resize: 'vertical',
              fontSize: '0.84rem',
              fontFamily: 'inherit',
              color: HIBISCUS_COLORS.charcoal,
              backgroundColor: 'transparent',
              padding: isFocused ? '5px 8px' : '4px 0'
            }}
          />
        ) : (
          <input
            id={`profile-${row.key}`}
            type={row.type || 'text'}
            value={value}
            onFocus={onFocus}
            onBlur={onBlur}
            onChange={(e) => onChange(e.target.value)}
            style={{
              width: '100%',
              border: isFocused ? '1.5px solid #334155' : 'none',
              borderRadius: isFocused ? '2px' : '0',
              backgroundColor: 'transparent',
              padding: isFocused ? '5px 8px' : '2px 0',
              fontSize: '0.84rem',
              color: HIBISCUS_COLORS.charcoal,
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />
        )}
      </div>
    </div>
  );
}

const actionBtnStyle = {
  backgroundColor: HIBISCUS_COLORS.cardBg,
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  borderRadius: '4px',
  padding: '6px 12px',
  fontSize: '0.8rem',
  fontWeight: '600',
  color: HIBISCUS_COLORS.charcoal,
  cursor: 'pointer'
};

const saveBtnStyle = {
  backgroundColor: HIBISCUS_COLORS.coral,
  border: 'none',
  borderRadius: '4px',
  padding: '6px 14px',
  fontSize: '0.8rem',
  fontWeight: '700',
  color: '#FFFFFF',
  cursor: 'pointer'
};

const secondaryModalBtnStyle = {
  backgroundColor: HIBISCUS_COLORS.surfaceWarm,
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  borderRadius: '5px',
  padding: '6px 12px',
  fontSize: '0.8rem',
  fontWeight: '600',
  color: HIBISCUS_COLORS.charcoal,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

const modalBackdropStyle = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(15, 23, 42, 0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 200,
  padding: '16px'
};

const modalCardStyle = {
  backgroundColor: HIBISCUS_COLORS.cardBg,
  borderRadius: '8px',
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  borderTop: `4px solid ${HIBISCUS_COLORS.coral}`,
  width: '100%',
  maxWidth: '420px',
  padding: '20px',
  boxShadow: '0 14px 34px rgba(0, 0, 0, 0.18)'
};

const modalHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: '16px',
  color: HIBISCUS_COLORS.charcoal
};

const iconCloseBtnStyle = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: HIBISCUS_COLORS.textMuted,
  display: 'inline-flex',
  padding: '2px'
};
