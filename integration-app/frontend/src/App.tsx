import React, { useState, lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import './index.css';

// Lazy load pages for code splitting
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const MappingSheetPage = lazy(() => import('./pages/MappingSheetPage').then(m => ({ default: m.MappingSheetPage })));
const RunLogsPage = lazy(() => import('./pages/RunLogsPage').then(m => ({ default: m.RunLogsPage })));
const EmailHistoryPage = lazy(() => import('./pages/EmailHistoryPage').then(m => ({ default: m.EmailHistoryPage || m.default })));
const SchedulingConfigurationPage = lazy(() => import('./pages/SchedulingConfigurationPage').then(m => ({ default: m.SchedulingConfigurationPage || m.default })));
const EmailTemplatePage = lazy(() => import('./pages/EmailTemplatePage').then(m => ({ default: m.EmailTemplatePage || m.default })));

// Prefetch modules to preload chunks
const prefetchPage = (pageModule: any) => {
  pageModule();
};

// Loading fallback component - minimal UI for fast perception
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="inline-block w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-500 mt-3 text-sm">Loading...</p>
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppContent />
    </BrowserRouter>
  );
}

function AppContent() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

  const handleLogin = (newToken: string) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  // Preload all page chunks when token is available
  useEffect(() => {
    if (token) {
      // Prefetch all page modules
      const timer = setTimeout(() => {
        prefetchPage(() => import('./pages/SettingsPage'));
        prefetchPage(() => import('./pages/MappingSheetPage'));
        prefetchPage(() => import('./pages/RunLogsPage'));
        prefetchPage(() => import('./pages/EmailHistoryPage'));
        prefetchPage(() => import('./pages/SchedulingConfigurationPage'));
        prefetchPage(() => import('./pages/EmailTemplatePage'));
      }, 100); // Small delay to avoid blocking initial render
      
      return () => clearTimeout(timer);
    }
  }, [token]);

  if (!token) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <Layout onLogout={handleLogout}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/settings" element={<SettingsPage token={token} />} />
          <Route path="/mapping" element={<MappingSheetPage token={token} />} />
          <Route path="/logs" element={<RunLogsPage token={token} />} />
          <Route path="/emails" element={<EmailHistoryPage token={token} />} />
          <Route path="/scheduler" element={<SchedulingConfigurationPage token={token} />} />
          <Route path="/email-templates" element={<EmailTemplatePage />} />
          <Route path="/" element={<Navigate to="/settings" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

interface LayoutProps {
  onLogout: () => void;
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ onLogout, children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  // Prefetch pages on hover
  const handleNavHover = (pageModule: () => Promise<any>) => {
    prefetchPage(pageModule);
  };

  const navItems = [
    { path: '/settings', label: 'Settings' },
    { path: '/mapping', label: 'Mapping Sheet' },
    { path: '/logs', label: 'Run Logs' },
    { path: '/emails', label: 'Email History' },
    { path: '/scheduler', label: 'Scheduling' },
    { path: '/email-templates', label: 'Email Templates' },
  ];

  return (
    <div className="min-h-screen bg-white flex">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-border flex flex-col">
        {/* Logo Section */}
        <div className="border-b border-border p-4 flex items-center gap-3 flex-shrink-0">
          <div className="inline-flex items-center justify-center w-10 h-10 bg-red-600 rounded-lg">
            <span className="text-white font-bold text-lg">M</span>
          </div>
          <h1 className="text-lg font-bold text-text">Mapping</h1>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              onMouseEnter={() => handleNavHover(() => 
                item.path === '/settings' ? import('./pages/SettingsPage')
                : item.path === '/mapping' ? import('./pages/MappingSheetPage')
                : item.path === '/logs' ? import('./pages/RunLogsPage')
                : item.path === '/emails' ? import('./pages/EmailHistoryPage')
                : item.path === '/scheduler' ? import('./pages/SchedulingConfigurationPage')
                : import('./pages/EmailTemplatePage')
              )}
              onTouchStart={() => handleNavHover(() => 
                item.path === '/settings' ? import('./pages/SettingsPage')
                : item.path === '/mapping' ? import('./pages/MappingSheetPage')
                : item.path === '/logs' ? import('./pages/RunLogsPage')
                : item.path === '/emails' ? import('./pages/EmailHistoryPage')
                : item.path === '/scheduler' ? import('./pages/SchedulingConfigurationPage')
                : import('./pages/EmailTemplatePage')
              )}
              className={`w-full flex items-center px-4 py-3 rounded-lg transition font-medium ${
                isActive(item.path)
                  ? 'bg-red-600 text-white'
                  : 'text-text hover:bg-gray-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="border-t border-border p-4 flex-shrink-0">
          <button
            onClick={onLogout}
            className="w-full px-4 py-3 rounded-lg bg-gray-100 text-text hover:bg-gray-200 transition font-medium"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col ml-64">
        {/* Top Header Bar */}
        <div className="border-b border-border px-6 py-4 bg-white flex-shrink-0">
          <h2 className="text-2xl font-bold text-text">
            {location.pathname === '/settings' && 'Settings'}
            {location.pathname === '/mapping' && 'Mapping Sheet'}
            {location.pathname === '/logs' && 'Run Logs'}
            {location.pathname === '/emails' && ' Email History'}
            {location.pathname === '/scheduler' && 'Scheduling Configuration'}
            {location.pathname === '/email-templates' && 'Email Templates'}
          </h2>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

export default App;
