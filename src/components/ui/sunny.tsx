import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonStyle = {
  tone?: "primary" | "secondary" | "audio" | "reward";
  play?: boolean;
};

const buttonTones = {
  primary: "ss-button-primary",
  secondary: "",
  audio: "ss-button-audio",
  reward: "ss-button-reward",
} satisfies Record<NonNullable<ButtonStyle["tone"]>, string>;

function buttonClassName({ tone = "primary", play }: ButtonStyle, className?: string) {
  return cn("ss-button", buttonTones[tone], play && "ss-button-play", className);
}

export function Button({ tone, play, className, type = "button", ...props }: ComponentProps<"button"> & ButtonStyle) {
  return <button type={type} className={buttonClassName({ tone, play }, className)} {...props} />;
}

export function ButtonLink({ tone, play, className, ...props }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link className={buttonClassName({ tone, play }, className)} {...props} />;
}

export function Panel({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("ss-panel", className)} {...props} />;
}

export function TextField({
  id, label, hint, error, className, ...props
}: ComponentProps<"input"> & { id: string; label: ReactNode; hint?: string; error?: string }) {
  const description = [props["aria-describedby"], hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-ink-strong">{label}</label>
      <input
        {...props}
        id={id}
        className={cn("ss-field", className)}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={description || undefined}
      />
      {hint && <p id={`${id}-hint`} className="text-sm text-ink-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-semibold text-danger-ink" role="alert">{error}</p>}
    </div>
  );
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>{label}</span><span className="tabular-nums text-ink-muted" aria-hidden="true">{value}/{max}</span>
      </div>
      <progress className="ss-progress" value={value} max={max} aria-label={label} />
    </div>
  );
}
