import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Skeleton } from "./Skeleton";

export function ChartCard({
  title,
  subtitle,
  action,
  loading = false,
  empty = false,
  emptyMessage = "No recorded data available for the selected filter.",
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  loading?: boolean;
  empty?: boolean;
  emptyMessage?: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="glass-card relative overflow-hidden p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>

      {loading ? (
        <div className="space-y-3 py-6">
          <Skeleton className="h-44 w-full" />
        </div>
      ) : empty ? (
        <div className="h-52 flex items-center justify-center rounded-xl border border-dashed border-slate-300/70 dark:border-white/[0.08] bg-slate-50/40 dark:bg-white/[0.02] text-xs text-slate-500 dark:text-slate-400 text-center px-4">
          {emptyMessage}
        </div>
      ) : (
        <div className="w-full min-h-[220px]">{children}</div>
      )}
    </motion.section>
  );
}
