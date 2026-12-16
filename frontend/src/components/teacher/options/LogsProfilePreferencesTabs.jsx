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

export function BehaviorLogOptionsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).behaviorLogOptions);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).behaviorLogOptions;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'behaviorLogOptions', draft);
    setSaved(draft);
    setStatusMessage('Behavior log options saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Behavior Log Options"
      description="Customize behavior incident tags, merit/demerit point values, and parent notification rules."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #E6DFD8',
          borderRadius: '6px',
          padding: '14px',
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap'
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: '600', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.enablePoints)}
            onChange={(e) => setDraft((prev) => ({ ...prev, enablePoints: e.target.checked }))}
          />
          Track Behavior Points
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: '600', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.notifyParentsOnNegative)}
            onChange={(e) => setDraft((prev) => ({ ...prev, notifyParentsOnNegative: e.target.checked }))}
          />
          Alert Parents on Negative Behavior Entries
        </label>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Behavior Category</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '140px' }}>Type</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '100px' }}>Points</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Active</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {draft.categories.map((cat) => (
              <tr key={cat.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: prev.categories.map((c) => (c.id === cat.id ? { ...c, name: e.target.value } : c))
                      }))
                    }
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <select
                    value={cat.type}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: prev.categories.map((c) => (c.id === cat.id ? { ...c, type: e.target.value } : c))
                      }))
                    }
                    style={{ ...inputStyle, backgroundColor: '#FFFFFF' }}
                  >
                    <option value="Positive">Positive</option>
                    <option value="Neutral">Neutral</option>
                    <option value="Negative">Negative</option>
                  </select>
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    value={cat.points}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: prev.categories.map((c) =>
                          c.id === cat.id ? { ...c, points: Number(e.target.value) || 0 } : c
                        )
                      }))
                    }
                    style={{ ...inputStyle, width: '74px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(cat.active)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: prev.categories.map((c) => (c.id === cat.id ? { ...c, active: e.target.checked } : c))
                      }))
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: prev.categories.filter((c) => c.id !== cat.id)
                      }))
                    }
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
          onClick={() =>
            setDraft((prev) => ({
              ...prev,
              categories: [
                ...prev.categories,
                { id: `bh-${Date.now()}`, name: 'New Behavior Item', type: 'Positive', points: 1, active: true }
              ]
            }))
          }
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
          + BEHAVIOR ITEM
        </button>
      </div>
    </OptionSectionShell>
  );
}

const PROFILE_FIELD_LABELS = {
  studentId: 'Student ID Number',
  gradeLevel: 'Grade Level',
  email: 'Student Email Address',
  guardianContact: 'Parent / Guardian Contact Info',
  attendanceSummary: 'Attendance Summary Card',
  behaviorSummary: 'Behavior Summary Card',
  medicalAlerts: 'Medical & Accommodation Notes',
  teacherNotes: 'Private Teacher Notes'
};

export function StudentProfileOptionsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).studentProfileOptions);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).studentProfileOptions;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const toggleField = (key) => {
    setDraft((prev) => ({
      ...prev,
      visibleFields: {
        ...prev.visibleFields,
        [key]: !prev.visibleFields[key]
      }
    }));
    setStatusMessage('');
  };

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'studentProfileOptions', draft);
    setSaved(draft);
    setStatusMessage('Student profile options saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Student Profile Options"
      description="Control which student profile sections are displayed in your roster drawer and whether students or parents can update profile details."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
        <div
          style={{
            backgroundColor: '#F3F4F6',
            padding: '9px 14px',
            fontSize: '0.82rem',
            fontWeight: '700',
            color: '#334E68',
            borderBottom: '1px solid #E6DFD8'
          }}
        >
          Visible Student Profile Fields
        </div>
        <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          {Object.keys(PROFILE_FIELD_LABELS).map((fieldKey) => (
            <label
              key={fieldKey}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933', cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={Boolean(draft.visibleFields[fieldKey])}
                onChange={() => toggleField(fieldKey)}
              />
              {PROFILE_FIELD_LABELS[fieldKey]}
            </label>
          ))}
        </div>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflow: 'hidden' }}>
        <div
          style={{
            backgroundColor: '#F3F4F6',
            padding: '9px 14px',
            fontSize: '0.82rem',
            fontWeight: '700',
            color: '#334E68',
            borderBottom: '1px solid #E6DFD8'
          }}
        >
          Portal Permissions
        </div>
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933' }}>
            <input
              type="checkbox"
              checked={Boolean(draft.allowStudentPhotoUpload)}
              onChange={(e) => setDraft((prev) => ({ ...prev, allowStudentPhotoUpload: e.target.checked }))}
            />
            Allow students to upload their own profile photo
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933' }}>
            <input
              type="checkbox"
              checked={Boolean(draft.allowParentContactEdit)}
              onChange={(e) => setDraft((prev) => ({ ...prev, allowParentContactEdit: e.target.checked }))}
            />
            Allow parents to edit phone and emergency contact fields directly
          </label>
        </div>
      </div>
    </OptionSectionShell>
  );
}

export function PreferencesTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).preferences);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).preferences;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'preferences', draft);
    setSaved(draft);
    setStatusMessage('Gradebook preferences saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Preferences"
      description="Set your default gradebook calculation, rounding, display, and roster sorting behavior."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', padding: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334E68', marginBottom: '5px' }}>
            Decimal Places
          </label>
          <select
            value={draft.decimalPlaces}
            onChange={(e) => setDraft((prev) => ({ ...prev, decimalPlaces: Number(e.target.value) }))}
            style={{ ...inputStyle, width: '100%', backgroundColor: '#FFFFFF' }}
          >
            <option value={0}>0 (Whole numbers: 92%)</option>
            <option value={1}>1 (One decimal: 92.4%)</option>
            <option value={2}>2 (Two decimals: 92.45%)</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334E68', marginBottom: '5px' }}>
            Rounding Mode
          </label>
          <select
            value={draft.roundingMode}
            onChange={(e) => setDraft((prev) => ({ ...prev, roundingMode: e.target.value }))}
            style={{ ...inputStyle, width: '100%', backgroundColor: '#FFFFFF' }}
          >
            <option value="Half Up (Standard)">Half Up (Standard)</option>
            <option value="Always Round Up">Always Round Up</option>
            <option value="Truncate">Truncate (No Rounding)</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334E68', marginBottom: '5px' }}>
            Default Assignment Points
          </label>
          <input
            type="number"
            value={draft.defaultAssignmentPoints}
            onChange={(e) => setDraft((prev) => ({ ...prev, defaultAssignmentPoints: Number(e.target.value) || 100 }))}
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334E68', marginBottom: '5px' }}>
            Highlight Failing Grades Below (%)
          </label>
          <input
            type="number"
            value={draft.highlightFailingBelow}
            onChange={(e) => setDraft((prev) => ({ ...prev, highlightFailingBelow: Number(e.target.value) || 0 }))}
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: '#334E68', marginBottom: '5px' }}>
            Default Student Sort Order
          </label>
          <select
            value={draft.defaultSortOrder}
            onChange={(e) => setDraft((prev) => ({ ...prev, defaultSortOrder: e.target.value }))}
            style={{ ...inputStyle, width: '100%', backgroundColor: '#FFFFFF' }}
          >
            <option value="Last Name (A–Z)">Last Name (A–Z)</option>
            <option value="First Name (A–Z)">First Name (A–Z)</option>
            <option value="Grade (High to Low)">Grade (High to Low)</option>
            <option value="Grade (Low to High)">Grade (Low to High)</option>
          </select>
        </div>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.showLetterGradesInGrid)}
            onChange={(e) => setDraft((prev) => ({ ...prev, showLetterGradesInGrid: e.target.checked }))}
          />
          Show letter grades alongside scores in the gradebook grid
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.showPercentagesInGrid)}
            onChange={(e) => setDraft((prev) => ({ ...prev, showPercentagesInGrid: e.target.checked }))}
          />
          Show percentage averages in assignment and term columns
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.autoPublishNewAssignments)}
            onChange={(e) => setDraft((prev) => ({ ...prev, autoPublishNewAssignments: e.target.checked }))}
          />
          Automatically publish new assignments to Student and Parent portals
        </label>
      </div>
    </OptionSectionShell>
  );
}