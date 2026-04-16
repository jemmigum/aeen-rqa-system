"use client";

import { useMemo, useState } from "react";
import type {
  AutomationChannel,
  AutomationPriority,
  AutomationRule,
} from "@/types/automation";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { Button } from "@/components/ui/button";

const CHANNEL_OPTIONS: AutomationChannel[] = ["dashboard", "wa", "email"];
const PRIORITY_OPTIONS: AutomationPriority[] = ["low", "medium", "high", "critical"];

export function AutomationRuleCard({
  items,
  updatingRuleId,
  onToggle,
  onSaveSettings,
}: {
  items: AutomationRule[];
  updatingRuleId?: string;
  onToggle?: (item: AutomationRule) => void;
  onSaveSettings?: (params: {
    id: string;
    priority: AutomationPriority;
    channels: AutomationChannel[];
  }) => void;
}) {
  const initialConfig = useMemo(() => {
    return Object.fromEntries(
      items.map((item) => [
        item.id,
        {
          priority: item.priority,
          channels: item.channels,
        },
      ])
    );
  }, [items]);

  const [configMap, setConfigMap] = useState<
    Record<
      string,
      {
        priority: AutomationPriority;
        channels: AutomationChannel[];
      }
    >
  >(initialConfig);

  function ensureConfig(id: string, fallback: AutomationRule) {
    return (
      configMap[id] || {
        priority: fallback.priority,
        channels: fallback.channels,
      }
    );
  }

  function toggleChannel(id: string, channel: AutomationChannel, fallback: AutomationRule) {
    const current = ensureConfig(id, fallback);
    const exists = current.channels.includes(channel);

    const nextChannels = exists
      ? current.channels.filter((item) => item !== channel)
      : [...current.channels, channel];

    setConfigMap((prev) => ({
      ...prev,
      [id]: {
        ...current,
        channels: nextChannels.length > 0 ? nextChannels : ["dashboard"],
      },
    }));
  }

  function changePriority(id: string, priority: AutomationPriority, fallback: AutomationRule) {
    const current = ensureConfig(id, fallback);

    setConfigMap((prev) => ({
      ...prev,
      [id]: {
        ...current,
        priority,
      },
    }));
  }

  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Rules"
        title="Automation Rules"
        description="Rule yang menentukan aksi otomatis mana yang boleh berjalan."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada automation rules.
          </p>
        ) : (
          items.map((item) => {
            const config = ensureConfig(item.id, item);

            return (
              <div
                key={item.id}
                className="rounded-[20px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                      {item.description}
                    </p>
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      Rule type: {item.type}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <StatusPill value={config.priority} />
                    <StatusPill value={item.isEnabled ? "enabled" : "disabled"} />
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[var(--muted-foreground)]">
                      Priority
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PRIORITY_OPTIONS.map((priority) => (
                        <button
                          key={`${item.id}-${priority}`}
                          type="button"
                          onClick={() => changePriority(item.id, priority, item)}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                            config.priority === priority
                              ? "border-[var(--brand-primary,#25869a)] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary,#25869a)]"
                              : "border-[var(--border)] bg-white text-[var(--foreground)]"
                          }`}
                        >
                          {priority}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-[var(--muted-foreground)]">
                      Channels
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {CHANNEL_OPTIONS.map((channel) => {
                        const active = config.channels.includes(channel);

                        return (
                          <button
                            key={`${item.id}-${channel}`}
                            type="button"
                            onClick={() => toggleChannel(item.id, channel, item)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                              active
                                ? "border-[var(--brand-primary,#25869a)] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary,#25869a)]"
                                : "border-[var(--border)] bg-white text-[var(--foreground)]"
                            }`}
                          >
                            {channel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={item.isEnabled ? "secondary" : "default"}
                    disabled={updatingRuleId === item.id}
                    onClick={() => onToggle?.(item)}
                  >
                    {updatingRuleId === item.id
                      ? "Memproses..."
                      : item.isEnabled
                      ? "Disable Rule"
                      : "Enable Rule"}
                  </Button>

                  <Button
                    type="button"
                    disabled={updatingRuleId === item.id}
                    onClick={() =>
                      onSaveSettings?.({
                        id: item.id,
                        priority: config.priority,
                        channels: config.channels,
                      })
                    }
                  >
                    {updatingRuleId === item.id ? "Menyimpan..." : "Simpan Setting"}
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}