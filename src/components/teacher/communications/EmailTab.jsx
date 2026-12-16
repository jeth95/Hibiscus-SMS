import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link2,
  Image as ImageIcon,
  Video,
  Table as TableIcon,
  Smile,
  Omega,
  Minus,
  Maximize2,
  MoreVertical,
  Wifi,
  HelpCircle,
  Paperclip,
  Trash2,
  X
} from 'lucide-react';
import { HIBISCUS_COLORS } from '../../shared/HibiscusTheme';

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

const EMAIL_SUBTABS = [
  'Compose Email',
  'Drafts',
  'Sent',
  'Address Book',
  'Templates',
  'Signature'
];

const QUICK_SWATCHES = [
  '#1F2933', '#B91C1C', '#EA580C', '#CA8A04', '#15803D',
  '#0D9488', '#1D4ED8', '#4F46E5', '#7E22CE', '#BE185D'
];

const EMOJI_SET = [
  '😊', '😂', '😍', '🤩', '😎', '🤔', '😅', '🙏', '👍', '👏',
  '🎉', '✅', '⚠️', '📌', '📝', '📚', '🎓', '🏫', '💡', '🔥',
  '❤️', '💙', '💚', '⭐', '🚀', '📅', '⏰', '📎', '✉️', '👋'
];

const MATH_SYMBOLS = [
  'π', 'Ω', '∑', '∫', '√', '∛', '±', '≠', '≈', '≤',
  '≥', '∞', 'Δ', 'θ', 'λ', 'μ', 'α', 'β', 'γ', 'σ',
  '×', '÷', '∂', '∇', '∈', '∉', '⊂', '∪', '∩', '→'
];

const createEmptyComposer = () => ({
  id: null,
  subject: '',
  to: '',
  cc: '',
  bcc: '',
  attachments: [],
  body: '',
  updatedAt: null
});

const safeReadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const safeWriteJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
};

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const plainTextToHtml = (text = '') => {
  if (!text) return '';
  if (/<[a-z][\s\S]*>/i.test(text)) return text;
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, '<br>')}</p>`)
    .join('');
};

const htmlToPlainText = (html = '') => {
  if (!html) return '';
  const container = document.createElement('div');
  container.innerHTML = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<\/(td|th)>/gi, ' | ');
  return (container.textContent || container.innerText || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const detectMeetingProvider = (url = '') => {
  const lower = url.toLowerCase();
  if (lower.includes('zoom.us')) return 'Zoom Meeting';
  if (lower.includes('meet.google.com')) return 'Google Meet';
  return 'Video Meeting';
};

export default function EmailTab({
  teacher = {},
  teacherUsername = 'mrwoo',
  tenantId = '',
  onNavigateTab
}) {
  const cleanUser = String(teacherUsername || 'mrwoo').trim().toLowerCase();
  const cleanTenant = String(tenantId || cleanUser).trim().toLowerCase();

  const mailStorageKey = `hibiscus_mail_store_${cleanTenant}_${cleanUser}`;
  const profileStorageKey = `hibiscus_public_profile_${cleanTenant}_${cleanUser}`;

  const savedProfile = useMemo(
    () => safeReadJson(profileStorageKey, null),
    [profileStorageKey]
  );

  const senderName =
    savedProfile?.sharedName ||
    teacher?.name ||
    (cleanUser === 'msaul' ? 'Mr. Saul' : cleanUser === 'mrwoo' ? 'Mr. Woo' : 'Mr. Jethro Gue');

  const senderEmail =
    savedProfile?.email ||
    teacher?.email ||
    (cleanUser === 'msaul' ? 'saul@school.com' : 'guejethro9@gmail.com');

  const fromDisplay = `${senderEmail} <${senderName}>`;

  const initialStore = useMemo(() => {
    const saved = safeReadJson(mailStorageKey, null);
    return {
      drafts: Array.isArray(saved?.drafts) ? saved.drafts : [],
      sent: Array.isArray(saved?.sent) ? saved.sent : [],
      templates: Array.isArray(saved?.templates) ? saved.templates : [],
      contacts: Array.isArray(saved?.contacts) ? saved.contacts : [],
      signature: typeof saved?.signature === 'string' ? saved.signature : ''
    };
  }, [mailStorageKey]);

  const [activeSubTab, setActiveSubTab] = useState('Compose Email');
  const [composer, setComposer] = useState(() => createEmptyComposer());
  const [focusedField, setFocusedField] = useState(null);
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [isBodyExpanded, setIsBodyExpanded] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Toolbar popovers
  const [activeColor, setActiveColor] = useState('#B91C1C');
  const [openPopover, setOpenPopover] = useState(null); // 'color' | 'video' | 'table' | 'emoji' | 'symbol' | null
  const [videoUrl, setVideoUrl] = useState('');
  const [videoLabel, setVideoLabel] = useState('');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  const [drafts, setDrafts] = useState(initialStore.drafts);
  const [sentEmails, setSentEmails] = useState(initialStore.sent);
  const [templates, setTemplates] = useState(initialStore.templates);
  const [contacts, setContacts] = useState(initialStore.contacts);
  const [signature, setSignature] = useState(initialStore.signature);

  const [newContact, setNewContact] = useState({ name: '', role: '', email: '' });
  const [newTemplate, setNewTemplate] = useState({ name: '', subject: '', body: '' });
  const [selectedSentMessage, setSelectedSentMessage] = useState(null);

  const fileInputRef = useRef(null);
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams({
      tenantId: cleanTenant,
      teacherUsername: cleanUser
    });
    fetch(`${API_BASE}/teacher/email?${params.toString()}`, {
      headers: { 'X-Tenant-Id': cleanTenant }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data !== 'object') return;
        if (Array.isArray(data.drafts)) setDrafts(data.drafts);
        if (Array.isArray(data.sent)) setSentEmails(data.sent);
        if (Array.isArray(data.templates)) setTemplates(data.templates);
        if (Array.isArray(data.contacts)) setContacts(data.contacts);
        if (typeof data.signature === 'string') setSignature(data.signature);
      })
      .catch(() => {});
  }, [cleanTenant, cleanUser]);

  useEffect(() => {
    if (activeSubTab !== 'Compose Email') return;
    const el = editorRef.current;
    if (!el) return;
    const nextHtml = plainTextToHtml(composer.body);
    if (document.activeElement !== el && el.innerHTML !== nextHtml) {
      el.innerHTML = nextHtml;
    }
  }, [activeSubTab, composer.id, composer.body]);

  const saveSelectionRange = () => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (el.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelectionRange = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel) return;
    if (savedRangeRef.current) {
      try {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
        return;
      } catch {
        // fallback to end of editor
      }
    }
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const syncEditorBody = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    setComposer((prev) => ({ ...prev, body: html }));
    saveSelectionRange();
  };

  const runCommand = (command, value = null) => {
    restoreSelectionRange();
    try {
      document.execCommand('styleWithCSS', false, true);
    } catch {
      // ignore if unsupported
    }
    try {
      document.execCommand(command, false, value);
    } catch {
      // ignore if unsupported
    }
    syncEditorBody();
  };

  const insertHtmlAtCursor = (htmlSnippet) => {
    restoreSelectionRange();
    let inserted = false;
    try {
      inserted = document.execCommand('insertHTML', false, htmlSnippet);
    } catch {
      inserted = false;
    }
    if (!inserted && editorRef.current) {
      editorRef.current.innerHTML = `${editorRef.current.innerHTML}${htmlSnippet}`;
    }
    syncEditorBody();
  };

  const togglePopover = (name) => {
    saveSelectionRange();
    setOpenPopover((prev) => (prev === name ? null : name));
  };

  const handleInsertVideoMeeting = (e) => {
    e.preventDefault();
    const trimmedUrl = videoUrl.trim();
    if (!trimmedUrl) return;
    const provider = detectMeetingProvider(trimmedUrl);
    const labelText = videoLabel.trim() || `Join ${provider}`;
    insertHtmlAtCursor(
      `<p style="margin:8px 0;padding:8px 12px;border-left:3px solid #2E5A36;background:#F9FAFB;">` +
        `<strong>${escapeHtml(provider)}:</strong> ` +
        `<a href="${escapeHtml(trimmedUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(labelText)}</a>` +
        `</p>`
    );
    setVideoUrl('');
    setVideoLabel('');
    setOpenPopover(null);
  };

  const handleInsertCustomTable = (e) => {
    e.preventDefault();
    const rCount = Math.max(1, Math.min(15, Number(tableRows) || 2));
    const cCount = Math.max(1, Math.min(10, Number(tableCols) || 2));

    let html = '<table style="border-collapse:collapse;width:100%;margin:10px 0;"><tbody>';
    for (let r = 0; r < rCount; r += 1) {
      html += '<tr>';
      for (let c = 0; c < cCount; c += 1) {
        const cellStyle =
          r === 0
            ? 'border:1px solid #9CA3AF;padding:6px 10px;background:#F3F4F6;font-weight:600;'
            : 'border:1px solid #D1D5DB;padding:6px 10px;';
        const cellContent = r === 0 ? `Header ${c + 1}` : '&nbsp;';
        html += `<td style="${cellStyle}">${cellContent}</td>`;
      }
      html += '</tr>';
    }
    html += '</tbody></table><p><br></p>';

    insertHtmlAtCursor(html);
    setOpenPopover(null);
  };

  const syncStoreToLocal = (nextPartial = {}) => {
    const nextState = {
      drafts: nextPartial.drafts ?? drafts,
      sent: nextPartial.sent ?? sentEmails,
      templates: nextPartial.templates ?? templates,
      contacts: nextPartial.contacts ?? contacts,
      signature: nextPartial.signature ?? signature
    };
    safeWriteJson(mailStorageKey, nextState);
    return nextState;
  };

  const handleNewEmail = () => {
    const empty = createEmptyComposer();
    setComposer(empty);
    savedRangeRef.current = null;
    if (editorRef.current) editorRef.current.innerHTML = '';
    setShowCcBcc(false);
    setOpenPopover(null);
    setActiveSubTab('Compose Email');
    setStatusBanner('Started a new email.');
  };

  const handleSaveDraft = () => {
    const currentBody = editorRef.current ? editorRef.current.innerHTML : composer.body;
    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const draftItem = {
      ...composer,
      body: currentBody,
      id: composer.id || `draft-${Date.now()}`,
      from: fromDisplay,
      updatedAt: timestamp
    };

    const existingIdx = drafts.findIndex((d) => d.id === draftItem.id);
    const nextDrafts =
      existingIdx >= 0
        ? drafts.map((d, idx) => (idx === existingIdx ? draftItem : d))
        : [draftItem, ...drafts];

    setComposer(draftItem);
    setDrafts(nextDrafts);
    syncStoreToLocal({ drafts: nextDrafts });
    setStatusBanner(`Draft saved (${timestamp}).`);

    fetch(`${API_BASE}/teacher/email/drafts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-Id': cleanTenant
      },
      body: JSON.stringify({
        tenantId: cleanTenant,
        teacherUsername: cleanUser,
        draft: draftItem
      })
    }).catch(() => {});
  };

  const handleSendEmail = async () => {
    const recipients = composer.to.trim();
    const subjectLine = composer.subject.trim();
    const rawBodyHtml = editorRef.current ? editorRef.current.innerHTML : composer.body;
    const plainBodyText = htmlToPlainText(rawBodyHtml);

    if (!recipients) {
      setStatusBanner('Please enter at least one recipient in the "To" field.');
      return;
    }

    setIsSending(true);
    setStatusBanner('');

    const finalBodyText = signature.trim()
      ? `${plainBodyText}${plainBodyText ? '\n\n--\n' : ''}${signature.trim()}`
      : plainBodyText;

    const finalBodyHtml = signature.trim()
      ? `${rawBodyHtml}${rawBodyHtml ? '<hr>' : ''}${plainTextToHtml(signature.trim())}`
      : rawBodyHtml;

    const messageRecord = {
      id: `msg-${Date.now()}`,
      from: fromDisplay,
      to: recipients,
      cc: composer.cc.trim(),
      bcc: composer.bcc.trim(),
      subject: subjectLine || '(No Subject)',
      attachments: composer.attachments,
      body: finalBodyText,
      bodyHtml: finalBodyHtml,
      sentAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    };

    let backendDelivered = false;
    try {
      const res = await fetch(`${API_BASE}/teacher/email/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': cleanTenant
        },
        body: JSON.stringify({
          tenantId: cleanTenant,
          teacherUsername: cleanUser,
          message: messageRecord
        })
      });
      backendDelivered = res.ok;
    } catch {
      backendDelivered = false;
    }

    const remainingDrafts = composer.id
      ? drafts.filter((d) => d.id !== composer.id)
      : drafts;
    const nextSent = [{ ...messageRecord, delivered: backendDelivered }, ...sentEmails];

    setSentEmails(nextSent);
    setDrafts(remainingDrafts);
    syncStoreToLocal({ sent: nextSent, drafts: remainingDrafts });
    setIsSending(false);

    const empty = createEmptyComposer();
    setComposer(empty);
    savedRangeRef.current = null;
    if (editorRef.current) editorRef.current.innerHTML = '';

    setStatusBanner(
      backendDelivered
        ? `Sent to ${recipients}.`
        : `Logged in Sent (no mail server connected at ${API_BASE}/teacher/email/send).`
    );
  };

  const handleAttachmentFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const mapped = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      sizeKb: Math.max(1, Math.round(file.size / 1024))
    }));

    setComposer((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...mapped]
    }));
    e.target.value = '';
  };

  const removeAttachment = (attId) => {
    setComposer((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== attId)
    }));
  };

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL:', 'https://');
    if (!url) return;
    const safeUrl = url.trim();
    if (!safeUrl) return;
    insertHtmlAtCursor(
      `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(safeUrl)}</a>`
    );
  };

  const addRecipientEmail = (email) => {
    if (!email) return;
    setComposer((prev) => {
      const currentList = prev.to
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (currentList.includes(email)) return prev;
      return {
        ...prev,
        to: [...currentList, email].join(', ')
      };
    });
    setActiveSubTab('Compose Email');
    setStatusBanner(`Added ${email} to "To".`);
  };

  const applyTemplateToComposer = (tpl) => {
    const nextBody = tpl.body || composer.body;
    setComposer((prev) => ({
      ...prev,
      subject: tpl.subject || prev.subject,
      body: nextBody
    }));
    setActiveSubTab('Compose Email');
    requestAnimationFrame(() => {
      if (editorRef.current && tpl.body) {
        editorRef.current.innerHTML = plainTextToHtml(tpl.body);
      }
    });
    setStatusBanner(`Applied template "${tpl.name}".`);
  };

  const handleAddContact = (e) => {
    e.preventDefault();
    if (!newContact.email.trim()) return;
    const item = {
      id: `c-${Date.now()}`,
      name: newContact.name.trim() || newContact.email.trim(),
      role: newContact.role.trim(),
      email: newContact.email.trim()
    };
    const nextContacts = [item, ...contacts];
    setContacts(nextContacts);
    syncStoreToLocal({ contacts: nextContacts });
    setNewContact({ name: '', role: '', email: '' });
    setStatusBanner(`Added ${item.name} to Address Book.`);
  };

  const handleAddTemplate = (e) => {
    e.preventDefault();
    if (!newTemplate.name.trim()) return;
    const item = {
      id: `tpl-${Date.now()}`,
      name: newTemplate.name.trim(),
      subject: newTemplate.subject.trim(),
      body: newTemplate.body
    };
    const nextTemplates = [item, ...templates];
    setTemplates(nextTemplates);
    syncStoreToLocal({ templates: nextTemplates });
    setNewTemplate({ name: '', subject: '', body: '' });
    setStatusBanner(`Saved template "${item.name}".`);
  };

  const handleSaveSignature = (e) => {
    e.preventDefault();
    syncStoreToLocal({ signature });
    setStatusBanner('Email signature saved.');
  };

  const preventToolbarFocusLoss = (e) => {
    e.preventDefault();
  };

  return (
    <div style={{ backgroundColor: HIBISCUS_COLORS.cardBg, minHeight: 'calc(100vh - 82px)' }}>
      {/* Top Sub-Header Bar */}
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
          {statusBanner && (
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: '600',
                color: '#374151',
                backgroundColor: '#F3F4F6',
                border: '1px solid #D1D5DB',
                padding: '3px 10px',
                borderRadius: '4px'
              }}
            >
              {statusBanner}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={handleSendEmail}
            disabled={isSending}
            style={topActionBtnStyle}
          >
            {isSending ? 'Sending...' : 'Send Email'}
          </button>
          <button type="button" onClick={handleSaveDraft} style={topActionBtnStyle}>
            Save Draft
          </button>
          <button type="button" onClick={handleNewEmail} style={topActionBtnStyle}>
            New Email
          </button>

          <span
            title="Email sync active"
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#65A30D',
              color: '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: '4px'
            }}
          >
            <Wifi size={13} />
          </span>
          <span
            title="Compose messages, save drafts, manage contacts, templates, and your signature"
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

      {/* Left Sidebar + Main Email Workspace */}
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
            const isCurrent = item.id === 'Email';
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

        <div style={{ flex: 1, minWidth: 0, padding: '18px 28px 40px', backgroundColor: '#FFFFFF' }}>
          {/* Sub-Navigation Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '26px',
              borderBottom: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
              paddingBottom: '12px',
              marginBottom: '18px',
              flexWrap: 'wrap'
            }}
          >
            {EMAIL_SUBTABS.map((tab) => {
              const active = activeSubTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveSubTab(tab)}
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: active ? '2px solid #2E5A36' : '2px solid transparent',
                    padding: '4px 2px 8px',
                    fontSize: '0.88rem',
                    fontWeight: active ? '700' : '500',
                    color: active ? '#2E5A36' : '#374151',
                    cursor: 'pointer'
                  }}
                >
                  {tab}
                  {tab === 'Drafts' && drafts.length > 0 ? ` (${drafts.length})` : ''}
                  {tab === 'Sent' && sentEmails.length > 0 ? ` (${sentEmails.length})` : ''}
                </button>
              );
            })}
          </div>

          {/* Compose Email View */}
          {activeSubTab === 'Compose Email' && (
            <div>
              <div
                style={{
                  border: '1px solid #D1D5DB',
                  borderRadius: '2px',
                  overflow: 'hidden'
                }}
              >
                {/* From Row */}
                <div style={headerRowStyle}>
                  <span style={rowLabelStyle}>From</span>
                  <div style={{ ...rowValueCellStyle, color: '#1F2933', fontSize: '0.85rem' }}>
                    {fromDisplay}
                  </div>
                </div>

                {/* Subject Row */}
                <div style={headerRowStyle}>
                  <label htmlFor="email-subject-input" style={rowLabelStyle}>
                    Subject
                  </label>
                  <div
                    style={{
                      ...rowValueCellStyle,
                      backgroundColor: focusedField === 'subject' ? '#EEF7E6' : '#FFFFFF',
                      outline: focusedField === 'subject' ? '1.5px solid #374151' : 'none',
                      outlineOffset: '-1.5px'
                    }}
                  >
                    <input
                      id="email-subject-input"
                      type="text"
                      value={composer.subject}
                      onFocus={() => setFocusedField('subject')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) =>
                        setComposer((prev) => ({ ...prev, subject: e.target.value }))
                      }
                      style={{
                        width: '100%',
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.86rem',
                        color: '#1F2933'
                      }}
                    />
                  </div>
                </div>

                {/* To Row */}
                <div style={headerRowStyle}>
                  <label
                    htmlFor="email-to-input"
                    style={{
                      ...rowLabelStyle,
                      textDecoration: 'underline',
                      cursor: 'pointer'
                    }}
                    onClick={() => setActiveSubTab('Address Book')}
                    title="Click to pick from Address Book"
                  >
                    To
                  </label>
                  <div
                    style={{
                      ...rowValueCellStyle,
                      backgroundColor: focusedField === 'to' ? '#EEF7E6' : '#FFFFFF',
                      outline: focusedField === 'to' ? '1.5px solid #374151' : 'none',
                      outlineOffset: '-1.5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px'
                    }}
                  >
                    <input
                      id="email-to-input"
                      type="text"
                      value={composer.to}
                      onFocus={() => setFocusedField('to')}
                      onBlur={() => setFocusedField(null)}
                      onChange={(e) =>
                        setComposer((prev) => ({ ...prev, to: e.target.value }))
                      }
                      style={{
                        flex: 1,
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '0.85rem',
                        color: '#1F2933'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCcBcc((prev) => !prev)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#6B7280',
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        padding: '0 4px'
                      }}
                    >
                      {showCcBcc ? 'Hide Cc/Bcc' : 'Cc / Bcc'}
                    </button>
                  </div>
                </div>

                {showCcBcc && (
                  <>
                    <div style={headerRowStyle}>
                      <label htmlFor="email-cc-input" style={rowLabelStyle}>
                        Cc
                      </label>
                      <div style={rowValueCellStyle}>
                        <input
                          id="email-cc-input"
                          type="text"
                          value={composer.cc}
                          onChange={(e) =>
                            setComposer((prev) => ({ ...prev, cc: e.target.value }))
                          }
                          style={plainInlineInputStyle}
                        />
                      </div>
                    </div>
                    <div style={headerRowStyle}>
                      <label htmlFor="email-bcc-input" style={rowLabelStyle}>
                        Bcc
                      </label>
                      <div style={rowValueCellStyle}>
                        <input
                          id="email-bcc-input"
                          type="text"
                          value={composer.bcc}
                          onChange={(e) =>
                            setComposer((prev) => ({ ...prev, bcc: e.target.value }))
                          }
                          style={plainInlineInputStyle}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Attachments Row */}
                <div style={{ ...headerRowStyle, borderBottom: 'none' }}>
                  <span
                    style={{
                      ...rowLabelStyle,
                      textDecoration: 'underline',
                      cursor: 'pointer'
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    title="Click to attach files"
                  >
                    Attachments
                  </span>
                  <div
                    style={{
                      ...rowValueCellStyle,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {composer.attachments.map((att) => (
                        <span
                          key={att.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#F3F4F6',
                            border: '1px solid #D1D5DB',
                            borderRadius: '4px',
                            padding: '2px 8px',
                            fontSize: '0.78rem',
                            color: '#1F2933'
                          }}
                        >
                          <Paperclip size={12} />
                          {att.name} ({att.sizeKb} KB)
                          <button
                            type="button"
                            onClick={() => removeAttachment(att.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 0,
                              color: '#6B7280',
                              display: 'inline-flex'
                            }}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      style={{ display: 'none' }}
                      onChange={handleAttachmentFiles}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        background: 'none',
                        border: '1px solid #D1D5DB',
                        borderRadius: '4px',
                        padding: '3px 8px',
                        fontSize: '0.76rem',
                        color: '#374151',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Paperclip size={12} /> Add File
                    </button>
                  </div>
                </div>
              </div>

              {/* Formatting Toolbar */}
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 6px',
                  borderBottom: '1px solid #E5E7EB',
                  color: '#374151',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    title="Bold"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('bold')}
                    style={toolbarBtnStyle}
                  >
                    <Bold size={15} />
                  </button>
                  <button
                    type="button"
                    title="Italic"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('italic')}
                    style={toolbarBtnStyle}
                  >
                    <Italic size={15} />
                  </button>
                  <button
                    type="button"
                    title="Underline"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('underline')}
                    style={toolbarBtnStyle}
                  >
                    <Underline size={15} />
                  </button>

                  {/* Color Picker (Full Spectrum + Quick Swatches) */}
                  <button
                    type="button"
                    title="Text Color Spectrum"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => togglePopover('color')}
                    style={{
                      ...toolbarBtnStyle,
                      fontWeight: '700',
                      fontSize: '0.86rem',
                      borderBottom: `2px solid ${activeColor}`,
                      paddingBottom: '1px'
                    }}
                  >
                    A
                  </button>

                  <span style={toolbarDividerStyle} />

                  {/* Alignment: Left, Center, Right, Justify */}
                  <button
                    type="button"
                    title="Align Left"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('justifyLeft')}
                    style={toolbarBtnStyle}
                  >
                    <AlignLeft size={15} />
                  </button>
                  <button
                    type="button"
                    title="Align Center"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('justifyCenter')}
                    style={toolbarBtnStyle}
                  >
                    <AlignCenter size={15} />
                  </button>
                  <button
                    type="button"
                    title="Align Right"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('justifyRight')}
                    style={toolbarBtnStyle}
                  >
                    <AlignRight size={15} />
                  </button>
                  <button
                    type="button"
                    title="Justify"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => runCommand('justifyFull')}
                    style={toolbarBtnStyle}
                  >
                    <AlignJustify size={15} />
                  </button>

                  <span style={toolbarDividerStyle} />

                  <button
                    type="button"
                    title="Insert Link"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={handleInsertLink}
                    style={toolbarBtnStyle}
                  >
                    <Link2 size={15} />
                  </button>
                  <button
                    type="button"
                    title="Attach Image"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => fileInputRef.current?.click()}
                    style={toolbarBtnStyle}
                  >
                    <ImageIcon size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert Zoom or Google Meet Link"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => togglePopover('video')}
                    style={toolbarBtnStyle}
                  >
                    <Video size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert Table"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => togglePopover('table')}
                    style={toolbarBtnStyle}
                  >
                    <TableIcon size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert Emoji"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => togglePopover('emoji')}
                    style={toolbarBtnStyle}
                  >
                    <Smile size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert Math / Greek Symbols"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => togglePopover('symbol')}
                    style={toolbarBtnStyle}
                  >
                    <Omega size={15} />
                  </button>
                  <button
                    type="button"
                    title="Horizontal Divider"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => insertHtmlAtCursor('<hr><p><br></p>')}
                    style={toolbarBtnStyle}
                  >
                    <Minus size={15} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    type="button"
                    title="Toggle Editor Height"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() => setIsBodyExpanded((prev) => !prev)}
                    style={toolbarBtnStyle}
                  >
                    <Maximize2 size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert Signature"
                    onMouseDown={preventToolbarFocusLoss}
                    onClick={() =>
                      insertHtmlAtCursor(
                        signature ? `<br><div>${plainTextToHtml(signature)}</div>` : ''
                      )
                    }
                    style={toolbarBtnStyle}
                  >
                    <MoreVertical size={15} />
                  </button>
                </div>

                {/* Popover: Full Spectrum Color Picker */}
                {openPopover === 'color' && (
                  <div
                    onMouseDown={preventToolbarFocusLoss}
                    style={{ ...popoverBoxStyle, minWidth: '230px' }}
                  >
                    <div style={{ fontSize: '0.78rem', fontWeight: '600', marginBottom: '6px' }}>
                      Spectrum & Swatches
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <input
                        type="color"
                        aria-label="Full color spectrum picker"
                        value={activeColor}
                        onChange={(e) => {
                          const hex = e.target.value;
                          setActiveColor(hex);
                          runCommand('foreColor', hex);
                        }}
                        style={{ width: '42px', height: '28px', border: 'none', padding: 0, cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '0.78rem', color: '#4B5563' }}>{activeColor}</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
                      {QUICK_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => {
                            setActiveColor(hex);
                            runCommand('foreColor', hex);
                            setOpenPopover(null);
                          }}
                          style={{
                            height: '20px',
                            borderRadius: '4px',
                            border: activeColor === hex ? '2px solid #111827' : '1px solid #D1D5DB',
                            backgroundColor: hex,
                            cursor: 'pointer'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Popover: Zoom / Google Meet Link */}
                {openPopover === 'video' && (
                  <form
                    onSubmit={handleInsertVideoMeeting}
                    onMouseDown={preventToolbarFocusLoss}
                    style={{ ...popoverBoxStyle, width: '320px', display: 'grid', gap: '8px' }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: '600' }}>
                      Insert Zoom or Google Meet Link
                    </div>
                    <input
                      type="url"
                      required
                      placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      style={popoverInputStyle}
                    />
                    <input
                      type="text"
                      placeholder="Optional button/link text (e.g. Join Parent Meeting)"
                      value={videoLabel}
                      onChange={(e) => setVideoLabel(e.target.value)}
                      style={popoverInputStyle}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                      <button type="button" onClick={() => setOpenPopover(null)} style={topActionBtnStyle}>
                        Cancel
                      </button>
                      <button type="submit" style={topActionBtnStyle}>
                        Insert Link
                      </button>
                    </div>
                  </form>
                )}

                {/* Popover: Custom Table Builder */}
                {openPopover === 'table' && (
                  <form
                    onSubmit={handleInsertCustomTable}
                    onMouseDown={preventToolbarFocusLoss}
                    style={{ ...popoverBoxStyle, width: '250px', display: 'grid', gap: '8px' }}
                  >
                    <div style={{ fontSize: '0.8rem', fontWeight: '600' }}>Insert Table</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <label style={{ fontSize: '0.76rem' }}>
                        Rows
                        <input
                          type="number"
                          min="1"
                          max="15"
                          value={tableRows}
                          onChange={(e) => setTableRows(e.target.value)}
                          style={{ ...popoverInputStyle, marginTop: '2px' }}
                        />
                      </label>
                      <label style={{ fontSize: '0.76rem' }}>
                        Columns
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={tableCols}
                          onChange={(e) => setTableCols(e.target.value)}
                          style={{ ...popoverInputStyle, marginTop: '2px' }}
                        />
                      </label>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                      <button type="button" onClick={() => setOpenPopover(null)} style={topActionBtnStyle}>
                        Cancel
                      </button>
                      <button type="submit" style={topActionBtnStyle}>
                        Create Table
                      </button>
                    </div>
                  </form>
                )}

                {/* Popover: Wide Emoji Picker */}
                {openPopover === 'emoji' && (
                  <div
                    onMouseDown={preventToolbarFocusLoss}
                    style={{
                      ...popoverBoxStyle,
                      width: '260px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(6, 1fr)',
                      gap: '4px'
                    }}
                  >
                    {EMOJI_SET.map((emo) => (
                      <button
                        key={emo}
                        type="button"
                        onClick={() => {
                          insertHtmlAtCursor(emo);
                          setOpenPopover(null);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: '1.1rem',
                          padding: '4px',
                          cursor: 'pointer',
                          borderRadius: '4px'
                        }}
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                )}

                {/* Popover: Wide Math & Greek Symbols Picker */}
                {openPopover === 'symbol' && (
                  <div
                    onMouseDown={preventToolbarFocusLoss}
                    style={{
                      ...popoverBoxStyle,
                      width: '260px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(6, 1fr)',
                      gap: '4px'
                    }}
                  >
                    {MATH_SYMBOLS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => {
                          insertHtmlAtCursor(sym);
                          setOpenPopover(null);
                        }}
                        style={{
                          background: '#F9FAFB',
                          border: '1px solid #E5E7EB',
                          fontSize: '0.95rem',
                          fontWeight: '600',
                          padding: '4px',
                          cursor: 'pointer',
                          borderRadius: '4px',
                          color: '#1F2933'
                        }}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Rich-Text Message Body Area */}
              <div
                ref={editorRef}
                aria-label="Email Message Body"
                contentEditable
                suppressContentEditableWarning
                onInput={syncEditorBody}
                onKeyUp={saveSelectionRange}
                onMouseUp={saveSelectionRange}
                style={{
                  width: '100%',
                  minHeight: isBodyExpanded ? '360px' : '210px',
                  boxSizing: 'border-box',
                  border: 'none',
                  outline: 'none',
                  padding: '14px 8px',
                  fontSize: '0.9rem',
                  lineHeight: 1.55,
                  fontFamily: 'inherit',
                  color: '#1F2933',
                  backgroundColor: '#FFFFFF'
                }}
              />
            </div>
          )}

          {/* Drafts Sub-Tab */}
          {activeSubTab === 'Drafts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {drafts.length === 0 ? (
                <p style={{ color: '#6B7280', fontSize: '0.88rem' }}>No saved drafts.</p>
              ) : (
                drafts.map((draft) => (
                  <div
                    key={draft.id}
                    style={{
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      borderRadius: '6px',
                      padding: '14px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '16px',
                      backgroundColor: '#FAF8F6'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: '700', fontSize: '0.9rem', color: '#1F2933' }}>
                        {draft.subject || '(No Subject)'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#52606D', marginTop: '2px' }}>
                        To: {draft.to || '—'} · Saved {draft.updatedAt || 'recently'}
                      </div>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          color: '#374151',
                          marginTop: '6px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {htmlToPlainText(draft.body) || '(Empty message body)'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setComposer(draft);
                          setActiveSubTab('Compose Email');
                          requestAnimationFrame(() => {
                            if (editorRef.current) {
                              editorRef.current.innerHTML = plainTextToHtml(draft.body || '');
                            }
                          });
                        }}
                        style={topActionBtnStyle}
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = drafts.filter((d) => d.id !== draft.id);
                          setDrafts(next);
                          syncStoreToLocal({ drafts: next });
                        }}
                        style={{ ...topActionBtnStyle, color: HIBISCUS_COLORS.crimson }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Sent Sub-Tab */}
          {activeSubTab === 'Sent' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sentEmails.length === 0 ? (
                <p style={{ color: '#6B7280', fontSize: '0.88rem' }}>No sent emails.</p>
              ) : (
                sentEmails.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() =>
                      setSelectedSentMessage((prev) => (prev?.id === msg.id ? null : msg))
                    }
                    style={{
                      border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                      borderRadius: '6px',
                      padding: '14px 16px',
                      backgroundColor: '#FAF8F6',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                      <strong style={{ fontSize: '0.9rem', color: '#1F2933' }}>{msg.subject}</strong>
                      <span style={{ fontSize: '0.78rem', color: '#52606D' }}>{msg.sentAt}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#52606D', marginTop: '4px' }}>
                      To: {msg.to}
                    </div>
                    {selectedSentMessage?.id === msg.id && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '12px',
                          backgroundColor: '#FFFFFF',
                          borderRadius: '4px',
                          border: '1px solid #E5E7EB',
                          fontSize: '0.84rem',
                          color: '#1F2933'
                        }}
                        dangerouslySetInnerHTML={{
                          __html: msg.bodyHtml || plainTextToHtml(msg.body || '')
                        }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Address Book Sub-Tab */}
          {activeSubTab === 'Address Book' && (
            <div>
              <form
                onSubmit={handleAddContact}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr auto',
                  gap: '10px',
                  marginBottom: '18px'
                }}
              >
                <input
                  type="text"
                  placeholder="Name"
                  value={newContact.name}
                  onChange={(e) => setNewContact((prev) => ({ ...prev, name: e.target.value }))}
                  style={boxFieldStyle}
                />
                <input
                  type="text"
                  placeholder="Role"
                  value={newContact.role}
                  onChange={(e) => setNewContact((prev) => ({ ...prev, role: e.target.value }))}
                  style={boxFieldStyle}
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={newContact.email}
                  onChange={(e) => setNewContact((prev) => ({ ...prev, email: e.target.value }))}
                  style={boxFieldStyle}
                />
                <button type="submit" style={topActionBtnStyle}>
                  Add Contact
                </button>
              </form>

              {contacts.length === 0 ? (
                <p style={{ color: '#6B7280', fontSize: '0.88rem' }}>No contacts in Address Book.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {contacts.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 14px',
                        border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                        borderRadius: '6px',
                        backgroundColor: '#FAF8F6'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.88rem', color: '#1F2933' }}>{c.name}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#52606D', marginLeft: '10px' }}>
                          {[c.role, c.email].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => addRecipientEmail(c.email)}
                        style={topActionBtnStyle}
                      >
                        Use in To
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Templates Sub-Tab */}
          {activeSubTab === 'Templates' && (
            <div>
              <form
                onSubmit={handleAddTemplate}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  marginBottom: '20px',
                  padding: '14px',
                  borderRadius: '6px',
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  backgroundColor: '#FAF8F6'
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <input
                    type="text"
                    required
                    placeholder="Template Name"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate((prev) => ({ ...prev, name: e.target.value }))}
                    style={boxFieldStyle}
                  />
                  <input
                    type="text"
                    placeholder="Subject"
                    value={newTemplate.subject}
                    onChange={(e) =>
                      setNewTemplate((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    style={boxFieldStyle}
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Body..."
                  value={newTemplate.body}
                  onChange={(e) => setNewTemplate((prev) => ({ ...prev, body: e.target.value }))}
                  style={{ ...boxFieldStyle, resize: 'vertical' }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" style={topActionBtnStyle}>
                    Save Template
                  </button>
                </div>
              </form>

              {templates.length === 0 ? (
                <p style={{ color: '#6B7280', fontSize: '0.88rem' }}>No saved templates.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {templates.map((tpl) => (
                    <div
                      key={tpl.id}
                      style={{
                        padding: '12px 16px',
                        border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '0.88rem', color: '#1F2933' }}>
                          {tpl.name}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#52606D' }}>
                          Subject: {tpl.subject || '—'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyTemplateToComposer(tpl)}
                        style={topActionBtnStyle}
                      >
                        Apply Template
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Signature Sub-Tab */}
          {activeSubTab === 'Signature' && (
            <form onSubmit={handleSaveSignature} style={{ maxWidth: '720px' }}>
              <label
                htmlFor="email-signature-box"
                style={{
                  display: 'block',
                  fontSize: '0.86rem',
                  fontWeight: '700',
                  color: '#1F2933',
                  marginBottom: '8px'
                }}
              >
                Outgoing Email Signature
              </label>
              <textarea
                id="email-signature-box"
                rows={6}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
                  fontSize: '0.86rem',
                  fontFamily: 'inherit',
                  color: '#1F2933',
                  marginBottom: '12px'
                }}
              />
              <button type="submit" style={topActionBtnStyle}>
                Save Signature
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

const topActionBtnStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D1D5DB',
  borderRadius: '4px',
  padding: '6px 12px',
  fontSize: '0.8rem',
  fontWeight: '500',
  color: '#1F2933',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

const headerRowStyle = {
  display: 'grid',
  gridTemplateColumns: '125px 1fr',
  borderBottom: '1px solid #D1D5DB',
  minHeight: '38px',
  alignItems: 'stretch'
};

const rowLabelStyle = {
  backgroundColor: '#F3F4F6',
  color: '#4B5563',
  fontSize: '0.82rem',
  padding: '8px 12px',
  display: 'flex',
  alignItems: 'center',
  borderRight: '1px solid #D1D5DB',
  boxSizing: 'border-box'
};

const rowValueCellStyle = {
  padding: '6px 12px',
  display: 'flex',
  alignItems: 'center',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box'
};

const plainInlineInputStyle = {
  width: '100%',
  border: 'none',
  outline: 'none',
  backgroundColor: 'transparent',
  fontSize: '0.85rem',
  color: '#1F2933'
};

const toolbarBtnStyle = {
  background: 'none',
  border: 'none',
  padding: '2px',
  cursor: 'pointer',
  color: '#374151',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const toolbarDividerStyle = {
  width: '1px',
  height: '16px',
  backgroundColor: '#D1D5DB'
};

const popoverBoxStyle = {
  position: 'absolute',
  top: '100%',
  left: '8px',
  marginTop: '6px',
  backgroundColor: '#FFFFFF',
  border: '1px solid #D1D5DB',
  borderRadius: '6px',
  padding: '10px',
  boxShadow: '0 6px 16px rgba(0,0,0,0.1)',
  zIndex: 25
};

const popoverInputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '6px 8px',
  border: '1px solid #D1D5DB',
  borderRadius: '4px',
  fontSize: '0.8rem',
  color: '#1F2933'
};

const boxFieldStyle = {
  padding: '8px 10px',
  borderRadius: '4px',
  border: `1px solid ${HIBISCUS_COLORS.borderWarm}`,
  fontSize: '0.84rem',
  color: '#1F2933',
  backgroundColor: '#FFFFFF',
  outline: 'none'
};