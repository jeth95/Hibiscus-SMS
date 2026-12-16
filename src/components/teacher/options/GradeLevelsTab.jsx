import React, { useState, useEffect } from 'react';
import OptionSectionShell from './OptionSectionShell';
import {
  DEFAULT_GRADE_LEVELS,
  loadGradebookOptions,
  saveGradebookOptionsSection
} from './gradebookOptionsStore';

const normalizeGradeLevels = (raw) => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_GRADE_LEVELS;
  }
  return raw.map((item, idx) => ({
    id: item.id || `gl-${idx}-${Date.now()}`,
    code: item.code ?? item.abbr ?? item.name ?? `${idx + 1}`,
    description: item.description ?? item.name ?? '',
    canDelete: item.canDelete !== undefined ? Boolean(item.canDelete) : true
  }));
};

const fieldStyle = {
  border: '1px solid #CBD5E1',
  borderRadius: '4px',
  padding: '6px 9px',
  fontSize: '0.84rem',
  color: '#1F2933',
  backgroundColor: '#FFFFFF'
};

export default function GradeLevelsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() =>
    normalizeGradeLevels(loadGradebookOptions(tenantId, teacherUsername).gradeLevels)
  );
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = normalizeGradeLevels(loadGradebookOptions(tenantId, teacherUsername).gradeLevels);
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const updateRow = (id, field, value) => {
    setDraft((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    setStatusMessage('');
  };

  const moveRow = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.length) return;
    setDraft((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
    setStatusMessage('');
  };

  const addRow = () => {
    const nextNum = draft.length + 1;
    setDraft((prev) => [
      ...prev,
      {
        id: `gl-${Date.now()}-${prev.length}`,
        code: `${nextNum}`,
        description: `${nextNum}th Grade`,
        canDelete: true
      }
    ]);
    setStatusMessage('');
  };

  const removeRow = (id) => {
    setDraft((prev) => prev.filter((r) => r.id !== id));
    setStatusMessage('');
  };

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'gradeLevels', draft);
    setSaved(draft);
    setStatusMessage('Grade levels saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Grade Levels"
      description="Grade levels are assigned to students via their student profile and indicate which grade the student is in. You can rename, delete, or add new grade levels as needed. The use of grade levels is optional."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          overflowX: 'auto'
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '10px 14px', color: '#334E68', width: '180px' }}>Grade Level</th>
              <th style={{ padding: '10px 14px', color: '#334E68' }}>Description</th>
              <th style={{ padding: '10px 14px', width: '96px', textAlign: 'right' }} />
            </tr>
          </thead>
          <tbody>
            {draft.map((row, idx) => (
              <tr key={row.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.code}
                    onChange={(e) => updateRow(row.id, 'code', e.target.value)}
                    style={{ ...fieldStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.description}
                    onChange={(e) => updateRow(row.id, 'description', e.target.value)}
                    style={{ ...fieldStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button
                    type="button"
                    onClick={() => moveRow(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: idx === 0 ? '#CBD5E1' : '#64748B',
                      cursor: idx === 0 ? 'default' : 'pointer',
                      padding: '2px 4px',
                      fontSize: '0.8rem'
                    }}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => moveRow(idx, 1)}
                    disabled={idx === draft.length - 1}
                    title="Move down"
                    style={{
                      background: 'none',
                      border: 'none',
                      color: idx === draft.length - 1 ? '#CBD5E1' : '#64748B',
                      cursor: idx === draft.length - 1 ? 'default' : 'pointer',
                      padding: '2px 4px',
                      fontSize: '0.8rem',
                      marginRight: '6px'
                    }}
                  >
                    ▼
                  </button>
                  {row.canDelete ? (
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      title="Delete grade level"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#94A3B8',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '0.95rem',
                        padding: '2px 4px'
                      }}
                    >
                      ×
                    </button>
                  ) : (
                    <span style={{ display: 'inline-block', width: '18px' }} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '2px' }}>
        <button
          type="button"
          onClick={addRow}
          style={{
            backgroundColor: '#FFFFFF',
            color: '#334E68',
            border: '1px solid #CBD5E1',
            borderRadius: '4px',
            padding: '7px 14px',
            fontSize: '0.78rem',
            fontWeight: '700',
            letterSpacing: '0.4px',
            cursor: 'pointer'
          }}
        >
          + ADD GRADE LEVEL
        </button>
      </div>
    </OptionSectionShell>
  );
}