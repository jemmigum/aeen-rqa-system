import type {
  HTMLAttributes,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

type PremiumTableProps = {
  headers: string[];
  children: ReactNode;
  className?: string;
  tableClassName?: string;
  headClassName?: string;
  bodyClassName?: string;
};

export function PremiumTable({
  headers,
  children,
  className,
  tableClassName,
  headClassName,
  bodyClassName,
}: PremiumTableProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[24px] border border-[var(--border)] bg-white",
        className
      )}
    >
      <table className={cn("min-w-full border-collapse", tableClassName)}>
        <thead className={cn("bg-[var(--muted-2)]", headClassName)}>
          <tr>
            {headers.map((header) => (
              <PremiumTableHeadCell key={header}>
                {header}
              </PremiumTableHeadCell>
            ))}
          </tr>
        </thead>

        <tbody className={bodyClassName}>{children}</tbody>
      </table>
    </div>
  );
}

type PremiumTableRowProps = HTMLAttributes<HTMLTableRowElement> & {
  children: ReactNode;
};

export function PremiumTableRow({
  children,
  className,
  ...props
}: PremiumTableRowProps) {
  return (
    <tr
      className={cn(
        "border-t border-[var(--border)] align-top transition-colors hover:bg-[var(--muted-2)]/60",
        className
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

type PremiumTableCellProps = TdHTMLAttributes<HTMLTableCellElement> & {
  children: ReactNode;
};

export function PremiumTableCell({
  children,
  className,
  ...props
}: PremiumTableCellProps) {
  return (
    <td
      className={cn(
        "px-4 py-4 text-[14px] leading-7 text-[var(--foreground)] sm:px-5",
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}

type PremiumTableHeadCellProps = ThHTMLAttributes<HTMLTableCellElement> & {
  children: ReactNode;
};

export function PremiumTableHeadCell({
  children,
  className,
  ...props
}: PremiumTableHeadCellProps) {
  return (
    <th
      className={cn(
        "px-4 py-4 text-left text-[13px] font-semibold leading-5 text-[var(--foreground)] sm:px-5",
        className
      )}
      {...props}
    >
      {children}
    </th>
  );
}