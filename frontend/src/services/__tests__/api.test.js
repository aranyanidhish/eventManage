import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import axios from 'axios';

// ---------------------------------------------------------------------------
// We import the default export (the axios instance) and the named exports.
// Because Vite/Vitest uses ESM we need a fresh import each time – we rely on
// the module cache being stable within a test file.
// ---------------------------------------------------------------------------
import api from '../api';

// ---------------------------------------------------------------------------
// Helpers to run interceptors manually without making real HTTP calls.
// ---------------------------------------------------------------------------

/**
 * Run the first request interceptor's fulfilled handler against a fake config.
 */
async function runRequestInterceptor(config = {}) {
  // Axios stores interceptors in an internal manager.  We reach in and call
  // the handler directly so we never need a live server.
  const handlers = api.interceptors.request.handlers;
  // handlers is an array of { fulfilled, rejected } objects.
  const fulfilled = handlers[0]?.fulfilled;
  return fulfilled ? fulfilled(config) : config;
}

/**
 * Run the first response interceptor's rejected handler against a fake error.
 */
async function runResponseErrorInterceptor(error) {
  const handlers = api.interceptors.response.handlers;
  const rejected = handlers[0]?.rejected;
  if (rejected) {
    return rejected(error);
  }
  return Promise.reject(error);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('API service', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // ---- axios instance has correct baseURL ----
  it('axios instance has correct baseURL of /api/v1', () => {
    expect(api.defaults.baseURL).toBe('/api/v1');
  });

  // ---- request interceptor adds auth header when token exists ----
  it('request interceptor adds Authorization header when token exists', async () => {
    localStorage.setItem('token', 'my-jwt-token');
    const config = { headers: {} };
    const result = await runRequestInterceptor(config);
    expect(result.headers.Authorization).toBe('Bearer my-jwt-token');
  });

  // ---- request interceptor does NOT add auth header when no token ----
  it('request interceptor does not add Authorization header when no token', async () => {
    const config = { headers: {} };
    const result = await runRequestInterceptor(config);
    expect(result.headers.Authorization).toBeUndefined();
  });

  // ---- 401 response clears tokens for non-auth endpoints ----
  it('401 response clears tokens for a non-auth endpoint', async () => {
    localStorage.setItem('token', 'tok');
    localStorage.setItem('refreshToken', 'ref');

    const error = {
      response: { status: 401 },
      config: { url: '/api/v1/events' },
    };

    await expect(runResponseErrorInterceptor(error)).rejects.toEqual(error);

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
  });

  // ---- 401 response does NOT clear tokens for auth endpoints ----
  it('401 response does NOT clear tokens for /auth/login endpoint', async () => {
    localStorage.setItem('token', 'tok');
    localStorage.setItem('refreshToken', 'ref');

    const error = {
      response: { status: 401 },
      config: { url: '/api/v1/auth/login' },
    };

    await expect(runResponseErrorInterceptor(error)).rejects.toEqual(error);

    expect(localStorage.getItem('token')).toBe('tok');
    expect(localStorage.getItem('refreshToken')).toBe('ref');
  });

  it('401 response does NOT clear tokens for /auth/register endpoint', async () => {
    localStorage.setItem('token', 'tok');
    localStorage.setItem('refreshToken', 'ref');

    const error = {
      response: { status: 401 },
      config: { url: '/api/v1/auth/register' },
    };

    await expect(runResponseErrorInterceptor(error)).rejects.toEqual(error);

    expect(localStorage.getItem('token')).toBe('tok');
    expect(localStorage.getItem('refreshToken')).toBe('ref');
  });

  // ---- non-401 errors pass through unchanged ----
  it('non-401 errors are rejected without clearing tokens', async () => {
    localStorage.setItem('token', 'tok');

    const error = {
      response: { status: 500 },
      config: { url: '/api/v1/events' },
    };

    await expect(runResponseErrorInterceptor(error)).rejects.toEqual(error);
    expect(localStorage.getItem('token')).toBe('tok');
  });
});
