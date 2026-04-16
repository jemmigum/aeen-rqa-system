import { TriangleAlert } from "lucide-react";
import { DialogShell } from "@/components/dialogs/dialog-shell";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open = true,
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  onConfirm,
  onCancel,
}: {
  open?: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}) {
  return (
    <DialogShell
      open={open}
      title={title}
      description={description}
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4 rounded-[24px] bg-[var(--muted)] p-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <TriangleAlert className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium text-[var(--foreground)]">Periksa kembali aksi ini</p>
          <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
            Tindakan seperti hold siswa, regroup kelas, atau tandai invoice lunas
            sebaiknya dikonfirmasi lebih dulu agar tidak salah langkah.
          </p>
        </div>
      </div>
    </DialogShell>
  );
}