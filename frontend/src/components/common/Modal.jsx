import { useEffect, useRef, useId } from "react";
import { X } from "lucide-react";

/**
 * Accessible native <dialog> modal wrapper with top-layer rendering,
 * Esc dismissal, and light-dismiss backdrop support (with fallback for browsers
 * lacking closedby="any").
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  iconTone = "text-indigo-600",
  maxWidth = "max-w-lg",
  children,
  footer,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open) {
      if (!el.open) {
        el.returnValue = "";
        el.showModal();
      }
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    const handleClose = () => {
      el.returnValue = "";
      onClose?.();
    };

    const handleCancel = (e) => {
      e.preventDefault();
      onClose?.();
    };

    el.addEventListener("close", handleClose);
    el.addEventListener("cancel", handleCancel);
    return () => {
      el.removeEventListener("close", handleClose);
      el.removeEventListener("cancel", handleCancel);
    };
  }, [onClose]);

  // Pointer-based light-dismiss fallback when closedby="any" is unsupported
  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const handlePointerDown = (e) => {
    const el = dialogRef.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current = isOutside(e, el);
  };

  const handlePointerUp = (e) => {
    const el = dialogRef.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;
    if (pressedOutsideRef.current && isOutside(e, el)) {
      onClose?.();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`native-modal w-[calc(100%-2rem)] ${maxWidth} rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 p-0 text-slate-900 dark:text-slate-100 shadow-2xl m-auto overflow-hidden`}
    >
      {open && (
        <div className="flex max-h-[90vh] flex-col">
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-start gap-2.5 min-w-0">
              {Icon && (
                <span className={`mt-0.5 shrink-0 ${iconTone}`}>
                  <Icon className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <h1 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">{children}</div>

          {footer && (
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
