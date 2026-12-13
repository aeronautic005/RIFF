"use client"

import { useEffect, useState } from "react"
import { Check, Plus, Trash2, AlertCircle, Info, X } from "lucide-react"

export type ToastActionType = "created" | "updated" | "deleted" | "error" | "info"

export interface ToastMessage {
  id: string
  type: ToastActionType
  title: string
  description?: string
}

const TOAST_EVENT = "riff:toast"

export function showToast(toast: Omit<ToastMessage, "id">) {
  if (typeof window === "undefined") return
  const detail: ToastMessage = {
    ...toast,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  }
  window.dispatchEvent(new CustomEvent<ToastMessage>(TOAST_EVENT, { detail }))
}

const STYLE_MAP: Record<
  ToastActionType,
  {
    badge: string
    tag: string
    tagClass: string
    Icon: typeof Check
  }
> = {
  created: {
    badge: "bg-emerald-600 text-white",
    tag: "Created",
    tagClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    Icon: Plus,
  },
  updated: {
    badge: "bg-[#0F254A] text-white",
    tag: "Updated",
    tagClass: "bg-[#EFF4FA] text-[#0F254A] border-[#0F254A]/15 dark:bg-white/10 dark:text-white dark:border-white/15",
    Icon: Check,
  },
  deleted: {
    badge: "bg-red-600 text-white",
    tag: "Deleted",
    tagClass: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
    Icon: Trash2,
  },
  error: {
    badge: "bg-red-600 text-white",
    tag: "Error",
    tagClass: "bg-red-50 text-red-700 border-red-200",
    Icon: AlertCircle,
  },
  info: {
    badge: "bg-slate-600 text-white",
    tag: "Info",
    tagClass: "bg-secondary text-muted-foreground border-border",
    Icon: Info,
  },
}

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    const onToast = (event: Event) => {
      const custom = event as CustomEvent<ToastMessage>
      if (!custom.detail) return
      const item = custom.detail
      setToasts((prev) => [...prev.slice(-3), item])

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id))
      }, 3800)
    }

    window.addEventListener(TOAST_EVENT, onToast)
    return () => window.removeEventListener(TOAST_EVENT, onToast)
  }, [])

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = STYLE_MAP[toast.type] || STYLE_MAP.info
        const Icon = style.Icon

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-border/90 bg-card p-3.5 shadow-[0_12px_32px_rgba(15,37,74,0.14)] animate-in fade-in slide-in-from-bottom-3 duration-200"
          >
            <span
              className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${style.badge}`}
            >
              <Icon className="w-4 h-4" strokeWidth={2.4} />
            </span>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#0F254A] dark:text-white truncate">
                  {toast.title}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold uppercase tracking-wider shrink-0 ${style.tagClass}`}
                >
                  {style.tag}
                </span>
              </div>
              {toast.description && (
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  {toast.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
