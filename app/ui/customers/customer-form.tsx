'use client';

import type { CustomerState } from '@/app/lib/actions';
import type { CustomerForm as CustomerFormValues } from '@/app/lib/definitions';
import { Button } from '@/app/ui/button';
import {
  ArrowUpTrayIcon,
  EnvelopeIcon,
  PhoneIcon,
  UserCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import clsx from 'clsx';
import Link from 'next/link';
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from 'react';

const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/gif';
const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // keep in sync with app/lib/actions.ts

interface FieldProps {
  id: 'name' | 'email' | 'phone';
  label: string;
  type: string;
  placeholder: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  errors?: string[];
  defaultValue?: string;
  onChange?: (value: string) => void;
}

function Field({
  id,
  label,
  type,
  placeholder,
  icon: Icon,
  errors,
  defaultValue,
  onChange,
}: FieldProps) {
  const hasError = !!errors?.length;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-gray-900">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={type}
          placeholder={placeholder}
          defaultValue={defaultValue}
          onChange={onChange && ((e) => onChange(e.target.value))}
          aria-invalid={hasError}
          aria-describedby={`${id}-error`}
          className={clsx(
            'peer block w-full rounded-md border bg-white py-2 pl-10 text-sm outline-2 placeholder:text-gray-400 transition-colors',
            hasError
              ? 'border-red-400 focus:outline-red-500'
              : 'border-gray-200 focus:outline-blue-500',
          )}
        />
        <Icon
          className={clsx(
            'pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2',
            hasError ? 'text-red-400' : 'text-gray-400 peer-focus:text-gray-900',
          )}
        />
      </div>
      <FieldErrors id={id} errors={errors} />
    </div>
  );
}

function FieldErrors({ id, errors }: { id: string; errors?: string[] }) {
  return (
    <div id={`${id}-error`} aria-live="polite" aria-atomic="true">
      {errors?.map((error) => (
        <p className="mt-2 text-sm text-red-500" key={error}>
          {error}
        </p>
      ))}
    </div>
  );
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface CustomerFormProps {
  /** Server action, e.g. createCustomer or updateCustomer.bind(null, id). */
  action: (state: CustomerState, formData: FormData) => Promise<CustomerState>;
  /** Existing customer when editing; omit when creating. */
  customer?: CustomerFormValues;
  submitLabel: string;
  pendingLabel: string;
  description: string;
}

export default function CustomerForm({
  action,
  customer,
  submitLabel,
  pendingLabel,
  description,
}: CustomerFormProps) {
  const initialState: CustomerState = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [name, setName] = useState(customer?.name ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tracks the live object URL so it can be freed on unmount.
  const previewUrlRef = useRef<string | null>(null);

  // Swap the local preview, freeing the previous object URL.
  function selectFile(next: File | null) {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = next ? URL.createObjectURL(next) : null;
    previewUrlRef.current = url;
    setFile(next);
    setPreviewUrl(url);
  }

  // Free the last preview URL when the form unmounts (e.g. after redirect).
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    if (selected && selected.size > MAX_IMAGE_SIZE) {
      setClientError('Image must be 2 MB or smaller.');
      selectFile(null);
      e.target.value = '';
      return;
    }
    setClientError(null);
    selectFile(selected);
  }

  function removeFile() {
    selectFile(null);
    setClientError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  // Submit manually so React doesn't reset the form (and drop the chosen
  // file) when the server returns validation errors.
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  const imageErrors = clientError ? [clientError] : state.errors?.image_url;
  const initials = getInitials(name);
  // A newly chosen file wins; otherwise show the customer's current photo.
  const avatarSrc = previewUrl ?? customer?.image_url ?? null;

  return (
    <form onSubmit={handleSubmit}>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 md:px-6">
          <h2 className="text-base font-semibold text-gray-900">Customer details</h2>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>

        <div className="grid gap-8 p-4 md:grid-cols-[220px_1fr] md:p-6">
          {/* Profile image */}
          <div className="flex flex-col items-center gap-4 text-center md:border-r md:border-gray-100 md:pr-6">
            <div
              className={clsx(
                'flex h-28 w-28 items-center justify-center overflow-hidden rounded-full shadow-sm ring-4',
                imageErrors?.length ? 'ring-red-100' : 'ring-white',
                avatarSrc ? 'bg-gray-100' : 'bg-gradient-to-br from-blue-500 to-blue-700',
              )}
            >
              {avatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarSrc}
                  alt={name ? `${name}'s profile picture` : 'Profile preview'}
                  className="h-full w-full object-cover"
                />
              ) : initials ? (
                <span className="text-3xl font-semibold text-white">{initials}</span>
              ) : (
                <UserCircleIcon className="h-16 w-16 text-white/80" />
              )}
            </div>

            <p className="max-w-full truncate font-medium text-gray-900">
              {name.trim() || 'New customer'}
            </p>

            <input
              ref={fileInputRef}
              id="image"
              name="image"
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              onChange={handleFileChange}
              aria-describedby="image-error"
              className="sr-only"
            />

            {file ? (
              <div className="flex w-full items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-left">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-gray-900">{file.name}</p>
                  <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={removeFile}
                  className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700"
                  aria-label="Remove image"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <label
              htmlFor="image"
              className={clsx(
                'flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-3 py-2 text-sm font-medium transition-colors',
                imageErrors?.length
                  ? 'border-red-300 text-red-600 hover:bg-red-50'
                  : 'border-gray-300 text-gray-700 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600',
              )}
            >
              <ArrowUpTrayIcon className="h-4 w-4" />
              {file || customer?.image_url ? 'Change photo' : 'Upload photo'}
            </label>
            <p className="text-xs text-gray-500">
              JPG, PNG, WEBP or GIF. Max 2 MB.
              {customer && !file && <> Leave empty to keep the current photo.</>}
            </p>
            <FieldErrors id="image" errors={imageErrors} />
          </div>

          {/* Details */}
          <div className="grid content-start gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                id="name"
                label="Full name"
                type="text"
                placeholder="e.g. Amy Burns"
                icon={UserCircleIcon}
                errors={state.errors?.name}
              defaultValue={customer?.name}
                onChange={setName}
              />
            </div>
            <Field
              id="email"
              label="Email"
              type="email"
              placeholder="name@example.com"
              icon={EnvelopeIcon}
              errors={state.errors?.email}
              defaultValue={customer?.email}
            />
            <Field
              id="phone"
              label="Phone number"
              type="tel"
              placeholder="+855 12 345 678"
              icon={PhoneIcon}
              errors={state.errors?.phone}
              defaultValue={customer?.phone}
            />
          </div>
        </div>


      </div>

      <div className="mt-6 flex justify-end gap-4">
        <Link
          href="/dashboard/customers"
          className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
        >
          Cancel
        </Link>
        <Button type="submit" disabled={isPending} aria-disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
