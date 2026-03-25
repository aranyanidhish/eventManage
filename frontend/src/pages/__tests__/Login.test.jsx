import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Login from '../Login';

// ---------------------------------------------------------------------------
// Mock react-hot-toast so it doesn't need a <Toaster> in the tree.
// ---------------------------------------------------------------------------
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

// ---------------------------------------------------------------------------
// Mock useAuth.
// ---------------------------------------------------------------------------
vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../../context/AuthContext';

// ---------------------------------------------------------------------------
// Helper: render Login inside a router with a /dashboard sentinel route so we
// can verify redirects.
// ---------------------------------------------------------------------------
function renderLogin({ isAuthenticated = false, login = vi.fn() } = {}) {
  useAuth.mockReturnValue({ isAuthenticated, login });

  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        <Route path="/register" element={<div>Register Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('Login page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ---- renders login form with email and password fields ----
  it('renders login form with email and password fields', () => {
    renderLogin();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  // ---- shows error message on failed login ----
  it('shows error message when login rejects with a server error', async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockRejectedValueOnce({
      response: { data: { detail: 'Invalid credentials' } },
    });

    renderLogin({ login });

    await user.type(screen.getByLabelText(/email/i), 'bad@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
    );
  });

  it('shows fallback error message when response has no detail or message', async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockRejectedValueOnce(new Error('Network Error'));

    renderLogin({ login });

    await user.type(screen.getByLabelText(/email/i), 'bad@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
    );
  });

  // ---- calls login function on form submit ----
  it('calls the login function with email and password on submit', async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockResolvedValueOnce({ email: 'u@test.com', role: 'user' });

    renderLogin({ login });

    await user.type(screen.getByLabelText(/email/i), 'u@test.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith('u@test.com', 'secret123')
    );
  });

  // ---- redirects when already authenticated ----
  it('redirects to /dashboard when user is already authenticated', () => {
    renderLogin({ isAuthenticated: true });
    expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  });
});
