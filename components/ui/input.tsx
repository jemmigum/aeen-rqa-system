import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          [
            "flex h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-4",
            "text-sm text-[var(--foreground)] shadow-[0_6px_18px_rgba(15,23,42,0.04)]",
            "placeholder:text-[var(--muted-foreground)]",
            "outline-none transition-all duration-200",
            "focus:border-[rgba(37,134,154,0.35)] focus:ring-4 focus:ring-[rgba(37,134,154,0.08)]",
            "disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500",
          ].join(" "),
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";

export { Input };