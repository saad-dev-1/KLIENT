import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App.jsx';
import './index.css';
import api from './api/axios';
import { listenForErrors } from './utils/reportErrors';

// Crashes in the browser are emailed to the owner (live build only).
listenForErrors((report) => api.post('/client-errors', report));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <App />
            <Toaster
              position="bottom-right"
              gutter={10}
              containerStyle={{ bottom: 20, right: 20 }}
              toastOptions={{
                duration: 3500,
                className:
                  '!rounded-xl !px-4 !py-3 !text-sm !font-semibold !max-w-sm !bg-white !text-slate-800 !border !border-slate-200 !shadow-xl !shadow-slate-900/10 dark:!bg-[#18181B] dark:!text-slate-100 dark:!border-white/10 dark:!shadow-black/40',
                success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
                error: { iconTheme: { primary: '#f43f5e', secondary: '#fff' }, duration: 5000 },
              }}
            />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
);