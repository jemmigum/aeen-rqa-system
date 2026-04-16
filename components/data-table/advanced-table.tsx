"use client";

import * as React from "react";
import { ArrowDownAZ, ArrowUpAZ, ArrowUpDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/states/empty-state";

export type AdvancedTableColumn<T> = {
  key: string;
  label: string;
  sortable?: boolean;
  className?: string;
  render: (row: T) => React.ReactNode;
};

type SortDirection = "asc" | "desc";

export function AdvancedTable<T>({
  columns,
  data,
  rowKey,
  selectable = true,
  selectedRowIds = [],
  onToggleRow,
  onToggleAll,
  allSelected = false,
  sortKey,
  sortDirection,
  onSort,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data akan tampil di sini setelah tersedia.",
}: {
  columns: AdvancedTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  selectable?: boolean;
  selectedRowIds?: string[];
  onToggleRow?: (id: string) => void;
  onToggleAll?: () => void;
  allSelected?: boolean;
  sortKey?: string;
  sortDirection?: SortDirection;
  onSort?: (key: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  return (
    <div className="overflow-hidden rounded-[26px] border border-[var(--border)] bg-white shadow-[0_18px_42px_rgba(15,23,42,0.06)]">
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead className="bg-[var(--muted-2)]">
            <tr className="border-b border-[var(--border)]">
              {selectable ? (
                <th className="w-[56px] px-4 py-4 text-left sm:px-5">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleAll}
                    className="h-4 w-4 rounded border-[var(--border)] accent-[var(--brand-primary)]"
                    aria-label="Pilih semua"
                  />
                </th>
              ) : null}

              {columns.map((column) => {
                const isActiveSort = sortKey === column.key;

                return (
                  <th
                    key={column.key}
                    className={cn(
                      "px-4 py-4 text-left text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)] sm:px-5",
                      column.className
                    )}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        onClick={() => onSort?.(column.key)}
                        className="inline-flex items-center gap-2 whitespace-nowrap text-left transition-colors hover:text-[var(--foreground)]"
                      >
                        <span>{column.label}</span>
                        {isActiveSort ? (
                          sortDirection === "desc" ? (
                            <ArrowDownAZ className="h-4 w-4 text-[var(--foreground)]" />
                          ) : (
                            <ArrowUpAZ className="h-4 w-4 text-[var(--foreground)]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-[var(--muted-foreground)]" />
                        )}
                      </button>
                    ) : (
                      <span>{column.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="p-6"
                >
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              data.map((row) => {
                const id = rowKey(row);
                const checked = selectedRowIds.includes(id);

                return (
                  <tr
                    key={id}
                    className="border-t border-[var(--border)] align-top transition-colors hover:bg-[var(--muted-2)]/60"
                  >
                    {selectable ? (
                      <td className="px-4 py-4 sm:px-5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleRow?.(id)}
                          className="mt-1 h-4 w-4 rounded border-[var(--border)] accent-[var(--brand-primary)]"
                          aria-label={`Pilih baris ${id}`}
                        />
                      </td>
                    ) : null}

                    {columns.map((column) => (
                      <td
                        key={`${id}-${column.key}`}
                        className={cn(
                          "px-4 py-4 text-[14px] leading-6 text-[var(--foreground)] sm:px-5",
                          column.className
                        )}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}