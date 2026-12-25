import { AlertTriangle, Loader2 } from "lucide-react";
import Modal from "./Modal";

export default function ConfirmDialog({
  open,
  title = "Confirm Action",
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  tone = "danger", // danger | warning | primary
  loading = false,
  onConfirm,
  onCancel,
}) {
  const btnClass =
    tone === "danger"
      ? "inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 transition disabled:opacity-60"
      : tone === "warning"
        ? "inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 transition disabled:opacity-60"
        : "btn-primary py-2";

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      icon={AlertTriangle}
      iconTone={tone === "danger" ? "text-rose-600" : "text-amber-600"}
      maxWidth="max-w-md"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button
            type="button"
            autoFocus
            disabled={loading}
            onClick={onCancel}
            className="btn-secondary py-2"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={btnClass}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="px-6 py-5">
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
      </div>
    </Modal>
  );
}
