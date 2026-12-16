'use client';
import { ImagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ImagePickerProps {
  label: string;
  accept?: string;
  currentUrl?: string;
  maxMb: number;
  onChange: (file: File | null) => void;
  error?: string;
}

export function ImagePicker({
  label,
  accept = 'image/png,image/jpeg,image/webp',
  currentUrl,
  maxMb,
  onChange,
  error,
}: ImagePickerProps) {
  const [preview, setPreview] = useState<string | undefined>(currentUrl);
  const [fileName, setFileName] = useState<string | undefined>();
  const [localError, setLocalError] = useState<string>();

  useEffect(() => {
    setPreview(currentUrl);
  }, [currentUrl]);

  useEffect(
    () => () => {
      if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const isPdf = accept.includes('pdf');
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-base-content/85">{label}</span>
      <label className="group flex cursor-pointer items-center gap-4 rounded-box border border-dashed border-[#CFC8BB] bg-[#FAF8F4] p-3.5 transition hover:border-primary hover:bg-base-100">
        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-base-300 bg-base-200 text-base-content/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? (
            <img src={preview} alt="Preview" className="size-full object-cover" />
          ) : (
            <ImagePlus size={22} />
          )}
        </div>
        <div className="min-w-0 text-sm">
          <p className="truncate font-semibold text-base-content group-hover:text-primary">
            {fileName ?? 'Click to upload file'}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-base-content/55">
            {isPdf ? 'PNG, JPG, WEBP or PDF' : 'PNG, JPG or WEBP'} · Max {maxMb} MB
          </p>
        </div>
        <input
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            setLocalError(undefined);
            if (file && file.size > maxMb * 1024 * 1024) {
              setLocalError(`File is larger than ${maxMb} MB`);
              e.target.value = '';
              setFileName(undefined);
              onChange(null);
              return;
            }
            setFileName(file?.name);
            onChange(file);
            setPreview(
              file ? (file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined) : currentUrl,
            );
          }}
        />
      </label>
      {(localError || error) && (
        <span role="alert" className="mt-1.5 block text-xs font-medium text-error">
          {localError ?? error}
        </span>
      )}
    </div>
  );
}
