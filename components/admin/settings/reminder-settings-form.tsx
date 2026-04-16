"use client";

import { Button } from "@/components/ui/button";

export default function ReminderSettingsForm() {
  return (
    <div>
      <h3 className="text-lg font-semibold">Reminder Engine</h3>

      <div className="flex gap-2 mt-3">
        <Button
          onClick={async () => {
            await fetch("/api/admin/reminder/queue-build", {
              method: "POST",
            });
            alert("Queue built");
          }}
        >
          Build Queue
        </Button>

        <Button
          variant="secondary"
          onClick={async () => {
            await fetch("/api/admin/reminder/run", {
              method: "POST",
            });
            alert("Reminder sent");
          }}
        >
          Run Reminder
        </Button>
      </div>
    </div>
  );
}