'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Field } from '@/components/ui/Field';
import { ImagePicker } from '@/components/ui/ImagePicker';
import { PageSpinner } from '@/components/ui/Spinner';
import { useMeta } from '@/hooks/useMeta';
import { api, errorMessage } from '@/lib/api';
import { applyServerErrors } from '@/lib/formErrors';
import type { Product } from '@/lib/types';
import { SIZES } from '@/lib/validation';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  description: z.string().trim().max(500).optional(),
  price: z
    .number({ message: 'Enter a price' })
    .int('Whole numbers only')
    .min(1, 'Price must be at least 1')
    .max(1_000_000),
  colors: z.string().trim().min(1, 'Add at least one colour, e.g. white, black'),
  sizes: z.array(z.enum(SIZES)).min(1, 'Select at least one size'),
  isActive: z.boolean().optional(),
});
type Values = z.infer<typeof schema>;

export function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: meta } = useMeta();
  const [image, setImage] = useState<File | null>(null);
  const [imageError, setImageError] = useState<string>();

  const existing = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => (await api.get<Product>(`/products/${productId}`)).data,
    enabled: !!productId,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { sizes: [], isActive: true },
  });

  const selectedSizes = watch('sizes') ?? [];

  useEffect(() => {
    const p = existing.data;
    if (p) {
      reset({
        name: p.name,
        description: p.description ?? '',
        price: p.price,
        colors: p.colors.join(', '),
        sizes: p.sizes as Values['sizes'],
        isActive: p.isActive,
      });
    }
  }, [existing.data, reset]);

  const toggleSize = (s: (typeof SIZES)[number]) => {
    const next = selectedSizes.includes(s)
      ? selectedSizes.filter((item) => item !== s)
      : [...selectedSizes, s];
    setValue('sizes', next, { shouldValidate: true });
  };

  const onSubmit = async (v: Values) => {
    if (!productId && !image) return setImageError('Choose a product image');
    const form = new FormData();
    form.append('name', v.name);
    if (v.description) form.append('description', v.description);
    form.append('price', String(v.price));
    v.colors
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .forEach((c) => form.append('colors', c));
    v.sizes.forEach((s) => form.append('sizes', s));
    if (productId) form.append('isActive', String(v.isActive ?? true));
    if (image) form.append('image', image);

    try {
      await api.upload(
        productId ? `/products/${productId}` : '/products',
        form,
        productId ? 'PATCH' : 'POST',
      );
      toast.success(productId ? 'Product updated' : 'Product added to storefront');
      qc.invalidateQueries({ queryKey: ['seller-products'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
      router.push('/seller/products');
    } catch (err) {
      if (!applyServerErrors(err, setError)) toast.error(errorMessage(err));
    }
  };

  if (productId && existing.isPending) return <PageSpinner />;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="max-w-2xl space-y-5 rounded-box border border-base-300 bg-base-100 p-6 sm:p-7"
      noValidate
    >
      <ImagePicker
        label="Product photo"
        maxMb={meta?.maxUploadMb ?? 4}
        currentUrl={existing.data?.image.url}
        error={imageError}
        onChange={(f) => {
          setImage(f);
          setImageError(undefined);
        }}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" required error={errors.name?.message}>
          <input className="input w-full" placeholder="e.g. Heavyweight Graphic Tee" {...register('name')} />
        </Field>
        <Field label="Price (৳ BDT)" required error={errors.price?.message}>
          <input
            type="number"
            min={1}
            className="input w-full font-mono tabular-nums"
            {...register('price', { valueAsNumber: true })}
          />
        </Field>
      </div>

      <Field
        label="Available colours"
        required
        error={errors.colors?.message}
        hint="Separate with commas, e.g. white, black, olive"
      >
        <input className="input w-full" {...register('colors')} />
      </Field>

      <div>
        <span className="mb-2 block text-[13px] font-medium text-base-content/85">
          Available sizes <span className="text-primary">*</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const checked = selectedSizes.includes(s);
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSize(s)}
                aria-pressed={checked}
                className={`h-9 min-w-12 rounded-[6px] border px-3 font-mono text-xs font-semibold transition ${
                  checked
                    ? 'border-neutral bg-neutral text-neutral-content'
                    : 'border-base-300 bg-base-100 text-base-content hover:border-base-content/40'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
        {errors.sizes?.message && (
          <span role="alert" className="mt-1.5 block text-xs font-medium text-error">
            {errors.sizes.message}
          </span>
        )}
      </div>

      <Field label="Description" error={errors.description?.message}>
        <textarea
          className="textarea w-full"
          rows={3}
          maxLength={500}
          placeholder="Fabric GSM, print method, fit details…"
          {...register('description')}
        />
      </Field>

      {productId && (
        <label className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-base-300 bg-[#FAF8F4] px-4 py-3 text-sm">
          <input type="checkbox" className="toggle toggle-success toggle-sm" {...register('isActive')} />
          <span className="font-medium text-base-content">Visible in public storefront</span>
        </label>
      )}

      <div className="flex items-center gap-2.5 border-t border-base-300 pt-5">
        <button className="btn btn-primary btn-sm h-10 px-5" disabled={isSubmitting}>
          {isSubmitting && <span className="loading loading-spinner loading-xs" />}
          {productId ? 'Save changes' : 'Publish product'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm h-10"
          onClick={() => router.push('/seller/products')}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
