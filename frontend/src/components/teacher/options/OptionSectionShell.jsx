import React from 'react';

export default function OptionSectionShell({
  title,
  description,
  statusMessage,
  onSave,
  onCancel,
  children
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '980px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '280px' }}>
          <h3 style={{ margin: '0 0 6px 0', color: '#2E5A36', fontSize: '1.15rem' }}>
            {title}
          </h3>
          <p style={{ margin: 0, color: '#52606D', fontSize: '0.86rem', lineHeight: '1.5' }}>
            {description}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onSave}
            style={{
              backgroundColor: '#F26D3D',
              color: '#FFFFFF',
              border: '1px solid #E3532B',
              borderRadius: '5px',
              padding: '7px 18px',
              fontSize: '0.84rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Save
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#1F2933',
              border: '1px solid #CBD5E1',
              borderRadius: '5px',
              padding: '7px 16px',
              fontSize: '0.84rem',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '8px 14px',
            borderRadius: '6px',
            backgroundColor: '#FFF5F0',
            border: '1px solid #F7B733',
            color: '#1F2933',
            fontSize: '0.84rem',
            fontWeight: '600'
          }}
        >
          {statusMessage}
        </div>
      )}

      {children}
    </div>
  );
}