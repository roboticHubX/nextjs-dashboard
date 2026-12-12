'use client';

import type { Flash } from '@/app/lib/flash';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import clsx from 'clsx';
import { useEffect, useState } from 'react';

const AUTO_DISMISS_MS = 4000;

/** Shows a flash message once. Render it with key={flash.id}. */
export default function FlashToast({ flash }: { flash: Flash }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Clear the cookie so the message isn't shown again on refresh.
    // Name must match FLASH_COOKIE in app/lib/flash.ts.
    document.cookie = 'flash=; Max-Age=0; path=/';
    const timer = setTimeout(() => setVisible(false), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  const isSuccess = flash.type === 'success';
  const Icon = isSuccess ? CheckCircleIcon : ExclamationCircleIcon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={clsx(
        'fixed right-4 top-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-lg border bg-white p-4 shadow-lg',
        isSuccess ? 'border-green-200' : 'border-red-200',
      )}
    >
      <Icon
        className={clsx(
          'h-5 w-5 shrink-0',
          isSuccess ? 'text-green-500' : 'text-red-500',
        )}
      />
      <p className="flex-1 text-sm text-gray-900">{flash.message}</p>
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        aria-label="Dismiss"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
