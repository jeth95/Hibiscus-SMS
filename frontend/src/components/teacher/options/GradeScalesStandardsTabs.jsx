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

export function GradeScalesTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).gradeScales);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).gradeScales;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const activeScale =
    draft.scales.find((s) => s.id === draft.activeScaleId) || draft.scales[0];

  const updateActiveScale = (updater) => {
    setDraft((prev) => ({
      ...prev,
      scales: prev.scales.map((s) => (s.id === activeScale.id ? updater(s) : s))
    }));
    setStatusMessage('');
  };

  const addNewScale = () => {
    const newId = `scale-${Date.now()}`;
    setDraft((prev) => ({
      activeScaleId: newId,
      scales: [
        ...prev.scales,
        {
          id: newId,
          name: `Custom Scale ${prev.scales.length + 1}`,
          passingMin: 70,
          bands: [
            { id: `b-${Date.now()}-1`, letter: 'A', minPercent: 90, gpa: 4.0, color: '#2E5A36' },
            { id: `b-${Date.now()}-2`, letter: 'B', minPercent: 80, gpa: 3.0, color: '#334E68' },
            { id: `b-${Date.now()}-3`, letter: 'C', minPercent: 70, gpa: 2.0, color: '#D97706' },
            { id: `b-${Date.now()}-4`, letter: 'F', minPercent: 0, gpa: 0.0, color: '#B81D24' }
          ]
        }
      ]
    }));
    setStatusMessage('');
  };

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'gradeScales', draft);
    setSaved(draft);
    setStatusMessage('Grade scales saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Grade Scales"
      description="Customize percentage-to-letter grade thresholds, GPA equivalents, and minimum passing scores used across your gradebook."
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
          gap: '14px',
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '220px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334E68', marginBottom: '4px' }}>
            Active Grade Scale
          </label>
          <select
            value={activeScale?.id || ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, activeScaleId: e.target.value }))}
            style={{ ...inputStyle, width: '100%', backgroundColor: '#FFFFFF' }}
          >
            {draft.scales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ flex: 1, minWidth: '220px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334E68', marginBottom: '4px' }}>
            Scale Name
          </label>
          <input
            type="text"
            value={activeScale?.name || ''}
            onChange={(e) => updateActiveScale((s) => ({ ...s, name: e.target.value }))}
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ width: '130px' }}>
          <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: '#334E68', marginBottom: '4px' }}>
            Passing Min %
          </label>
          <input
            type="number"
            value={activeScale?.passingMin ?? 60}
            onChange={(e) => updateActiveScale((s) => ({ ...s, passingMin: Number(e.target.value) || 0 }))}
            style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <button
          type="button"
          onClick={addNewScale}
          style={{
            marginTop: '18px',
            backgroundColor: '#FFFFFF',
            color: '#334E68',
            border: '1px solid #CBD5E1',
            borderRadius: '4px',
            padding: '6px 12px',
            fontSize: '0.78rem',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          + NEW SCALE
        </button>
      </div>

      {activeScale && (
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
                <th style={{ padding: '9px 14px', color: '#334E68' }}>Letter Grade</th>
                <th style={{ padding: '9px 14px', color: '#334E68' }}>Minimum %</th>
                <th style={{ padding: '9px 14px', color: '#334E68' }}>GPA Points</th>
                <th style={{ padding: '9px 14px', color: '#334E68' }}>Badge Color</th>
                <th style={{ padding: '9px 14px', width: '48px' }} />
              </tr>
            </thead>
            <tbody>
              {activeScale.bands.map((band) => (
                <tr key={band.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '8px 14px' }}>
                    <input
                      type="text"
                      value={band.letter}
                      onChange={(e) =>
                        updateActiveScale((s) => ({
                          ...s,
                          bands: s.bands.map((b) => (b.id === band.id ? { ...b, letter: e.target.value } : b))
                        }))
                      }
                      style={{ ...inputStyle, width: '80px', fontWeight: 'bold' }}
                    />
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <input
                      type="number"
                      step="0.1"
                      value={band.minPercent}
                      onChange={(e) =>
                        updateActiveScale((s) => ({
                          ...s,
                          bands: s.bands.map((b) =>
                            b.id === band.id ? { ...b, minPercent: Number(e.target.value) || 0 } : b
                          )
                        }))
                      }
                      style={{ ...inputStyle, width: '90px' }}
                    />
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <input
                      type="number"
                      step="0.1"
                      value={band.gpa}
                      onChange={(e) =>
                        updateActiveScale((s) => ({
                          ...s,
                          bands: s.bands.map((b) =>
                            b.id === band.id ? { ...b, gpa: Number(e.target.value) || 0 } : b
                          )
                        }))
                      }
                      style={{ ...inputStyle, width: '90px' }}
                    />
                  </td>
                  <td style={{ padding: '8px 14px' }}>
                    <input
                      type="color"
                      value={band.color || '#2E5A36'}
                      onChange={(e) =>
                        updateActiveScale((s) => ({
                          ...s,
                          bands: s.bands.map((b) => (b.id === band.id ? { ...b, color: e.target.value } : b))
                        }))
                      }
                    />
                  </td>
                  <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveScale((s) => ({
                          ...s,
                          bands: s.bands.filter((b) => b.id !== band.id)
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
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={() =>
            updateActiveScale((s) => ({
              ...s,
              bands: [
                ...s.bands,
                { id: `b-${Date.now()}`, letter: 'P', minPercent: 60, gpa: 2.0, color: '#2E5A36' }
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
          + GRADE BAND
        </button>
      </div>
    </OptionSectionShell>
  );
}

export function GradingStandardsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => loadGradebookOptions(tenantId, teacherUsername).gradingStandards);
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadGradebookOptions(tenantId, teacherUsername).gradingStandards;
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'gradingStandards', draft);
    setSaved(draft);
    setStatusMessage('Grading standards saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Grading Standards"
      description="Configure standards-based proficiency levels and mastery calculation rules for curriculum benchmarks."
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
          alignItems: 'center',
          flexWrap: 'wrap'
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: '600', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft.enabled)}
            onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
          />
          Enable Standards-Based Grading
        </label>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.84rem', fontWeight: '600', color: '#334E68' }}>Calculation Method:</span>
          <select
            value={draft.calculationMethod}
            onChange={(e) => setDraft((prev) => ({ ...prev, calculationMethod: e.target.value }))}
            style={{ ...inputStyle, backgroundColor: '#FFFFFF' }}
          >
            <option value="Decaying Average">Decaying Average (Most Recent Weighted)</option>
            <option value="Most Recent Score">Most Recent Score</option>
            <option value="Highest Score">Highest Score</option>
            <option value="Simple Average">Simple Average</option>
          </select>
        </div>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Code</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '210px' }}>Proficiency Label</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '110px' }}>Min Score %</th>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Rubric Description</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {draft.levels.map((lvl) => (
              <tr key={lvl.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={lvl.code}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: prev.levels.map((item) => (item.id === lvl.id ? { ...item, code: e.target.value } : item))
                      }))
                    }
                    style={{ ...inputStyle, width: '56px', fontWeight: 'bold' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={lvl.label}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: prev.levels.map((item) => (item.id === lvl.id ? { ...item, label: e.target.value } : item))
                      }))
                    }
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    value={lvl.minScore}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: prev.levels.map((item) =>
                          item.id === lvl.id ? { ...item, minScore: Number(e.target.value) || 0 } : item
                        )
                      }))
                    }
                    style={{ ...inputStyle, width: '80px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={lvl.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: prev.levels.map((item) =>
                          item.id === lvl.id ? { ...item, description: e.target.value } : item
                        )
                      }))
                    }
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        levels: prev.levels.filter((item) => item.id !== lvl.id)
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
              levels: [
                ...prev.levels,
                {
                  id: `gs-${Date.now()}`,
                  code: String(prev.levels.length + 1),
                  label: 'New Level',
                  minScore: 60,
                  description: ''
                }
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
          + STANDARD LEVEL
        </button>
      </div>
    </OptionSectionShell>
  );
}