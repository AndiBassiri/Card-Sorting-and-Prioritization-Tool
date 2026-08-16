/**
 * Researcher authentication.
 *
 * Uses a single shared password compared against a SHA-256 hash stored in
 * the VITE_RESEARCHER_PASSWORD_HASH environment variable.
 *
 * The authenticated state is persisted in sessionStorage so it survives
 * page refreshes but ends when the browser tab is closed.
 */

const SESSION_KEY = 'cardsorting_researcher_auth'

/**
 * Hash a plaintext password using the Web Crypto API (SHA-256).
 */
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Attempt to log in with the given password.
 * Returns true if the password matches, false otherwise.
 */
export async function login(password: string): Promise<boolean> {
  const expectedHash = import.meta.env.VITE_RESEARCHER_PASSWORD_HASH as string | undefined

  if (!expectedHash) {
    console.warn(
      '[auth] VITE_RESEARCHER_PASSWORD_HASH is not set. ' +
      'Researcher login will always fail.'
    )
    return false
  }

  const hash = await hashPassword(password)
  if (hash === expectedHash.toLowerCase()) {
    sessionStorage.setItem(SESSION_KEY, 'true')
    return true
  }
  return false
}

/**
 * Clear the researcher session.
 */
export function logout(): void {
  sessionStorage.removeItem(SESSION_KEY)
}

/**
 * Returns true if the researcher is currently authenticated.
 */
export function isAuthenticated(): boolean {
  return sessionStorage.getItem(SESSION_KEY) === 'true'
}
