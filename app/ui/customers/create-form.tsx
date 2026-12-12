'use client';

import { createCustomer } from '@/app/lib/actions';
import CustomerForm from '@/app/ui/customers/customer-form';

export default function Form() {
  return (
    <CustomerForm
      action={createCustomer}
      description="Add a new customer and attach their profile picture."
      submitLabel="Create Customer"
      pendingLabel="Creating…"
    />
  );
}
