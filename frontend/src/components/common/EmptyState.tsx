import React from 'react';

interface EmptyStateProps {
  title?: string;
  message?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'No Data Found',
  message = 'There is currently no data to display.',
}) => (
  <div className="text-center py-12 px-4">
    <h2 className="text-[#26332D] mb-1.5 text-base font-semibold">{title}</h2>
    <p className="text-[#4A5B53] text-sm">{message}</p>
  </div>
);

export default EmptyState;
