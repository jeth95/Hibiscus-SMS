import React, { useState, useEffect } from 'react';
import OptionSectionShell from './OptionSectionShell';
import { loadGradebookOptions, saveGradebookOptionsSection } from './gradebookOptionsStore';

const DEFAULT_ASSESSMENT_CATEGORIES_STATE = {
  items: [
    { id: 'ac-1', description: 'Comes prepared with materials' },
    { id: 'ac-2', description: 'Contributes to discussions' },
    { id: 'ac-3', description: 'Demonstrates knowledge of concepts' },
    { id: 'ac-4', description: 'Effort' },
    { id: 'ac-5', description: 'Follows oral directions' },
    { id: 'ac-6', description: 'Follows written directions' },
    { id: 'ac-7', description: 'Participates' },
    { id: 'ac-8', description: 'Uses time wisely' },
    { id: 'ac-9', description: 'Works independently' },
    { id: 'ac-10', description: 'Works with others' }
  ],
  ratings: [
    { id: 'ar-1', code: '4', label: 'Exceeds Expectations', description: 'Consistently demonstrates strong habits' },
    { id: 'ar-2', code: '3', label: 'Meets Expectations', description: 'Generally demonstrates expected habits' },
    { id: 'ar-3', code: '2', label: 'Approaching Expectations', description: 'Occasionally demonstrates expected habits' },
    { id: 'ar-4', code: '1', label: 'Needs Improvement', description: 'Rarely demonstrates expected habits' }
  ]
};

const normalizeAssessmentCategoriesState = (raw) => {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_ASSESSMENT_CATEGORIES_STATE;
  }
  const sourceItems = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw.categories)
    ? raw.categories
    : DEFAULT_ASSESSMENT_CATEGORIES_STATE.items;

  return {
    items: sourceItems.map((item, idx) => ({
      id: item.id || `ac-${idx}-${Date.now()}`,
      description: item.description ?? item.name ?? ''
    })),
    ratings:
      Array.isArray(raw.ratings) && raw.ratings.length > 0
        ? raw.ratings.map((r, idx) => ({
            id: r.id || `ar-${idx}-${Date.now()}`,
            code: r.code ?? String(idx + 1),
            label: r.label ?? '',
            description: r.description ?? ''
          }))
        : DEFAULT_ASSESSMENT_CATEGORIES_STATE.ratings
  };
};

const inputStyle = {
  border: '1px solid #CBD5E1',
  borderRadius: '4px',
  padding: '6px 9px',
  fontSize: '0.84rem',
  color: '#1F2933',
  backgroundColor: '#FFFFFF'
};

export default function AssessmentCategoriesTab({
  teacherUsername = 'mrwoo',
  tenantId = 'mrwoo'
}) {
  const [activeSubTab, setActiveSubTab] = useState('categories');

  const loadInitial = () => {
    const opts = loadGradebookOptions(tenantId, teacherUsername);
    return normalizeAssessmentCategoriesState(opts?.assessmentCategories);
  };

  const [saved, setSaved] = useState(loadInitial);
  const [draft, setDraft] = useState(loadInitial);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const next = loadInitial();
    setSaved(next);
    setDraft(next);
    setStatusMessage('');
  }, [tenantId, teacherUsername]);

  const handleCategoryDescriptionChange = (id, value) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, description: value } : item))
    }));
    setStatusMessage('');
  };

  const handleAddCategory = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `ac-${Date.now()}-${prev.items.length}`, description: '' }
      ]
    }));
    setStatusMessage('');
  };

  const handleRemoveCategory = (id) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id)
    }));
    setStatusMessage('');
  };

  const handleRatingChange = (id, field, value) => {
    setDraft((prev) => ({
      ...prev,
      ratings: prev.ratings.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    }));
    setStatusMessage('');
  };

  const handleAddRating = () => {
    const nextCode = String(draft.ratings.length + 1);
    setDraft((prev) => ({
      ...prev,
      ratings: [
        ...prev.ratings,
        {
          id: `ar-${Date.now()}-${prev.ratings.length}`,
          code: nextCode,
          label: '',
          description: ''
        }
      ]
    }));
    setStatusMessage('');
  };

  const handleRemoveRating = (id) => {
    setDraft((prev) => ({
      ...prev,
      ratings: prev.ratings.filter((r) => r.id !== id)
    }));
    setStatusMessage('');
  };

  const handleSave = () => {
    saveGradebookOptionsSection(tenantId, teacherUsername, 'assessmentCategories', draft);
    setSaved(draft);
    setStatusMessage('Assessment categories saved.');
  };

  const handleCancel = () => {
    setDraft(saved);
    setStatusMessage('Changes discarded.');
  };

  return (
    <OptionSectionShell
      title=""
      description=""
      statusMessage={statusMessage}
      onSave={handleSave}
      onCancel={handleCancel}
    >
      {/* Sub-tabs: Assessment Categories | Assessment Ratings */}
      <div style={{ marginTop: '-28px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '22px',
            marginBottom: '10px',
            borderBottom: '1px solid #E6DFD8',
            paddingBottom: '6px'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveSubTab('categories')}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 0',
              fontSize: '1.08rem',
              fontWeight: activeSubTab === 'categories' ? '700' : '600',
              color: activeSubTab === 'categories' ? '#2E5A36' : '#334E68',
              cursor: 'pointer'
            }}
          >
            Assessment Categories
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('ratings')}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 0',
              fontSize: '1.08rem',
              fontWeight: activeSubTab === 'ratings' ? '700' : '600',
              color: activeSubTab === 'ratings' ? '#2E5A36' : '#334E68',
              cursor: 'pointer'
            }}
          >
            Assessment Ratings
          </button>
        </div>

        <p style={{ margin: '0 0 14px 0', color: '#52606D', fontSize: '0.84rem', lineHeight: '1.45' }}>
          Assessment Categories allow you to define and report additional information about your students&apos;
          progress in each class. You can rename or delete the default categories or add new categories as needed.
          The ratings for assessment categories are defined under the{' '}
          <strong
            onClick={() => setActiveSubTab('ratings')}
            style={{ color: '#334E68', cursor: 'pointer', textDecoration: activeSubTab === 'ratings' ? 'underline' : 'none' }}
          >
            Assessment Ratings
          </strong>{' '}
          tab.
        </p>

        {activeSubTab === 'categories' ? (
          <>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '4px',
                overflowX: 'auto'
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#EAECEF', borderBottom: '1px solid #CBD5E1', textAlign: 'left' }}>
                    <th style={{ padding: '9px 14px', color: '#334E68', fontWeight: '600' }}>Description</th>
                    <th style={{ padding: '9px 14px', width: '48px' }} />
                  </tr>
                </thead>
                <tbody>
                  {draft.items.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '7px 14px' }}>
                        <input
                          type="text"
                          value={row.description}
                          placeholder="Enter category description..."
                          onChange={(e) => handleCategoryDescriptionChange(row.id, e.target.value)}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            border: '1px solid transparent',
                            borderRadius: '4px',
                            padding: '4px 6px',
                            fontSize: '0.84rem',
                            color: '#1F2933',
                            backgroundColor: 'transparent'
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.backgroundColor = '#FFFFFF';
                            e.currentTarget.style.borderColor = '#CBD5E1';
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.borderColor = 'transparent';
                          }}
                        />
                      </td>
                      <td style={{ padding: '7px 14px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(row.id)}
                          title="Delete category"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#64748B',
                            cursor: 'pointer',
                            fontSize: '0.95rem',
                            fontWeight: 'bold',
                            padding: '2px 6px'
                          }}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button
                type="button"
                onClick={handleAddCategory}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '3px',
                  padding: '8px 16px',
                  fontSize: '0.76rem',
                  fontWeight: '700',
                  letterSpacing: '0.4px',
                  cursor: 'pointer'
                }}
              >
                + ASSESSMENT CATEGORY
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '4px',
                overflowX: 'auto'
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#EAECEF', borderBottom: '1px solid #CBD5E1', textAlign: 'left' }}>
                    <th style={{ padding: '9px 14px', color: '#334E68', fontWeight: '600', width: '90px' }}>Rating</th>
                    <th style={{ padding: '9px 14px', color: '#334E68', fontWeight: '600', width: '220px' }}>Label</th>
                    <th style={{ padding: '9px 14px', color: '#334E68', fontWeight: '600' }}>Description</th>
                    <th style={{ padding: '9px 14px', width: '48px' }} />
                  </tr>
                </thead>
                <tbody>
                  {draft.ratings.map((rating) => (
                    <tr key={rating.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '7px 14px' }}>
                        <input
                          type="text"
                          value={rating.code}
                          onChange={(e) => handleRatingChange(rating.id, 'code', e.target.value)}
                          style={{ ...inputStyle, width: '60px', fontWeight: '700' }}
                        />
                      </td>
                      <td style={{ padding: '7px 14px' }}>
                        <input
                          type="text"
                          value={rating.label}
                          onChange={(e) => handleRatingChange(rating.id, 'label', e.target.value)}
                          style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                        />
                      </td>
                      <td style={{ padding: '7px 14px' }}>
                        <input
                          type="text"
                          value={rating.description}
                          onChange={(e) => handleRatingChange(rating.id, 'description', e.target.value)}
                          style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                        />
                      </td>
                      <td style={{ padding: '7px 14px', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveRating(rating.id)}
                          title="Delete rating"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#64748B',
                            cursor: 'pointer',
                            fontSize: '0.95rem',
                            fontWeight: 'bold',
                            padding: '2px 6px'
                          }}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button
                type="button"
                onClick={handleAddRating}
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '3px',
                  padding: '8px 16px',
                  fontSize: '0.76rem',
                  fontWeight: '700',
                  letterSpacing: '0.4px',
                  cursor: 'pointer'
                }}
              >
                + ASSESSMENT RATING
              </button>
            </div>
          </>
        )}
      </div>
    </OptionSectionShell>
  );
}