'use client';

import { deleteInvoice } from '@/app/lib/actions';
import { formatCurrency } from '@/app/lib/utils';
import ConfirmDelete from '@/app/ui/confirm-delete';

export function DeleteInvoice({
  id,
  customerName,
  amount,
}: {
  id: string;
  customerName: string;
  /** Amount in cents, as stored in the database. */
  amount: number;
}) {
  return (
    <ConfirmDelete
      action={deleteInvoice.bind(null, id)}
      title="Delete invoice?"
      label={`Delete invoice for ${customerName}`}
      description={
        <>
          The{' '}
          <span className="font-medium text-gray-900">
            {formatCurrency(amount)}
          </span>{' '}
          invoice for{' '}
          <span className="font-medium text-gray-900">{customerName}</span>{' '}
          will be permanently deleted. This can&apos;t be undone.
        </>
      }
    />
  );
}
