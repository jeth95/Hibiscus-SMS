import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';

export default function BehaviorLogTab() {
  const [behaviorMethod, setBehaviorMethod] = useState('Class');
  const [behaviorStatuses, setBehaviorStatuses] = useState([
    { id: 1, name: 'Major Incident', abbr: 'MA', color: '#dc2626', deletable: false },
    { id: 2, name: 'Minor Incident', abbr: 'MI', color: '#d97706', deletable: true }
  ]);

  const handleSaveOptions = () => {
    alert('Behavior Log options saved successfully!');
  };

  const removeStatus = (id) => {
    setBehaviorStatuses(behaviorStatuses.filter(s => s.id !== id));
  };

  return (
    <div style={{ padding: '25px', backgroundColor: '#f4f6f9', minHeight: 'calc(100vh - 120px)', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2 style={{ fontSize: '1.2rem', color: '#1e293b', margin: 0 }}>Behavior Log</h2>
          <button 
            onClick={handleSaveOptions}
            style={{ backgroundColor: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', padding: '6px 16px', borderRadius: '4px', fontWeight: '500', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Save Options
          </button>
        </div>

        <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.5', marginBottom: '25px' }}>
          Before you can use your behavior log for the first time you will need to decide exactly how you'd like to track your students' behavior. You can choose a tracking method and customize the behavior statuses you'd like to use to track behavior incidents. When you are finished, click the <strong>Save Options</strong> toolbar button. Your choices here are not permanent. Options can be changed at any time by clicking <strong>Options &gt; Behavior Log Options</strong> from the main menu.
        </p>

        {/* Tracking Method */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ fontSize: '0.95rem', color: '#15803d', marginBottom: '8px' }}>Tracking Method</h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.4', marginBottom: '10px' }}>
            The behavior log provides two tracking methods: Class and Gradebook. The Class method allows you to record behavior incidents for each student in each of your classes. The Gradebook method allows you to record behavior incidents for each student independent of your classes.
          </p>
          <div style={{ display: 'flex', gap: '20px', fontSize: '0.9rem', color: '#334155' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="behavMethod" checked={behaviorMethod === 'Class'} onChange={() => setBehaviorMethod('Class')} />
              Class
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="behavMethod" checked={behaviorMethod === 'Gradebook'} onChange={() => setBehaviorMethod('Gradebook')} />
              Gradebook
            </label>
          </div>
        </div>

        {/* Behavior Statuses */}
        <div>
          <h3 style={{ fontSize: '0.95rem', color: '#15803d', marginBottom: '8px' }}>Behavior Statuses</h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.4', marginBottom: '15px' }}>
            Behavior statuses are used to indicate the exact type of behavior incident you are recording. You can change or delete the default statuses defined below or add as many new statuses as you need.
          </p>

          <div style={{ border: '1px solid #e2e8f0', borderRadius: '4px', maxWidth: '500px', marginBottom: '15px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                  <th style={{ padding: '10px 15px', width: '50%' }}>Status</th>
                  <th style={{ padding: '10px 15px', width: '20%' }}>Abbr</th>
                  <th style={{ padding: '10px 15px', width: '20%' }}>Color</th>
                  <th style={{ padding: '10px 15px', width: '10%' }}></th>
                </tr>
              </thead>
              <tbody>
                {behaviorStatuses.map(status => (
                  <tr key={status.id} style={{ borderBottom: '1px solid #f1f5f9', color: '#334155' }}>
                    <td style={{ padding: '10px 15px' }}>{status.name}</td>
                    <td style={{ padding: '10px 15px' }}>{status.abbr}</td>
                    <td style={{ padding: '10px 15px' }}>
                      <div style={{ width: '20px', height: '16px', backgroundColor: status.color, borderRadius: '2px', border: '1px solid #cbd5e1' }}></div>
                    </td>
                    <td style={{ padding: '10px 15px', textAlign: 'center' }}>
                      {status.deletable && (
                        <X size={16} onClick={() => removeStatus(status.id)} style={{ cursor: 'pointer', color: '#64748b' }} title="Delete status" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button 
            type="button"
            style={{ backgroundColor: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1', padding: '6px 14px', borderRadius: '4px', fontWeight: '500', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Plus size={14} /> BEHAVIOR STATUS
          </button>
        </div>

      </div>
    </div>
  );
}