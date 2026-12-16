import React, { useState, useEffect } from 'react';
import GradingPeriodsTab from './GradingPeriodsTab';
import GradeLevelsTab from './GradeLevelsTab';
import ClassPeriodsTab from './ClassPeriodsTab';
import { GradeScalesTab, GradingStandardsTab } from './GradeScalesStandardsTabs';
import {
  AssignmentCategoriesTab,
  AssignmentStatusesTab
} from './AssignmentsOptionsTabs';
import AssessmentCategoriesTab from './AssessmentCategoriesTab';
import {
  BehaviorLogOptionsTab,
  StudentProfileOptionsTab,
  PreferencesTab
} from './LogsProfilePreferencesTabs';

export const OPTIONS_NAV_ITEMS = [
  'Grading Periods',
  'Grade Levels',
  'Class Periods',
  'Grade Scales',
  'Grading Standards',
  'Assignment Categories',
  'Assignment Statuses',
  'Assessment Categories',
  'Behavior Log Options',
  'Student Profile Options',
  'Preferences'
];

export default function TeacherOptionsWorkspace({
  initialSection = 'Grading Periods',
  teacherUsername = 'mrwoo',
  tenantId = 'mrwoo'
}) {
  const [selectedSection, setSelectedSection] = useState(
    OPTIONS_NAV_ITEMS.includes(initialSection) ? initialSection : 'Grading Periods'
  );

  useEffect(() => {
    if (initialSection && OPTIONS_NAV_ITEMS.includes(initialSection)) {
      setSelectedSection(initialSection);
    }
  }, [initialSection]);

  const renderSection = () => {
    switch (selectedSection) {
      case 'Grading Periods':
        return <GradingPeriodsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Grade Levels':
        return <GradeLevelsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Class Periods':
        return <ClassPeriodsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Grade Scales':
        return <GradeScalesTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Grading Standards':
        return <GradingStandardsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Assignment Categories':
        return <AssignmentCategoriesTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Assignment Statuses':
        return <AssignmentStatusesTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Assessment Categories':
        return <AssessmentCategoriesTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Behavior Log Options':
        return <BehaviorLogOptionsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Student Profile Options':
        return <StudentProfileOptionsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      case 'Preferences':
        return <PreferencesTab teacherUsername={teacherUsername} tenantId={tenantId} />;
      default:
        return <GradingPeriodsTab teacherUsername={teacherUsername} tenantId={tenantId} />;
    }
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        minHeight: 'calc(100vh - 140px)',
        backgroundColor: '#FAF8F6'
      }}
    >
      <aside
        style={{
          backgroundColor: '#374151',
          color: '#F3F4F6',
          paddingTop: '10px',
          borderRight: '1px solid #1F2933'
        }}
      >
        {OPTIONS_NAV_ITEMS.map((item) => {
          const isActive = selectedSection === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setSelectedSection(item)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '12px 18px',
                border: 'none',
                borderLeft: isActive ? '4px solid #F26D3D' : '4px solid transparent',
                backgroundColor: isActive ? '#4B5563' : 'transparent',
                color: isActive ? '#FFFFFF' : '#E5E7EB',
                fontWeight: isActive ? '600' : '400',
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'block'
              }}
            >
              {item}
            </button>
          );
        })}
      </aside>

      <section style={{ padding: '24px 32px' }}>{renderSection()}</section>
    </div>
  );
}