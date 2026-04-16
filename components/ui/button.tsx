import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "default"
  | "secondary"
  | "soft"
  | "ghost"
  | "danger";

type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

function getVariantClass(variant: ButtonVariant = "default") {
  switch (variant) {
    case "secondary":
      return "border border-[var(--border)] bg-white text-[var(--foreground)] shadow-[0_10px_24px_rgba(15,23,42,0.05)] hover:bg-[var(--muted-2)]";
    case "soft":
      return "bg-[rgba(37,134,154,0.08)] text-[var(--brand-primary-strong)] hover:bg-[rgba(37,134,154,0.14)]";
    case "ghost":
      return "bg-transparent text-[var(--foreground)] hover:bg-[var(--muted)]";
    case "danger":
      return "bg-red-600 text-white shadow-[0_10px_24px_rgba(220,38,38,0.18)] hover:bg-red-700";
    case "default":
    default:
      return "bg-[var(--brand-primary-strong)] text-white shadow-[0_10px_24px_rgba(37,134,154,0.18)] hover:bg-[var(--brand-primary-strong)]/95";
  }
}

function getSizeClass(size: ButtonSize = "default") {
  switch (size) {
    case "sm":
      return "h-9 rounded-[14px] px-3.5 text-[13px]";
    case "lg":
      return "h-12 rounded-[18px] px-6 text-[15px]";
    case "icon":
      return "h-10 w-10 rounded-[14px] p-0";
    case "default":
    default:
      return "h-11 rounded-[16px] px-5";
  }
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      asChild = false,
      fullWidth = false,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(37,134,154,0.22)] disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0",
          getVariantClass(variant),
          getSizeClass(size),
          fullWidth && "w-full",
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { Button };