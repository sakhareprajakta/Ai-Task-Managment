import { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext({ showToast: () => {} });

const TONES = {
  success: {
    icon: CheckCircle2,
    wrap: "border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  error: {
    icon: AlertCircle,
    wrap: "border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  info: {
    icon: Info,
    wrap: "border-indigo-200 dark:border-indigo-800/70 bg-white dark:bg-slate-900",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [liveMessage, setLiveMessage] = useState("");
  const containerRef = useRef(null);
  const timersRef = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timersRef.current[id]);
    delete timersRef.current[id];
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = "info", duration = 4500) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setLiveMessage(message);

      if (typeof navigator !== "undefined" && typeof document.ariaNotify === "function") {
        try {
          document.ariaNotify(message);
        } catch {}
      }

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  // Use top-layer popover="manual" when supported
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    try {
      if (toasts.length > 0 && !el.matches(":popover-open")) {
        el.showPopover();
      } else if (toasts.length === 0 && el.matches(":popover-open")) {
        el.hidePopover();
      }
    } catch {}
  }, [toasts.length]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Screen-reader live region fallback */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      <div
        ref={containerRef}
        popover="manual"
        role="region"
        aria-label="Notifications"
        className="toast-region pointer-events-none fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] bg-transparent p-0 m-0 border-0 overflow-visible"
      >
        {toasts.map((toast) => {
          const meta = TONES[toast.type] || TONES.info;
          const Icon = meta.icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl transition-all ${meta.wrap}`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${meta.iconColor}`} />
              <p className="flex-1 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 leading-snug">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Close notification"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
