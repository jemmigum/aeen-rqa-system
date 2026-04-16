"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { AutomationKpiGrid } from "@/components/admin/automation/automation-kpi-grid";
import { AutomationRuleCard } from "@/components/admin/automation/automation-rule-card";
import { AutomationLogCard } from "@/components/admin/automation/automation-log-card";
import { AutomationQueueCard } from "@/components/admin/automation/automation-queue-card";
import {
  cancelAutomationQueueApi,
  getAutomationLogsApi,
  getAutomationOverviewApi,
  getAutomationQueueApi,
  getAutomationRulesApi,
  retryAutomationQueueApi,
  runAutomationEngineApi,
  updateAutomationRuleApi,
} from "@/lib/api/automation";
import type {
  AutomationChannel,
  AutomationLogItem,
  AutomationOverview,
  AutomationPriority,
  AutomationQueueItem,
  AutomationRule,
} from "@/types/automation";

export default function AutomationCenterPage() {
  const [overview, setOverview] = useState<AutomationOverview | null>(null);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [logs, setLogs] = useState<AutomationLogItem[]>([]);
  const [queue, setQueue] = useState<AutomationQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [isDryRunning, setIsDryRunning] = useState(false);
  const [updatingRuleId, setUpdatingRuleId] = useState("");
  const [actingQueueId, setActingQueueId] = useState("");
  const [error, setError] = useState("");

  async function loadAutomationCenter() {
    try {
      setIsLoading(true);
      setError("");

      const [overviewResponse, rulesResponse, logsResponse, queueResponse] =
        await Promise.all([
          getAutomationOverviewApi(),
          getAutomationRulesApi(),
          getAutomationLogsApi(),
          getAutomationQueueApi(),
        ]);

      setOverview(overviewResponse.overview);
      setRules(rulesResponse.rules);
      setLogs(logsResponse.logs);
      setQueue(queueResponse.queue);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat automation center"
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRunAutomation(dryRun = false) {
    try {
      setError("");

      if (dryRun) {
        setIsDryRunning(true);
      } else {
        setIsRunning(true);
      }

      await runAutomationEngineApi(dryRun);
      await loadAutomationCenter();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menjalankan automation engine"
      );
    } finally {
      setIsRunning(false);
      setIsDryRunning(false);
    }
  }

  async function handleToggleRule(item: AutomationRule) {
    try {
      setUpdatingRuleId(item.id);
      setError("");

      await updateAutomationRuleApi({
        id: item.id,
        isEnabled: !item.isEnabled,
      });

      await loadAutomationCenter();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui rule"
      );
    } finally {
      setUpdatingRuleId("");
    }
  }

  async function handleSaveRuleSettings(params: {
    id: string;
    priority: AutomationPriority;
    channels: AutomationChannel[];
  }) {
    try {
      setUpdatingRuleId(params.id);
      setError("");

      await updateAutomationRuleApi(params);
      await loadAutomationCenter();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan setting rule"
      );
    } finally {
      setUpdatingRuleId("");
    }
  }

  async function handleRetryQueue(item: AutomationQueueItem) {
    try {
      setActingQueueId(item.id);
      setError("");

      await retryAutomationQueueApi(item.id);
      await loadAutomationCenter();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal retry automation queue"
      );
    } finally {
      setActingQueueId("");
    }
  }

  async function handleCancelQueue(item: AutomationQueueItem) {
    try {
      setActingQueueId(item.id);
      setError("");

      await cancelAutomationQueueApi(item.id);
      await loadAutomationCenter();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal cancel automation queue"
      );
    } finally {
      setActingQueueId("");
    }
  }

  useEffect(() => {
    void loadAutomationCenter();
  }, []);

  return (
    <DashboardShell>
      <Topbar
        title="Automation Center"
        subtitle="Mesin automasi untuk unpaid invoice, missing report, dan student risk."
      />

      {isLoading ? (
        <LoadingState title="Memuat automation center" />
      ) : error || !overview ? (
        <ErrorState
          title="Gagal memuat automation center"
          description={error || "Data overview tidak tersedia."}
          onAction={() => void loadAutomationCenter()}
        />
      ) : (
        <>
          <AutomationKpiGrid overview={overview} />

          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              onClick={() => void handleRunAutomation(false)}
              disabled={isRunning || isDryRunning}
            >
              {isRunning ? "Menjalankan..." : "Run Automation Engine"}
            </Button>

            <Button
              variant="secondary"
              onClick={() => void handleRunAutomation(true)}
              disabled={isRunning || isDryRunning}
            >
              {isDryRunning ? "Dry Run..." : "Dry Run"}
            </Button>

            <Button variant="secondary" onClick={() => void loadAutomationCenter()}>
              Refresh
            </Button>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]">
            <AutomationRuleCard
              items={rules}
              updatingRuleId={updatingRuleId}
              onToggle={handleToggleRule}
              onSaveSettings={handleSaveRuleSettings}
            />
            <AutomationQueueCard
              items={queue.slice(0, 12)}
              actingQueueId={actingQueueId}
              onRetry={handleRetryQueue}
              onCancel={handleCancelQueue}
            />
          </div>

          <div className="mt-5">
            <AutomationLogCard items={logs.slice(0, 12)} />
          </div>
        </>
      )}
    </DashboardShell>
  );
}