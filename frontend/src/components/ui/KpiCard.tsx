import { useId } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

export function KpiCard({
  label,
  value,
  description,
  icon: Icon,
  accent = "violet",
  hasHistoricalData = false,
  trendData = [],
}: {
  label: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  accent?: "violet" | "blue" | "cyan" | "green" | "amber" | "red";
  hasHistoricalData?: boolean;
  trendData?: Array<{ date: string; val: number }>;
}) {
  const gradId = useId().replace(/:/g, "");

  const palette =
    accent === "green"
      ? {
          stroke: "#34D399",
          badge: "bg-emerald-500/15 border-emerald-400/25 text-[#34D399]",
          glow: "from-emerald-500/15 via-transparent to-transparent",
        }
      : accent === "cyan"
        ? {
            stroke: "#22D3EE",
            badge: "bg-cyan-500/15 border-cyan-400/25 text-[#22D3EE]",
            glow: "from-cyan-500/15 via-transparent to-transparent",
          }
        : accent === "amber"
          ? {
              stroke: "#F59E0B",
              badge: "bg-amber-500/15 border-amber-400/25 text-[#F59E0B]",
              glow: "from-amber-500/15 via-transparent to-transparent",
            }
          : accent === "red"
            ? {
                stroke: "#F43F5E",
                badge: "bg-rose-500/15 border-rose-400/25 text-[#F43F5E]",
                glow: "from-rose-500/15 via-transparent to-transparent",
              }
            : accent === "blue"
              ? {
                  stroke: "#3B82F6",
                  badge: "bg-blue-500/15 border-blue-400/25 text-[#3B82F6]",
                  glow: "from-blue-500/15 via-transparent to-transparent",
                }
              : {
                  stroke: "#8B5CF6",
                  badge: "bg-violet-500/15 border-violet-400/25 text-[#8B5CF6]",
                  glow: "from-violet-500/20 via-transparent to-transparent",
                };

  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="glass-card relative overflow-hidden p-5 flex flex-col justify-between gap-3.5 group"
    >
      <div
        className={`pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-gradient-to-br ${palette.glow} opacity-60 group-hover:opacity-100 blur-2xl transition-opacity duration-300`}
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </div>
          <div className="text-3xl font-bold tracking-tight mt-1.5 font-mono text-slate-900 dark:text-white">
            {value}
          </div>
        </div>
        <div
          className={`h-10 w-10 rounded-xl border backdrop-blur-md flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${palette.badge}`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="relative flex items-end justify-between gap-3 pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06]">
        <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
          {description}
          {!hasHistoricalData && (
            <span className="block text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
              Single-period baseline (no prior history)
            </span>
          )}
        </div>
        {hasHistoricalData && trendData.length > 1 && (
          <div className="w-24 h-9 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={palette.stroke}
                      stopOpacity={0.38}
                    />
                    <stop
                      offset="100%"
                      stopColor={palette.stroke}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="val"
                  stroke={palette.stroke}
                  strokeWidth={2}
                  fill={`url(#${gradId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
