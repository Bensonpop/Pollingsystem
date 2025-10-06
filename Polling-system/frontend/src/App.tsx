import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { PollsDashboard } from './pages/PollsDashboard';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true, // Enable refetch on window focus for real-time updates
      retry: 1,
      staleTime: 30 * 1000, // Reduced to 30 seconds for more frequent updates
      refetchInterval: 60 * 1000, // Auto-refetch every minute for active queries
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/polls"
              element={
                <ProtectedRoute>
                  <PollsDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="/" element={<Navigate to="/polls" replace />} />
            <Route path="*" element={<Navigate to="/polls" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
