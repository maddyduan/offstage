// Demo-only auth gate. This is a UX guard, not security: no password is verified
// and there is no server session. Swap this module for real auth when a backend exists.

/**
 * Public demo mode.
 *
 * `true`  → the app opens straight into the workspace, no login screen.
 *           Used for the build shared with external reviewers who only need
 *           to look around.
 * `false` → restore the demo gate: every business route redirects to /login.
 *
 * The gate stays in the codebase so switching back is a one-line change.
 * Real authentication still has to replace this module.
 */
export const PUBLIC_DEMO = true;

const KEY = 'offstage.auth';

export function isAuthenticated(): boolean {
  if (PUBLIC_DEMO) return true;
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function signIn(): void {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage unavailable */ }
}

export function signOut(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}
