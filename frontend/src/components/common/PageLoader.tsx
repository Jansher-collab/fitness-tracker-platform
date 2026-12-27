import React from 'react';

export const PageLoader: React.FC = () => (
  <div role="status" aria-live="polite" className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
    <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#DDE7E2] border-t-[#159B65]" aria-hidden="true" />
    <span className="sr-only">Loading page content...</span>
  </div>
);

export default PageLoader;
