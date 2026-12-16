import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';

export default function AttendanceLogTab() {
  const [attendanceMode, setAttendanceMode] = useState('Strict');
  const [attendanceMethod, setAttendanceMethod] = useState('Class');
  const [attendanceStatuses, setAttendanceStatuses] = useState([
    { id: 1, name: 'Present', abbr: 'P', color: '#16a34a', deletable: false },
    { id: 2, name: 'Absent', abbr: 'A', color: '#dc2626', deletable: true },
    { id: 3, name: 'Tardy', abbr: 'T', color: '#d97706', deletable: true },
    { id: 4, name: 'Nurse', abbr: 'N', color: '#eab308', deletable: true },
    { id: 5, name: 'Excused', abbr: 'E', color: '#2563eb', deletable: true }
  ]);

  const handleSaveOptions = () => {
    alert('Attendance Log options saved successfully!');
  };

  const removeStatus = (id) => {
    setAttendanceStatuses(attendanceStatuses.filter(s => s.id !== id));
  };

  return (
    <div style={{ padding: '25px', backgroundColor: '#f4f6f9', minHeight: 'calc(100vh - 120px)', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2 style={{ fontSize: '1.2rem', color: '#1e293b', margin: 0 }}>Attendance Log</h2>
          <button 
            onClick={handleSaveOptions}
            style={{ backgroundColor: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', padding: '6px 16px', borderRadius: '4px', fontWeight: '500', cursor: 'pointer', fontSize: '0.9rem' }}
          >
            Save Options
          </button>
        </div>

        <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.5', marginBottom: '25px' }}>
          Before you can use your attendance log for the first time you will need to decide exactly how you'd like to track your students' attendance. There are several options for tracking attendance which are described in detail below. When you are finished, click the <strong>Save Options</strong> toolbar button. Your choices here are not permanent. Options can be changed at any time by clicking <strong>Options &gt; Attendance Log Options</strong> from the main menu.
        </p>

        {/* Tracking Mode */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ fontSize: '0.95rem', color: '#15803d', marginBottom: '8px' }}>Tracking Mode</h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.4', marginBottom: '10px' }}>
            The attendance log provides two tracking modes: Ad-hoc and Strict. Ad-hoc mode is a more casual way to track attendance in that it only tracks different types of absences. It does not track when students are present. Strict mode tracks both absent and present statuses. If you are not sure which mode to use, we suggest starting with Strict mode as it is easier to switch from Strict to Ad-hoc than vice versa.
          </p>
          <div style={{ display: 'flex', gap: '20px', fontSize: '0.9rem', color: '#334155' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="attMode" checked={attendanceMode === 'Strict'} onChange={() => setAttendanceMode('Strict')} />
              Strict
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="attMode" checked={attendanceMode === 'Ad-hoc'} onChange={() => setAttendanceMode('Ad-hoc')} />
              Ad-hoc
            </label>
          </div>
        </div>

        {/* Tracking Method */}
        <div style={{ marginBottom: '25px' }}>
          <h3 style={{ fontSize: '0.95rem', color: '#15803d', marginBottom: '8px' }}>Tracking Method</h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.4', marginBottom: '10px' }}>
            The attendance log provides two tracking methods: Class and Gradebook. The Class method allows you to record attendance for each student in each of your classes. The Gradebook method allows you to record attendance for each student independent of your classes.
          </p>
          <div style={{ display: 'flex', gap: '20px', fontSize: '0.9rem', color: '#334155' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="attMethod" checked={attendanceMethod === 'Class'} onChange={() => setAttendanceMethod('Class')} />
              Class
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="radio" name="attMethod" checked={attendanceMethod === 'Gradebook'} onChange={() => setAttendanceMethod('Gradebook')} />
              Gradebook
            </label>
          </div>
        </div>

        {/* Attendance Statuses */}
        <div>
          <h3 style={{ fontSize: '0.95rem', color: '#15803d', marginBottom: '8px' }}>Attendance Statuses</h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: '1.4', marginBottom: '15px' }}>
            Attendance statuses are used to indicate the exact type of absence you are recording. You can change or delete the default statuses defined below or add as many new statuses as you need. The Present status cannot be deleted or changed.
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
                {attendanceStatuses.map(status => (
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
            <Plus size={14} /> ATTENDANCE STATUS
          </button>
        </div>

      </div>
    </div>
  );
}