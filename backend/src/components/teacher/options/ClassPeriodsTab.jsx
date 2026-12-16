import React, { useState, useEffect } from 'react';
import OptionSectionShell from './OptionSectionShell';
import { loadGradebookOptions, saveGradebookOptionsSection } from './gradebookOptionsStore';

const inputStyle = {
  border: '1px solid #E2E8F0',
  borderRadius: '4px',
  padding: '6px 9px',
  fontSize: '0.84rem',
  color: '#1F2933'
};

export default function ClassPeriodsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).classPeriods);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).classPeriods;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const updateRow = (id, field, value) => {
    setDraft((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    setStatusMessage('');
  };

  const addRow = () => {
    const idx = draft.length + 1;
    setDraft((prev) => [
      ...prev,
      {
        id: `cp-${Date.now()}`,
        name: `Period ${idx}`,
        abbr: `P${idx}`,
        startTime: '14:20',
        endTime: '15:10',
        active: true
      }
    ]);
    setStatusMessage('');
  };

  const removeRow = (id) => {
    setDraft((prev) => prev.filter((r) => r.id !== id));
    setStatusMessage('');
  };

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'classPeriods', draft);
    setSaved(draft);
    setStatusMessage('Class periods saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Class Periods"
      description="Configure your daily bell schedule and class period blocks for scheduling classes and logging period attendance."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Period Name</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '90px' }}>Abbr</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '140px' }}>Start Time</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '140px' }}>End Time</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Active</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {draft.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={row.abbr}
                    onChange={(e) => updateRow(row.id, 'abbr', e.target.value)}
                    style={{ ...inputStyle, width: '70px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="time"
                    value={row.startTime}
                    onChange={(e) => updateRow(row.id, 'startTime', e.target.value)}
                    style={inputStyle}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="time"
                    value={row.endTime}
                    onChange={(e) => updateRow(row.id, 'endTime', e.target.value)}
                    style={inputStyle}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(row.active)}
                    onChange={(e) => updateRow(row.id, 'active', e.target.checked)}
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    style={{ background: 'none', border: 'none', color: '#64748B', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
            cursor: 'pointer'
          }}
        >
          + CLASS PERIOD
        </button>
      </div>
    </OptionSectionShell>
  );
}