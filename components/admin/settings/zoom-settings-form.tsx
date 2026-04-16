"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { saveZoomSettings } from "@/lib/api/admin-settings/settings";

export default function ZoomSettingsForm() {
  const [link, setLink] = useState("");

  return (
    <div>
      <h3 className="text-lg font-semibold">Global Zoom Link</h3>

      <input
        value={link}
        onChange={(e) => setLink(e.target.value)}
        className="mt-2 w-full border p-2 rounded-lg"
        placeholder="https://zoom.us/j/xxxx"
      />

      <Button
        className="mt-3"
        onClick={async () => {
          await saveZoomSettings({ globalZoomLink: link });
          alert("Saved");
        }}
      >
        Simpan
      </Button>
    </div>
  );
}