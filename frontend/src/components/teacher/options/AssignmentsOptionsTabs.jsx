import React, { useState, useEffect } from 'react';
import OptionSectionShell from './OptionSectionShell';
import {
  loadGradebookOptions,
  saveGradebookOptionsSection,
  isCategoryWeightingEnabled
} from './gradebookOptionsStore';

const inputStyle = {
  border: '1px solid #E2E8F0',
  borderRadius: '4px',
  padding: '6px 9px',
  fontSize: '0.84rem',
  color: '#1F2933'
};

const DEFAULT_CATEGORIES_LIST = [
  { id: 'cat-1', name: 'Homework', abbr: 'HOME', weight: 20, dropLowest: 0, color: '#3B82F6', active: true },
  { id: 'cat-2', name: 'Classwork', abbr: 'CLAS', weight: 20, dropLowest: 0, color: '#10B981', active: true },
  { id: 'cat-3', name: 'Quizzes', abbr: 'QUIZ', weight: 25, dropLowest: 0, color: '#F59E0B', active: true },
  { id: 'cat-4', name: 'Tests & Exams', abbr: 'TEST', weight: 35, dropLowest: 0, color: '#F26D3D', active: true }
];

const buildCategoryAbbr = (name) => {
  const cleaned = String(name || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return cleaned.slice(0, 4);
};

const normalizeCategoriesState = (raw) => {
  if (Array.isArray(raw)) {
    return {
      useWeightedCategories: true,
      useCategoryWeights: true,
      categories: raw.map((c, idx) => ({
        id: c.id || `cat-${idx}-${Date.now()}`,
        name: c.name ?? '',
        abbr: c.abbr ?? buildCategoryAbbr(c.name),
        weight: Number(c.weight) || 0,
        dropLowest: Math.max(0, Number(c.dropLowest) || 0),
        color: c.color || '#2E5A36',
        active: c.active !== undefined ? Boolean(c.active) : true
      }))
    };
  }

  if (raw && typeof raw === 'object') {
    const sourceList = Array.isArray(raw.categories)
      ? raw.categories
      : Array.isArray(raw.items)
      ? raw.items
      : DEFAULT_CATEGORIES_LIST;

    const enabled = isCategoryWeightingEnabled(raw);

    return {
      useWeightedCategories: enabled,
      useCategoryWeights: enabled,
      categories: sourceList.map((c, idx) => ({
        id: c.id || `cat-${idx}-${Date.now()}`,
        name: c.name ?? '',
        abbr: c.abbr ?? buildCategoryAbbr(c.name),
        weight: Number(c.weight) || 0,
        dropLowest: Math.max(0, Number(c.dropLowest) || 0),
        color: c.color || '#2E5A36',
        active: c.active !== undefined ? Boolean(c.active) : true
      }))
    };
  }

  return {
    useWeightedCategories: true,
    useCategoryWeights: true,
    categories: DEFAULT_CATEGORIES_LIST
  };
};

export function AssignmentCategoriesTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const getInitial = () =>
    normalizeCategoriesState(loadGradebookOptions(tenantId, teacherUsername).assignmentCategories);

  const [saved, setSaved] = useState(getInitial);
  const [draft, setDraft] = useState(getInitial);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = getInitial();
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const categoriesList = Array.isArray(draft?.categories) ? draft.categories : [];
  const weightingEnabled = isCategoryWeightingEnabled(draft);

  const totalWeight =
    Math.round(
      categoriesList
        .filter((c) => Boolean(c.active))
        .reduce((sum, c) => sum + (Number(c.weight) || 0), 0) * 100
    ) / 100;

  const isWeightValid = !weightingEnabled || Math.abs(totalWeight - 100) <= 0.01;

  const updateCategory = (id, updater) => {
    setDraft((prev) => {
      const currentList = Array.isArray(prev?.categories) ? prev.categories : [];
      return {
        ...prev,
        categories: currentList.map((c) => (c.id === id ? updater(c) : c))
      };
    });
    setStatusMessage('');
  };

  const handleNameChange = (id, nextName) => {
    updateCategory(id, (cat) => ({
      ...cat,
      name: nextName,
      abbr: !cat.abbrManuallyEdited ? buildCategoryAbbr(nextName) : cat.abbr
    }));
  };

  const handleAbbrChange = (id, nextAbbr) => {
    updateCategory(id, (cat) => ({
      ...cat,
      abbr: nextAbbr.toUpperCase(),
      abbrManuallyEdited: true
    }));
  };

  const handleAddCategory = () => {
    const defaultName = 'New Category';
    setDraft((prev) => {
      const currentList = Array.isArray(prev?.categories) ? prev.categories : [];
      return {
        ...prev,
        categories: [
          ...currentList,
          {
            id: `cat-${Date.now()}-${currentList.length}`,
            name: defaultName,
            abbr: buildCategoryAbbr(defaultName),
            abbrManuallyEdited: false,
            weight: 0,
            dropLowest: 0,
            color: '#2E5A36',
            active: true
          }
        ]
      };
    });
    setStatusMessage('');
  };

  const handleSave = () => {
    const useWeights = isCategoryWeightingEnabled(draft);
    if (useWeights && Math.abs(totalWeight - 100) > 0.01) {
      setStatusMessage(
        `Cannot save: Active Weight Total is ${totalWeight}%. Weights must equal exactly 100%.`
      );
      return;
    }

    const cleaned = {
      ...draft,
      useWeightedCategories: useWeights,
      useCategoryWeights: useWeights,
      categories: categoriesList.map(({ abbrManuallyEdited, ...rest }) => ({
        ...rest,
        abbr: rest.abbr || buildCategoryAbbr(rest.name)
      }))
    };

    const result = saveGradebookOptionsSection(
      tenantId,
      teacherUsername,
      'assignmentCategories',
      cleaned
    );

    if (result && result.ok === false) {
      setStatusMessage(result.error || 'Active weight total must equal 100%.');
      return;
    }

    setSaved(cleaned);
    setDraft(cleaned);
    setStatusMessage('Assignment categories saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Assignment Categories"
      description="Group assignments into weighted or unweighted categories (such as Tests, Quizzes, Labs, and Homework) and configure drop-lowest rules."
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
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: '600', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={weightingEnabled}
            onChange={(e) => {
              const checked = e.target.checked;
              setDraft((prev) => ({
                ...prev,
                useWeightedCategories: checked,
                useCategoryWeights: checked
              }));
              setStatusMessage('');
            }}
          />
          Calculate Term Grades Using Category Weights
        </label>

        {weightingEnabled && (
          <span
            style={{
              fontSize: '0.84rem',
              fontWeight: '700',
              color: isWeightValid ? '#2E5A36' : '#B81D24'
            }}
          >
            Active Weight Total: {totalWeight}% {isWeightValid ? '(Balanced)' : '(Should equal 100%)'}
          </span>
        )}
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Category Name</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '90px' }}>Abbr</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '110px' }}>Weight %</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '110px' }}>Drop Lowest</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Color</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Active</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {categoriesList.map((cat) => (
              <tr key={cat.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={cat.name}
                    onFocus={(e) => {
                      if (cat.name === 'New Category') e.target.select();
                    }}
                    onChange={(e) => handleNameChange(cat.id, e.target.value)}
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    maxLength={6}
                    value={cat.abbr}
                    onChange={(e) => handleAbbrChange(cat.id, e.target.value)}
                    style={{ ...inputStyle, width: '70px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    value={cat.weight}
                    onChange={(e) =>
                      updateCategory(cat.id, (c) => ({ ...c, weight: Number(e.target.value) || 0 }))
                    }
                    style={{ ...inputStyle, width: '76px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    min="0"
                    value={cat.dropLowest}
                    onChange={(e) =>
                      updateCategory(cat.id, (c) => ({
                        ...c,
                        dropLowest: Math.max(0, Number(e.target.value) || 0)
                      }))
                    }
                    style={{ ...inputStyle, width: '70px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="color"
                    value={cat.color || '#2E5A36'}
                    onChange={(e) =>
                      updateCategory(cat.id, (c) => ({ ...c, color: e.target.value }))
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(cat.active)}
                    onChange={(e) =>
                      updateCategory(cat.id, (c) => ({ ...c, active: e.target.checked }))
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((prev) => {
                        const currentList = Array.isArray(prev?.categories) ? prev.categories : [];
                        return {
                          ...prev,
                          categories: currentList.filter((c) => c.id !== cat.id)
                        };
                      });
                      setStatusMessage('');
                    }}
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
          onClick={handleAddCategory}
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
          + CATEGORY
        </button>
      </div>
    </OptionSectionShell>
  );
}

export function AssignmentStatusesTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => {
    const loaded = loadGradebookOptions(tenantId, teacherUsername).assignmentStatuses;
    return Array.isArray(loaded) ? loaded : [];
  });
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const loaded = loadGradebookOptions(tenantId, teacherUsername).assignmentStatuses;
    const next = Array.isArray(loaded) ? loaded : [];
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'assignmentStatuses', draft);
    setSaved(draft);
    setStatusMessage('Assignment statuses saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Assignment Statuses"
      description="Define special status codes (such as Missing, Late, Excused, or Exempt) and control how each code affects student averages."
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Code</th>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Status Label</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '130px' }}>Counts as Zero</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '140px' }}>Exclude from Avg</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '110px' }}>Penalty %</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Color</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {draft.map((st) => (
              <tr key={st.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    maxLength={3}
                    value={st.code}
                    onChange={(e) =>
                      setDraft((prev) => prev.map((item) => (item.id === st.id ? { ...item, code: e.target.value.toUpperCase() } : item)))
                    }
                    style={{ ...inputStyle, width: '52px', fontWeight: 'bold' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={st.label}
                    onChange={(e) =>
                      setDraft((prev) => prev.map((item) => (item.id === st.id ? { ...item, label: e.target.value } : item)))
                    }
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(st.countsAsZero)}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) => (item.id === st.id ? { ...item, countsAsZero: e.target.checked } : item))
                      )
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(st.excludeFromAverage)}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) => (item.id === st.id ? { ...item, excludeFromAverage: e.target.checked } : item))
                      )
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={st.penaltyPercent}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) =>
                          item.id === st.id ? { ...item, penaltyPercent: Number(e.target.value) || 0 } : item
                        )
                      )
                    }
                    style={{ ...inputStyle, width: '72px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="color"
                    value={st.highlightColor || '#F26D3D'}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev.map((item) => (item.id === st.id ? { ...item, highlightColor: e.target.value } : item))
                      )
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => prev.filter((item) => item.id !== st.id))}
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
            setDraft((prev) => [
              ...prev,
              {
                id: `st-${Date.now()}`,
                code: 'R',
                label: 'Redo / Retake',
                countsAsZero: false,
                excludeFromAverage: false,
                penaltyPercent: 0,
                highlightColor: '#F26D3D'
              }
            ])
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
          + STATUS CODE
        </button>
      </div>
    </OptionSectionShell>
  );
}

export function StudentAssessmentsTab({ teacherUsername = 'mrwoo', tenantId = 'mrwoo' }) {
  const [saved, setSaved] = useState(() => {
    const loaded = loadGradebookOptions(tenantId, teacherUsername).studentAssessments;
    return loaded && typeof loaded === 'object'
      ? {
          showOnStudentPortal: Boolean(loaded.showOnStudentPortal),
          showOnParentPortal: Boolean(loaded.showOnParentPortal),
          categories: Array.isArray(loaded.categories) ? loaded.categories : []
        }
      : { showOnStudentPortal: true, showOnParentPortal: true, categories: [] };
  });
  const [draft, setDraft] = useState(saved);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const loaded = loadGradebookOptions(tenantId, teacherUsername).studentAssessments;
    const next =
      loaded && typeof loaded === 'object'
        ? {
            showOnStudentPortal: Boolean(loaded.showOnStudentPortal),
            showOnParentPortal: Boolean(loaded.showOnParentPortal),
            categories: Array.isArray(loaded.categories) ? loaded.categories : []
          }
        : { showOnStudentPortal: true, showOnParentPortal: true, categories: [] };
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const assessmentList = Array.isArray(draft?.categories) ? draft.categories : [];

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'studentAssessments', draft);
    setSaved(draft);
    setStatusMessage('Student assessment options saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title="Student Assessments"
      description="Configure formal benchmarks, midterms, and exam assessment types along with portal visibility for students and parents."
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
            checked={Boolean(draft?.showOnStudentPortal)}
            onChange={(e) => setDraft((prev) => ({ ...prev, showOnStudentPortal: e.target.checked }))}
          />
          Show Assessment Results in Student Portal
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: '600', color: '#1F2933' }}>
          <input
            type="checkbox"
            checked={Boolean(draft?.showOnParentPortal)}
            onChange={(e) => setDraft((prev) => ({ ...prev, showOnParentPortal: e.target.checked }))}
          />
          Show Assessment Results in Parent Portal
        </label>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6DFD8', borderRadius: '6px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F3F4F6', borderBottom: '1px solid #E6DFD8', textAlign: 'left' }}>
              <th style={{ padding: '9px 14px', color: '#334E68' }}>Assessment Type</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '95px' }}>Abbr</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '110px' }}>Max Points</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '145px' }}>Count in Term Grade</th>
              <th style={{ padding: '9px 14px', color: '#334E68', width: '80px' }}>Active</th>
              <th style={{ padding: '9px 14px', width: '48px' }} />
            </tr>
          </thead>
          <tbody>
            {assessmentList.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: (prev.categories || []).map((c) => (c.id === item.id ? { ...c, name: e.target.value } : c))
                      }))
                    }
                    style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="text"
                    value={item.abbr}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: (prev.categories || []).map((c) => (c.id === item.id ? { ...c, abbr: e.target.value } : c))
                      }))
                    }
                    style={{ ...inputStyle, width: '74px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="number"
                    value={item.maxPoints}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: (prev.categories || []).map((c) =>
                          c.id === item.id ? { ...c, maxPoints: Number(e.target.value) || 0 } : c
                        )
                      }))
                    }
                    style={{ ...inputStyle, width: '84px' }}
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(item.includeInTermGrade)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: (prev.categories || []).map((c) =>
                          c.id === item.id ? { ...c, includeInTermGrade: e.target.checked } : c
                        )
                      }))
                    }
                  />
                </td>
                <td style={{ padding: '8px 14px' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(item.active)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categories: (prev.categories || []).map((c) => (c.id === item.id ? { ...c, active: e.target.checked } : c))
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
                        categories: (prev.categories || []).filter((c) => c.id !== item.id)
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
                ...(prev.categories || []),
                {
                  id: `ac-${Date.now()}`,
                  name: 'Unit Assessment',
                  abbr: 'UNIT',
                  maxPoints: 100,
                  includeInTermGrade: true,
                  active: true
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
          + ASSESSMENT TYPE
        </button>
      </div>
    </OptionSectionShell>
  );
}