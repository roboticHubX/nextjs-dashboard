'use client';

import type { DeleteState } from '@/app/lib/actions';
import {
  ExclamationTriangleIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { useActionState, useId, useRef } from 'react';

interface ConfirmDeleteProps {
  /** Server action bound to the record id, e.g. deleteInvoice.bind(null, id). */
  action: (state: DeleteState) => Promise<DeleteState>;
  /** Dialog heading, e.g. "Delete invoice?". */
  title: string;
  /** What will be deleted; shown under the heading. */
  description: React.ReactNode;
  /** Screen-reader label for the trash button, e.g. "Delete Amy Burns". */
  label: string;
}

/** Trash button that opens a confirmation dialog before running the action. */
export default function ConfirmDelete({
  action,
  title,
  description,
  label,
}: ConfirmDeleteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const initialState: DeleteState = { message: null };
  const [state, formAction, isPending] = useActionState(action, initialState);

  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-md border p-2 hover:bg-gray-100"
      >
        <span className="sr-only">{label}</span>
        <TrashIcon className="w-5" />
      </button>

      {/* Native <dialog>: focus trap, Esc to close and backdrop for free. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => isPending && e.preventDefault()}
        onClick={(e) => {
          // Close when clicking the backdrop (the dialog element itself).
          if (e.target === e.currentTarget && !isPending) close();
        }}
        // whitespace-normal: the dialog usually lives inside a
        // `whitespace-nowrap` table cell and would otherwise inherit it.
        className="w-[calc(100%-2rem)] max-w-md overflow-hidden whitespace-normal break-words rounded-lg p-0 text-left text-base font-normal text-gray-900 shadow-xl backdrop:bg-gray-900/50"
      >
        <div className="flex gap-4 p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
          </div>
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-gray-900">
              {title}
            </h2>
            <p className="mt-2 text-sm text-gray-500">{description}</p>
            {state.message && (
              <p
                className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-600"
                aria-live="polite"
              >
                {state.message}
              </p>
            )}
          </div>
        </div>

        <form
          action={formAction}
          className="flex justify-end gap-3 bg-gray-50 px-6 py-4"
        >
          <button
            type="button"
            onClick={close}
            disabled={isPending}
            autoFocus
            className="flex h-10 items-center rounded-lg bg-white px-4 text-sm font-medium text-gray-700 ring-1 ring-gray-300 transition-colors hover:bg-gray-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="flex h-10 items-center rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? 'Deleting…' : 'Delete'}
          </button>
        </form>
      </dialog>
    </>
  );
}
