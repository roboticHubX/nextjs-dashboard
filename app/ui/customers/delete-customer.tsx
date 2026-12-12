'use client';

import { deleteCustomer, DeleteCustomerState } from '@/app/lib/actions';
import {
  ExclamationTriangleIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { useActionState, useRef } from 'react';

export function DeleteCustomer({ id, name }: { id: string; name: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const initialState: DeleteCustomerState = { message: null };
  const [state, formAction, isPending] = useActionState(
    deleteCustomer.bind(null, id),
    initialState,
  );

  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-md border p-2 hover:bg-gray-100"
      >
        <span className="sr-only">Delete {name}</span>
        <TrashIcon className="w-5" />
      </button>

      {/* Native <dialog>: focus trap, Esc to close and backdrop for free. */}
      <dialog
        ref={dialogRef}
        aria-labelledby={`delete-${id}-title`}
        onCancel={(e) => isPending && e.preventDefault()}
        onClick={(e) => {
          // Close when clicking the backdrop (the dialog element itself).
          if (e.target === e.currentTarget && !isPending) close();
        }}
        // whitespace-normal: the dialog lives inside a `whitespace-nowrap`
        // table cell and would otherwise inherit no-wrap text (and scroll).
        className="w-[calc(100%-2rem)] max-w-md overflow-hidden whitespace-normal break-words rounded-lg p-0 text-left shadow-xl backdrop:bg-gray-900/50"
      >
        <div className="flex gap-4 p-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
            <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
          </div>
          <div className="min-w-0">
            <h2
              id={`delete-${id}-title`}
              className="text-base font-semibold text-gray-900"
            >
              Delete customer?
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              <span className="font-medium text-gray-900">{name}</span> and
              their profile photo will be permanently deleted. This can&apos;t
              be undone.
            </p>
            {state.message && (
              <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-600" aria-live="polite">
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
