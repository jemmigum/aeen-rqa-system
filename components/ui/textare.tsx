import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[110px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] shadow-[0_6px_18px_rgba(15,23,42,0.04)] outline-none transition-all duration-200 placeholder:text-[var(--muted-foreground)] focus:border-[rgba(37,134,154,0.35)] focus:ring-4 focus:ring-[rgba(37,134,154,0.08)] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
          className,
        )}
        {...props}
      />
    );
  },
);

Textarea.displayName = "Textarea";

export { Textarea };