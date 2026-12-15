import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * V2 form fields (`.in` / `.lbl` on the client's boards): 46 px tall, 10 px
 * radius, #C9C9D0 border, white fill, visible uppercase label above. Ink
 * border + red ring on focus. Labels are visible by default, as drawn;
 * `showLabel={false}` keeps an accessible name without showing it.
 */

const FIELD =
  "w-full min-h-[46px] rounded-field border border-field-line bg-white px-3.5 py-2.5 text-[15px] " +
  "text-ink placeholder:text-[#8A8A94] transition-[border-color,box-shadow] duration-150 " +
  "focus:border-ink focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60 " +
  "aria-[invalid=true]:border-danger";

interface LabelProps {
  /** Accessible name. Rendered visually hidden unless `showLabel`. */
  label: string;
  showLabel?: boolean;
  hint?: ReactNode;
  error?: string | null;
}

function FieldShell({
  id,
  label,
  showLabel = true,
  hint,
  error,
  children,
}: LabelProps & { id: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label
        htmlFor={id}
        className={
          showLabel
            ? "text-[12px] font-semibold uppercase tracking-[.06em] text-text"
            : "sr-only"
        }
      >
        {label}
      </label>
      {children}
      {hint ? <p className="m-0 text-[12px] text-muted">{hint}</p> : null}
      {error ? (
        <p className="m-0 text-[13px] font-medium text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = LabelProps &
  Omit<ComponentPropsWithoutRef<"input">, "className" | "id"> & {
    id: string;
    className?: string;
  };

export function Input({
  id,
  label,
  showLabel,
  hint,
  error,
  className,
  ...rest
}: InputProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      showLabel={showLabel}
      hint={hint}
      error={error}
    >
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        className={cn(FIELD, error && "border-accent", className)}
        {...rest}
      />
    </FieldShell>
  );
}

type SelectProps = LabelProps &
  Omit<ComponentPropsWithoutRef<"select">, "className" | "id"> & {
    id: string;
    className?: string;
  };

export function Select({
  id,
  label,
  showLabel,
  hint,
  error,
  className,
  children,
  ...rest
}: SelectProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      showLabel={showLabel}
      hint={hint}
      error={error}
    >
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        className={cn(FIELD, "cursor-pointer", error && "border-accent", className)}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  );
}

type TextareaProps = LabelProps &
  Omit<ComponentPropsWithoutRef<"textarea">, "className" | "id"> & {
    id: string;
    className?: string;
  };

export function Textarea({
  id,
  label,
  showLabel,
  hint,
  error,
  className,
  rows = 3,
  ...rest
}: TextareaProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      showLabel={showLabel}
      hint={hint}
      error={error}
    >
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={cn(FIELD, "resize-y", error && "border-accent", className)}
        {...rest}
      />
    </FieldShell>
  );
}

/**
 * Honeypot. Humans leave it empty; bots fill every field.
 *
 * Deliberately NOT `type="hidden"` — bots skip those. Positioned off-screen
 * and removed from the accessibility tree instead.
 */
export function Honeypot({ name = "company" }: { name?: string }) {
  return (
    <input
      type="text"
      name={name}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="absolute -left-[9999px] h-px w-px opacity-0"
    />
  );
}
