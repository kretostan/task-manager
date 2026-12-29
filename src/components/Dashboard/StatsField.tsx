"use client";

import { AnimatePresence, motion } from "motion/react";
import { useVisibleDashboard } from "@/hooks/useDashboard";
import type { TaskStats } from "@/types/common";

type StatsFieldProps = {
  label: string;
  field: keyof TaskStats;
  color: string;
};

const StatsField = ({ label, field, color }: StatsFieldProps) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="feature-card relative flex flex-col justify-center gap-2 rounded-xl bg-neutral px-4 py-5 outline outline-primary/20 transition-colors hover:outline-primary md:p-6 overflow-hidden"
    >
      <StatValue field={field} color={color} />
      <p className="opacity-70 text-sm">{label}</p>
    </motion.div>
  );
};

function StatValue({ field, color }: Omit<StatsFieldProps, "label">) {
  const { data } = useVisibleDashboard((d) => d.stats[field], field);
  const value = data === undefined ? "…" : field === "rate" ? `${data}%` : data;
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.p
        key={value}
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`${color} text-3xl font-bold tabular-nums`}
      >
        {value}
      </motion.p>
    </AnimatePresence>
  );
}

export default StatsField;
