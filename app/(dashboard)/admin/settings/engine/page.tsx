"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function EngineControlPage() {
  const [log, setLog] = useState("");

  async function runScheduler() {
    const res = await fetch("/api/admin/engine/scheduler/run", {
      method: "POST",
    });
    const data = await res.json();

    setLog("Scheduler: " + JSON.stringify(data));
  }

  async function buildReminder() {
    const res = await fetch("/api/admin/engine/reminder/build", {
      method: "POST",
    });
    const data = await res.json();

    setLog("Build Reminder: " + JSON.stringify(data));
  }

  async function runReminder() {
    const res = await fetch("/api/admin/engine/reminder/run", {
      method: "POST",
    });
    const data = await res.json();

    setLog("Run Reminder: " + JSON.stringify(data));
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">ENGINE CONTROL</h1>

      <div className="flex gap-2">
        <Button onClick={runScheduler}>Run Scheduler</Button>
        <Button onClick={buildReminder}>Build Reminder</Button>
        <Button onClick={runReminder}>Run Reminder</Button>
      </div>

      <pre className="bg-black text-white p-4 rounded">{log}</pre>
    </div>
  );
}