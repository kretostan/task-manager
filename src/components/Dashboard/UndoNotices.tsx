"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useDashboard } from "@/hooks/useDashboard";
import { useTaskWrite } from "@/hooks/useTaskWrite";
import { DashboardError } from "@/queries/dashboard";
import type { Notice } from "@/types/dashboard";

function UndoNotice({ id, title, deadlineMs, kind }: Notice) {
  const { mutation: write, busy, canStart } = useTaskWrite(id);
  const [hidden, setHidden] = useState(false);
  const [duration, setDuration] = useState(0);
  const pending = write.isPending;
  const [error, setError] = useState("");

  useEffect(() => {
    if (deadlineMs === undefined) return;
    const remaining = Math.max(0, deadlineMs - performance.now());
    setDuration(remaining);
    const expire = () => {
      if (performance.now() >= deadlineMs) setHidden(true);
    };
    const timer = setTimeout(() => setHidden(true), remaining);
    document.addEventListener("visibilitychange", expire);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", expire);
    };
  }, [deadlineMs]);

  const deleted = kind === "deleted";

  const restore = async () => {
    if (deadlineMs === undefined || performance.now() >= deadlineMs)
      return setHidden(true);
    if (!canStart()) return;
    setError("");
    try {
      await write.mutateAsync({ action: deleted ? "restore" : "reopen", id });
      setHidden(true);
    } catch (error) {
      if (error instanceof DashboardError && error.status === 404)
        return setHidden(true);
      setError("Could not undo this action. Please retry.");
    }
  };

  return (
    <AnimatePresence propagate mode="wait">
      {!hidden && duration > 0 && (
        <motion.div
          layout="position"
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{
            y: 12,
            opacity: 0,
            pointerEvents: "none",
            transition: { duration: 0.16 },
          }}
          className="relative shrink-0 overflow-hidden rounded-xl border border-primary/40 bg-neutral px-4 py-3 shadow-xl"
        >
          <div className="flex items-center gap-3">
            {!deleted && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                className="text-lg font-bold text-success"
              >
                ✓
              </motion.span>
            )}
            <p className="min-w-0 flex-1 truncate" title={title}>
              {deleted ? "Deleted" : "Completed"}: {title}
            </p>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              aria-label={`Undo ${deleted ? "deletion" : "completion"} of ${title}`}
              disabled={busy}
              onClick={restore}
              className="cursor-pointer font-semibold text-primary disabled:opacity-60"
            >
              {pending ? "Restoring…" : "Undo"}
            </motion.button>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setHidden(true)}
              className="cursor-pointer p-1 text-lg"
            >
              ×
            </button>
          </div>
          {error && (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          )}
          <div
            key={deadlineMs}
            aria-hidden="true"
            className="undo-countdown absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary"
            style={{ animationDuration: `${duration}ms` }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function UndoNotices() {
  const { data: notices = [] } = useDashboard((d) => d.notices, true);
  return (
    <div
      aria-live="polite"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 z-600 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 max-h-[45dvh] overflow-y-auto text-sm"
    >
      <AnimatePresence>
        {notices.map((notice) => (
          <UndoNotice
            key={`${notice.id}:${notice.kind}:${notice.occurredAtMs}`}
            {...notice}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
