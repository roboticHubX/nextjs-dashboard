'use server';
import { signIn } from '@/auth';
import { AuthError } from 'next-auth';
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import postgres from "postgres";
import { z } from 'zod';
import { setFlash } from '@/app/lib/flash';
import { formatCurrency } from '@/app/lib/utils';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const sql = postgres(process.env.POSTGRES_URL!, { ssl: process.env.NODE_ENV === 'production' ? 'require' : false, });

const FormSchema = z.object({
  id: z.string(),
  customerId: z.string({
    invalid_type_error: 'Please select a customer.',
  }),
  amount: z.coerce.number().gt(0, { message: 'Please enter an amount greater than $0.' }),
  status: z.enum(['paid', 'unpaid', 'pending'], { invalid_type_error: 'Please select an invoice status.', }),
  date: z.string(),
});

const UserFormSchema = z.object({
  id: z.string(),
  customerId: z.string({
    invalid_type_error: 'Please select a customer.',
  }),
  name: z.string().min(1, { message: 'Please enter a name.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  phone: z.string().regex(/^\+?[\d\s\-\(\)]+$/, { message: 'Please enter a valid phone number.' }),
  // Accept a site path (e.g. /customers/amy-burns.png) or an absolute http(s) URL.
  image_url: z
    .string()
    .regex(/^(\/[^\s]+|https?:\/\/[^\s]+)$/, {
      message: 'Please enter an image path (e.g. /customers/name.png) or a valid URL.',
    }),
  date: z.string(),
});

const CreateInvoice = FormSchema.omit({ id: true, date: true });
const UpdateInvoice = FormSchema.omit({ id: true, date: true });

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const ProfileImage = z
  .instanceof(File, { message: 'Please attach a profile image.' })
  .refine((file) => file.size > 0, { message: 'Please attach a profile image.' })
  .refine((file) => file.type in IMAGE_EXTENSIONS, {
    message: 'Image must be a JPG, PNG, WEBP or GIF.',
  })
  .refine((file) => file.size <= MAX_IMAGE_SIZE, {
    message: 'Image must be 2 MB or smaller.',
  });

const CreateCustomer = UserFormSchema.omit({
  id: true,
  customerId: true,
  date: true,
  image_url: true,
}).extend({ image: ProfileImage });

// On edit the image is optional: an empty file input keeps the current one.
const UpdateCustomer = UserFormSchema.omit({
  id: true,
  customerId: true,
  date: true,
  image_url: true,
}).extend({
  image: z
    .instanceof(File)
    .optional()
    .transform((file) => (file && file.size > 0 ? file : undefined))
    .pipe(ProfileImage.optional()),
});

/**
 * Saves an uploaded profile image to public/customers and returns the
 * public path stored in customers.image_url (e.g. /customers/<uuid>.png).
 */
async function saveCustomerImage(file: File): Promise<string> {
  const dir = path.join(process.cwd(), 'public', 'customers');
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}.${IMAGE_EXTENSIONS[file.type]}`;
  await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
  return `/customers/${filename}`;
}

// Files written by saveCustomerImage: /customers/<uuid>.<ext>
const UPLOADED_IMAGE_PATTERN =
  /^\/customers\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif)$/;

async function deleteCustomerImage(imageUrl: string): Promise<void> {
  try {
    await unlink(path.join(process.cwd(), 'public', imageUrl));
  } catch {
    // Ignore: the file may already be gone.
  }
}

export type State = {
  errors?: {
    customerId?: string[];
    amount?: string[];
    status?: string[];
  };
  message?: string | null;
};

export type CustomerState = {
  errors?: {
    customerId?: string[];
    name?: string[];
    email?: string[];
    phone?: string[];
    image_url?: string[];
  };
  message?: string | null;
};

export async function createInvoice(prevState: State, formData: FormData) {
  // Validate form using Zod
  const validatedFields = CreateInvoice.safeParse({
    customerId: formData.get('customerId'),
    amount: formData.get('amount'),
    status: formData.get('status'),
  });

  // If form validation fails, return errors early. Otherwise, continue.
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Missing Fields. Failed to Create Invoice.',
    };
  }

  // Prepare data for insertion into the database
  const { customerId, amount, status } = validatedFields.data;
  const amountInCents = amount * 100;
  const date = new Date().toISOString().split('T')[0];

  // Insert data into the database
  try {
    await sql`
      INSERT INTO invoices (customer_id, amount, status, date)
      VALUES (${customerId}, ${amountInCents}, ${status}, ${date})
    `;
  } catch (error) {
    // If a database error occurs, return a more specific error.
    return {
      message: 'Database Error: Failed to Create Invoice.',
    };
  }

  // Revalidate the cache for the invoices page and redirect the user.
  await setFlash(`Invoice of ${formatCurrency(amountInCents)} was created.`);
  revalidatePath('/dashboard/invoices');
  redirect('/dashboard/invoices');
}

export async function updateInvoice(
  id: string,
  prevState: State,
  formData: FormData,
) {

  const validatedFields = UpdateInvoice.safeParse({
    customerId: formData.get('customerId'),
    amount: formData.get('amount'),
    status: formData.get('status'),
  });

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Missing Fields. Failed to Update Invoice.',
    };
  }

  const { customerId, amount, status } = validatedFields.data;
  const amountInCents = amount * 100;

  try {
      await sql`
    UPDATE invoices
    SET customer_id = ${customerId}, amount = ${amountInCents}, status = ${status}
    WHERE id = ${id}
  `;
  } catch (error) {
    // We'll also log the error to the console for now
    console.error(error);
    return {
      message: 'Database Error: Failed to Update Invoice.',
    };
  }

  await setFlash(`Invoice of ${formatCurrency(amountInCents)} was updated.`);
  revalidatePath('/dashboard/invoices');
  redirect('/dashboard/invoices');
}

export async function createCustomer(
  prevState: CustomerState,
  formData: FormData,
): Promise<CustomerState> {
  // Validate form using Zod
  const validatedFields = CreateCustomer.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    image: formData.get('image'),
  });

  // If form validation fails, return errors early. Otherwise, continue.
  if (!validatedFields.success) {
    const { image, ...fieldErrors } = validatedFields.error.flatten().fieldErrors;
    return {
      errors: { ...fieldErrors, image_url: image },
      message: 'Missing Fields. Failed to Create Customer.',
    };
  }

  const { name, email, phone, image } = validatedFields.data;

  // Save the uploaded file; its public path goes in the image_url column.
  let image_url: string;
  try {
    image_url = await saveCustomerImage(image);
  } catch (error) {
    console.error(error);
    return { message: 'Upload Error: Failed to save the profile image.' };
  }

  // Insert data into the database
  try {
    await sql`
      INSERT INTO customers (name, email, phone, image_url)
      VALUES (${name}, ${email}, ${phone}, ${image_url})
    `;
  } catch (error) {
    console.error(error);
    // Don't leave an orphaned image behind if the insert failed.
    await deleteCustomerImage(image_url);
    return {
      message: 'Database Error: Failed to Create Customer.',
    };
  }

  // Revalidate the cache for the customers page and redirect the user.
  await setFlash(`Customer "${name}" was created.`);
  revalidatePath('/dashboard/customers');
  redirect('/dashboard/customers');
}

export async function updateCustomer(
  id: string,
  prevState: CustomerState,
  formData: FormData,
): Promise<CustomerState> {
  const validatedFields = UpdateCustomer.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    image: formData.get('image') ?? undefined,
  });

  if (!validatedFields.success) {
    const { image, ...fieldErrors } = validatedFields.error.flatten().fieldErrors;
    return {
      errors: { ...fieldErrors, image_url: image },
      message: 'Missing Fields. Failed to Update Customer.',
    };
  }

  const { name, email, phone, image } = validatedFields.data;

  // Only save a file when a new photo was attached.
  let newImageUrl: string | undefined;
  if (image) {
    try {
      newImageUrl = await saveCustomerImage(image);
    } catch (error) {
      console.error(error);
      return { message: 'Upload Error: Failed to save the profile image.' };
    }
  }

  let oldImageUrl: string | undefined;
  try {
    if (newImageUrl) {
      const [current] = await sql<{ image_url: string }[]>`
        SELECT image_url FROM customers WHERE id = ${id}
      `;
      oldImageUrl = current?.image_url;
      await sql`
        UPDATE customers
        SET name = ${name}, email = ${email}, phone = ${phone}, image_url = ${newImageUrl}
        WHERE id = ${id}
      `;
    } else {
      await sql`
        UPDATE customers
        SET name = ${name}, email = ${email}, phone = ${phone}
        WHERE id = ${id}
      `;
    }
  } catch (error) {
    console.error(error);
    if (newImageUrl) await deleteCustomerImage(newImageUrl);
    return {
      message: 'Database Error: Failed to Update Customer.',
    };
  }

  // Remove the replaced photo, but only if it was one uploaded via this form
  // (the seed images in public/customers are tracked in git).
  if (oldImageUrl && UPLOADED_IMAGE_PATTERN.test(oldImageUrl)) {
    await deleteCustomerImage(oldImageUrl);
  }

  await setFlash(`Customer "${name}" was updated.`);
  revalidatePath('/dashboard/customers');
  revalidatePath(`/dashboard/customers/${id}/edit`);
  redirect('/dashboard/customers');
}

export async function deleteInvoice(
  id: string,
  prevState: DeleteState,
): Promise<DeleteState> {
  let deleted: { amount: number; name: string } | undefined;
  try {
    // Join customers so the success message can name who it was for.
    [deleted] = await sql<{ amount: number; name: string }[]>`
      DELETE FROM invoices
      USING customers
      WHERE invoices.id = ${id} AND customers.id = invoices.customer_id
      RETURNING invoices.amount, customers.name
    `;
  } catch (error) {
    console.error(error);
    return { message: 'Database Error: Failed to delete invoice.' };
  }

  if (!deleted) {
    return { message: 'This invoice no longer exists.' };
  }

  await setFlash(
    `Invoice of ${formatCurrency(deleted.amount)} for ${deleted.name} was deleted.`,
  );
  // No redirect: stay on the current page (keeps search and pagination).
  revalidatePath('/dashboard/invoices');
  return { message: null };
}

export async function deleteUser(id: string) {
  try {
     await sql`
    DELETE FROM users
    WHERE id = ${id}
  `;
  } catch (error) {
    // We'll also log the error to the console for now
    console.error(error);
    throw new Error('Database Error: Failed to Delete User.');
  }

  revalidatePath('/dashboard/users');
  redirect('/dashboard/users');
}

/** Result of a delete action, shown in the confirmation dialog on failure. */
export type DeleteState = {
  message: string | null;
};

export async function deleteCustomer(
  id: string,
  prevState: DeleteState,
): Promise<DeleteState> {
  let deleted: { name: string; image_url: string } | undefined;
  try {
    // RETURNING gives us the name and photo path in the same query.
    [deleted] = await sql<{ name: string; image_url: string }[]>`
      DELETE FROM customers
      WHERE id = ${id}
      RETURNING name, image_url
    `;
  } catch (error) {
    console.error(error);
    // 23503 = foreign_key_violation: the customer still has invoices.
    if ((error as { code?: string }).code === '23503') {
      return {
        message: 'This customer has invoices. Delete their invoices first.',
      };
    }
    return { message: 'Database Error: Failed to delete customer.' };
  }

  if (!deleted) {
    return { message: 'This customer no longer exists.' };
  }

  // Remove the profile photo only once the row is gone, and only if it was
  // uploaded via the form (seed images in public/customers are tracked in git).
  if (UPLOADED_IMAGE_PATTERN.test(deleted.image_url)) {
    await deleteCustomerImage(deleted.image_url);
  }

  await setFlash(`Customer "${deleted.name}" was deleted.`);
  // No redirect: stay on the current page (keeps search and pagination).
  revalidatePath('/dashboard/customers');
  return { message: null };
}

export async function authenticate(
  prevState: string | undefined,
  formData: FormData,
) {
  try {
    await signIn('credentials', formData);
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid credentials.';
        default:
          return 'Something went wrong.';
      }
    }
    throw error;
  }
}
