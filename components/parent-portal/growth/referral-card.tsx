"use client";

import { useState } from "react";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";

export function ReferralCard({
  studentId,
  parentNameDefault = "",
  onSubmit,
}: {
  studentId: string;
  parentNameDefault?: string;
  onSubmit?: (payload: {
    studentId: string;
    parentName: string;
    referredName: string;
    referredPhone?: string;
    referredProgramInterest?: string;
    notes?: string;
  }) => Promise<void>;
}) {
  const [parentName, setParentName] = useState(parentNameDefault);
  const [referredName, setReferredName] = useState("");
  const [referredPhone, setReferredPhone] = useState("");
  const [referredProgramInterest, setReferredProgramInterest] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!parentName.trim() || !referredName.trim()) {
      return;
    }

    try {
      setIsSubmitting(true);

      await onSubmit?.({
        studentId,
        parentName,
        referredName,
        referredPhone,
        referredProgramInterest,
        notes,
      });

      setReferredName("");
      setReferredPhone("");
      setReferredProgramInterest("");
      setNotes("");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Referral"
        title="Ajak Teman / Kerabat"
        description="Growth engine AEEN memudahkan orang tua mereferensikan calon peserta baru."
      />
      <PremiumCardBody className="space-y-3">
        <input
          className="h-11 w-full rounded-xl border px-3"
          value={parentName}
          onChange={(e) => setParentName(e.target.value)}
          placeholder="Nama orang tua"
        />
        <input
          className="h-11 w-full rounded-xl border px-3"
          value={referredName}
          onChange={(e) => setReferredName(e.target.value)}
          placeholder="Nama yang direferensikan"
        />
        <input
          className="h-11 w-full rounded-xl border px-3"
          value={referredPhone}
          onChange={(e) => setReferredPhone(e.target.value)}
          placeholder="No. WhatsApp"
        />
        <input
          className="h-11 w-full rounded-xl border px-3"
          value={referredProgramInterest}
          onChange={(e) => setReferredProgramInterest(e.target.value)}
          placeholder="Minat program (opsional)"
        />
        <textarea
          className="min-h-[100px] w-full rounded-xl border px-3 py-3"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Catatan tambahan"
        />
        <Button onClick={() => void handleSubmit()} disabled={isSubmitting}>
          {isSubmitting ? "Mengirim..." : "Kirim Referral"}
        </Button>
      </PremiumCardBody>
    </PremiumCard>
  );
}