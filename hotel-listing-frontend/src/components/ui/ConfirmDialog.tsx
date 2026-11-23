import type { ReactNode } from "react";

interface ConfirmDialogProps {
  isOpen: boolean;
  message: ReactNode; // text, or JSX for richer content
  isPending?: boolean; // true while the request is running
  confirmLabel?: string;
  pendingLabel?: string;
  confirmClassName?: string; // colour of the confirm button
  onConfirm: () => void;
  onCancel: () => void;
}

// Reusable confirmation popup (delete hotel, confirm booking).
// The parent controls it with isOpen and decides what Confirm / Cancel do.
export default function ConfirmDialog({
  isOpen,
  message,
  isPending = false,
  confirmLabel = "Delete",
  pendingLabel = "Deleting...",
  confirmClassName = "bg-red-600 hover:bg-red-700",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="text-neutral-800">{message}</div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isPending}
            className="rounded-full border border-neutral-300 px-4 py-2 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className={`rounded-full px-4 py-2 text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${confirmClassName}`}
          >
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
