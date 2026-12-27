import React, { lazy, Suspense } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/router';
import AppProviders from './app/providers/AppProviders';

const ChatbotWidget = lazy(() => import('./components/chatbot/ChatbotWidget'));

export const App: React.FC = () => {
  return (
    <AppProviders>
      <RouterProvider router={router} />
      <Suspense fallback={null}>
        <ChatbotWidget />
      </Suspense>
    </AppProviders>
  );
};

export default App;
