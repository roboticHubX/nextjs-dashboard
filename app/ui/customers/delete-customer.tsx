'use client';

import { deleteCustomer } from '@/app/lib/actions';
import ConfirmDelete from '@/app/ui/confirm-delete';

export function DeleteCustomer({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmDelete
      action={deleteCustomer.bind(null, id)}
      title="Delete customer?"
      label={`Delete ${name}`}
      description={
        <>
          <span className="font-medium text-gray-900">{name}</span> and their
          profile photo will be permanently deleted. This can&apos;t be undone.
        </>
      }
    />
  );
}
