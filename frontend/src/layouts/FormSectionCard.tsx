import React from 'react';

interface Props {
  title: string;
  children: React.ReactNode;
}

export const FormSectionCard: React.FC<Props> = ({ title, children }) => {
  return (
    <div className="form-section-card w-full">
      <div className="p-6">
        <h2 className="form-section-title">{title}</h2>
        <div className="space-y-6">
          {children}
        </div>
      </div>
    </div>
  );
};