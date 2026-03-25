import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';

// ---------------------------------------------------------------------------
// Mock the entire api module so no real HTTP calls are made.
// ---------------------------------------------------------------------------
vi.mock('../../services/api', () => ({
  authAPI: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

import { authAPI } from '../../services/api';

// ---------------------------------------------------------------------------
// Helper: a tiny consumer component that surfaces context values.
// ---------------------------------------------------------------------------
function Consumer() {
  const ctx = useAuth();
  return (
    <div>
      <span data-testid="authenticated">{String(ctx.isAuthenticated)}</span>
      <span data-testid="loading">{String(ctx.loading)}</span>
      <span data-testid="user">{ctx.user ? ctx.user.email : 'null'}</span>
      <span data-testid="isAdmin">{String(ctx.isAdmin)}</span>
      <button onClick={() => ctx.login('a@b.com', 'pass')}>Login</button>
      <button onClick={() => ctx.logout()}>Logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('AuthContext / AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // ---- renders children ----
  it('renders children', async () => {
    // No token → getMe is not called; loading resolves to false quickly.
    renderWithProvider();
    // The Consumer component (a child) must be present in the DOM.
    expect(screen.getByTestId('authenticated')).toBeInTheDocument();
  });

  // ---- provides initial state ----
  it('provides initial state: not authenticated, loading starts true then becomes false', async () => {
    // No token in localStorage, so loadUser immediately sets loading false.
    renderWithProvider();

    // Wait for the async loadUser to finish.
    await waitFor(() =>
      expect(screen.getByTestId('loading').textContent).toBe('false')
    );

    expect(screen.getByTestId('authenticated').textContent).toBe('false');
    expect(screen.getByTestId('user').textContent).toBe('null');
  });

  // ---- login sets user and stores tokens ----
  it('login sets user and stores token in localStorage', async () => {
    const mockUser = { email: 'a@b.com', role: 'user' };
    authAPI.getMe.mockResolvedValueOnce({ data: { data: null } });
    authAPI.login.mockResolvedValueOnce({
      data: {
        data: {
          user: mockUser,
          access_token: 'tok-access',
          refresh_token: 'tok-refresh',
        },
      },
    });

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('loading').textContent).toBe('false')
    );

    await act(async () => {
      screen.getByText('Login').click();
    });

    await waitFor(() =>
      expect(screen.getByTestId('user').textContent).toBe('a@b.com')
    );

    expect(screen.getByTestId('authenticated').textContent).toBe('true');
    expect(localStorage.getItem('token')).toBe('tok-access');
    expect(localStorage.getItem('refreshToken')).toBe('tok-refresh');
  });

  // ---- logout clears user and tokens ----
  it('logout clears user and removes tokens from localStorage', async () => {
    // Pre-seed localStorage so loadUser fires getMe.
    localStorage.setItem('token', 'existing-token');
    const mockUser = { email: 'a@b.com', role: 'user' };
    authAPI.getMe.mockResolvedValueOnce({ data: { data: mockUser } });

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('user').textContent).toBe('a@b.com')
    );

    act(() => {
      screen.getByText('Logout').click();
    });

    await waitFor(() =>
      expect(screen.getByTestId('authenticated').textContent).toBe('false')
    );

    expect(screen.getByTestId('user').textContent).toBe('null');
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  // ---- isAdmin returns true for admin / super_admin roles ----
  it('isAdmin is true when user role is admin', async () => {
    localStorage.setItem('token', 'tok');
    authAPI.getMe.mockResolvedValueOnce({
      data: { data: { email: 'admin@b.com', role: 'admin' } },
    });

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('isAdmin').textContent).toBe('true')
    );
  });

  it('isAdmin is true when user role is super_admin', async () => {
    localStorage.setItem('token', 'tok');
    authAPI.getMe.mockResolvedValueOnce({
      data: { data: { email: 'super@b.com', role: 'super_admin' } },
    });

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('isAdmin').textContent).toBe('true')
    );
  });

  it('isAdmin is false when user role is user', async () => {
    localStorage.setItem('token', 'tok');
    authAPI.getMe.mockResolvedValueOnce({
      data: { data: { email: 'user@b.com', role: 'user' } },
    });

    renderWithProvider();
    await waitFor(() =>
      expect(screen.getByTestId('loading').textContent).toBe('false')
    );
    expect(screen.getByTestId('isAdmin').textContent).toBe('false');
  });
});
