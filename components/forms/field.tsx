"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type BaseFieldProps = {
  label: string;
  placeholder?: string;
  helper?: string;
  error?: string;
  disabled?: boolean;
  name?: string;
  id?: string;
  rightSlot?: React.ReactNode;
  className?: string;
};

type FieldProps = BaseFieldProps & {
  value?: string;
  onChange?: (value: string) => void;
  type?: React.HTMLInputTypeAttribute;
  autoComplete?: string;
  inputClassName?: string;
};

type TextareaFieldProps = BaseFieldProps & {
  value?: string;
  onChange?: (value: string) => void;
  rows?: number;
  textareaClassName?: string;
};

function makeInputId(label: string, name?: string, id?: string) {
  return (
    id ||
    name ||
    label
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  helper,
  error,
  disabled,
  type = "text",
  name,
  id,
  autoComplete,
  rightSlot,
  className,
  inputClassName,
}: FieldProps) {
  const inputId = makeInputId(label, name, id);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium text-[var(--foreground)]"
        >
          {label}
        </label>

        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>

      <Input
        id={inputId}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={cn(
          error ? "border-red-300 focus-visible:ring-red-200" : "",
          inputClassName
        )}
      />

      {error ? (
        <p className="text-[12px] leading-5 text-red-600">{error}</p>
      ) : helper ? (
        <p className="text-[12px] leading-5 text-[var(--muted-foreground)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export function TextareaField({
  label,
  value,
  onChange,
  placeholder,
  helper,
  error,
  disabled,
  name,
  id,
  rightSlot,
  className,
  rows = 4,
  textareaClassName,
}: TextareaFieldProps) {
  const inputId = makeInputId(label, name, id);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium text-[var(--foreground)]"
        >
          {label}
        </label>

        {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
      </div>

      <textarea
        id={inputId}
        name={name}
        value={value ?? ""}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={cn(
          "flex min-h-[112px] w-full rounded-[14px] border border-[var(--border)] bg-white px-3 py-2.5 text-[14px] text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted-foreground)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[rgba(37,134,154,0.12)] disabled:cursor-not-allowed disabled:opacity-60",
          error ? "border-red-300 focus:ring-red-100" : "",
          textareaClassName
        )}
      />

      {error ? (
        <p className="text-[12px] leading-5 text-red-600">{error}</p>
      ) : helper ? (
        <p className="text-[12px] leading-5 text-[var(--muted-foreground)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}