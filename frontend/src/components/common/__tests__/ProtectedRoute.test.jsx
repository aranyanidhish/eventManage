import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';

// ---------------------------------------------------------------------------
// Mock useAuth so we control the auth state for each test.
// ---------------------------------------------------------------------------
vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../../../context/AuthContext';

// ---------------------------------------------------------------------------
// Helper to render ProtectedRoute inside a real MemoryRouter so that
// <Navigate> can resolve to the /login route we define.
// ---------------------------------------------------------------------------
function renderRoute({ isAuthenticated, isAdmin, loading = false, adminOnly = false }) {
  useAuth.mockReturnValue({ isAuthenticated, isAdmin, loading });

  return render(
    <MemoryRouter initialEntries={['/protected']}>
      <Routes>
        <Route path="/login" element={<div>Login Page</div>} />
        <Route
          path="/protected"
          element={
            <ProtectedRoute adminOnly={adminOnly}>
              <div>Protected Content</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('ProtectedRoute', () => {
  // ---- redirects to /login when not authenticated ----
  it('redirects to /login when not authenticated', () => {
    renderRoute({ isAuthenticated: false, isAdmin: false });
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  // ---- renders children when authenticated ----
  it('renders children when authenticated', () => {
    renderRoute({ isAuthenticated: true, isAdmin: false });
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });

  // ---- shows Access Denied for non-admin on adminOnly route ----
  it('shows Access Denied for non-admin user on adminOnly route', () => {
    renderRoute({ isAuthenticated: true, isAdmin: false, adminOnly: true });
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  // ---- renders children for admin on adminOnly route ----
  it('renders children for admin user on adminOnly route', () => {
    renderRoute({ isAuthenticated: true, isAdmin: true, adminOnly: true });
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(screen.queryByText('Access Denied')).not.toBeInTheDocument();
  });

  // ---- shows loading spinner while auth state is resolving ----
  it('renders loading spinner when loading is true', () => {
    renderRoute({ isAuthenticated: false, isAdmin: false, loading: true });
    // The spinner div has animate-spin class; Protected Content must not appear.
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });
});
