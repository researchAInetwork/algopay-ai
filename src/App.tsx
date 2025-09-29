import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { Layout } from './components/layout/Layout';

// Pages
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { KYC } from './pages/onboarding/KYC';
import { Dashboard } from './pages/Dashboard';
import { SendMoney } from './pages/SendMoney';
import { TransactionHistory } from './pages/TransactionHistory';
import { Profile } from './pages/Profile';
import { ExchangeRates } from './pages/ExchangeRates';
import { AIAssistant } from './pages/ai/AIAssistant';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

// Public Route Component
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return isAuthenticated ? <Navigate to="/dashboard" /> : <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Layout showBottomNav={false}>
              <Login />
            </Layout>
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Layout showBottomNav={false}>
              <Register />
            </Layout>
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/kyc"
        element={
          <ProtectedRoute>
            <Layout showBottomNav={false}>
              <KYC />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout>
              <Dashboard />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/send"
        element={
          <ProtectedRoute>
            <Layout>
              <SendMoney />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <Layout>
              <TransactionHistory />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <Profile />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/rates"
        element={
          <ProtectedRoute>
            <Layout>
              <ExchangeRates />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-assistant"
        element={
          <ProtectedRoute>
            <Layout>
              <AIAssistant />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/add-funds"
        element={
          <ProtectedRoute>
            <Layout>
              <div className="max-w-lg mx-auto px-4 py-6">
                <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-4">Add Funds</h1>
                <p className="text-neutral-600 dark:text-neutral-400">Add funds functionality coming soon...</p>
              </div>
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute>
            <Layout>
              <div className="max-w-lg mx-auto px-4 py-6">
                <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-4">Analytics</h1>
                <p className="text-neutral-600 dark:text-neutral-400">Analytics functionality coming soon...</p>
              </div>
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Catch-all Routes */}
      <Route path="/" element={<Navigate to="/dashboard" />} />
      <Route path="/scan" element={<Navigate to="/dashboard" />} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;