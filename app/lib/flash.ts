import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';

/**
 * One-time "flash" messages that survive a redirect: a server action sets one,
 * the next page render reads it, and the client toast clears the cookie.
 */
export type Flash = {
  id: string;
  type: 'success' | 'error';
  message: string;
};

// Keep in sync with app/ui/flash-toast.tsx, which clears it in the browser.
export const FLASH_COOKIE = 'flash';

export async function setFlash(
  message: string,
  type: Flash['type'] = 'success',
): Promise<void> {
  const flash: Flash = { id: randomUUID(), type, message };
  (await cookies()).set(FLASH_COOKIE, JSON.stringify(flash), {
    path: '/',
    maxAge: 60, // only needs to outlive the redirect
    sameSite: 'lax',
  });
}

export async function getFlash(): Promise<Flash | null> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const flash = JSON.parse(raw) as Flash;
    return typeof flash?.message === 'string' ? flash : null;
  } catch {
    return null;
  }
}
