'use client';

import { updateCustomer } from '@/app/lib/actions';
import { CustomerForm as CustomerFormValues } from '@/app/lib/definitions';
import CustomerForm from '@/app/ui/customers/customer-form';

export default function EditCustomerForm({
  customer,
}: {
  customer: CustomerFormValues;
}) {
  const updateCustomerWithId = updateCustomer.bind(null, customer.id);

  return (
    <CustomerForm
      action={updateCustomerWithId}
      customer={customer}
      description="Update this customer's details or replace their profile picture."
      submitLabel="Save Changes"
      pendingLabel="Saving…"
    />
  );
}
