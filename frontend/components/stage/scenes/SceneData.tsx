"use client";
/**
 * SceneData — final chapter. After the animated journey we reveal the
 * numbers: SystemMetrics + QueueViews + MetricsTable + IOLog (deep-dive)
 * or CompareTable + CompareCharts (compare). Cascades in.
 */
import { motion } from "motion/react";
import { useSim } from "@/lib/store";
import { SystemMetrics } from "@/components/SystemMetrics";
import { MetricsTable } from "@/components/MetricsTable";
import { IOLog } from "@/components/IOLog";
import { QueueViews } from "@/components/QueueViews";
import { CompareTable } from "@/components/CompareTable";
import { CompareCharts } from "@/components/CompareCharts";

const containerVariants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 28, filter: "blur(8px)" },
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function SceneData() {
  const viewMode = useSim((s) => s.viewMode);
  const isCompare = viewMode === "compare";

  return (
    <div className="flex-1 flex flex-col">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="px-6 md:px-16 pt-8 pb-4 hairline-b"
      >
        <div className="flex items-center gap-3 mb-2">
          <span className="h-px w-8 bg-accent" />
          <span className="label-mono-bright">
            {isCompare ? "Scene 03 · Verdict" : "Scene 04 · Data"}
          </span>
        </div>
        <h2 className="font-display text-3xl md:text-5xl tracking-tight leading-none">
          {isCompare ? "The Verdict." : "The Numbers."}
          <span className="font-display-italic text-muted-foreground ml-3 text-2xl md:text-3xl">
            {isCompare
              ? "best per metric is starred"
              : "per-process & system metrics from the run"}
          </span>
        </h2>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="shown"
        className="flex-1 px-6 md:px-16 py-10 overflow-y-auto"
      >
        {isCompare ? <CompareData /> : <DeepDiveData />}
      </motion.div>
    </div>
  );
}

function DeepDiveData() {
  return (
    <div className="flex flex-col gap-10">
      <motion.div variants={itemVariants}>
        <SystemMetrics />
      </motion.div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <motion.div variants={itemVariants} className="lg:col-span-2 flex flex-col gap-10">
          <QueueViews />
          <MetricsTable />
        </motion.div>
        <motion.div variants={itemVariants} className="h-[420px] min-h-[300px]">
          <IOLog />
        </motion.div>
      </div>
    </div>
  );
}

function CompareData() {
  return (
    <div className="flex flex-col gap-10">
      <motion.div variants={itemVariants}>
        <CompareTable />
      </motion.div>
      <motion.div variants={itemVariants}>
        <CompareCharts />
      </motion.div>
    </div>
  );
}
