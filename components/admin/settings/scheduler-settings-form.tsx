"use client";

import { Button } from "@/components/ui/button";

export default function SchedulerSettingsForm() {
  return (
    <div>
      <h3 className="text-lg font-semibold">Scheduler Generator</h3>

      <p className="text-sm text-gray-500">
        Generate jadwal kelas otomatis 7 hari ke depan
      </p>

      <Button
        className="mt-3"
        onClick={async () => {
          await fetch("/api/admin/scheduler/generate", {
            method: "POST",
          });
          alert("Schedule generated");
        }}
      >
        Generate Jadwal
      </Button>
    </div>
  );
}