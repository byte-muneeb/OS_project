"use client";
/**
 * ProcessEditor — editorial process table for the Input page.
 *
 * No glass cards. Just a horizontal-ruled table with mono labels,
 * a hairline preset rail at the top, and inline NumberSteppers /
 * IOPairInput controls per row.
 */
import { useSim } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { NumberStepper } from "@/components/ui/number-stepper";
import { IOPairInput } from "@/components/ui/io-pair-input";
import { colorForPid } from "@/lib/colors";
import { Plus, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PRESETS, type Preset } from "@/lib/presets";

interface Props {
  showPriority: boolean;
  showQueueNumber: boolean;
}

export function ProcessEditor({ showPriority, showQueueNumber }: Props) {
  const processes = useSim((s) => s.processes);
  const patch = useSim((s) => s.patchProcess);
  const remove = useSim((s) => s.removeProcess);
  const add = useSim((s) => s.addProcess);

  // for presets
  const setProcesses = useSim((s) => s.setProcesses);
  const setAlgorithms = useSim((s) => s.setAlgorithms);
  const setMode = useSim((s) => s.setMode);
  const setTimeQuantum = useSim((s) => s.setTimeQuantum);
  const setViewMode = useSim((s) => s.setViewMode);
  const setMemoryCapacity = useSim((s) => s.setMemoryCapacity);

  const applyPreset = (p: Preset) => {
    setProcesses(p.processes);
    setAlgorithms([p.algorithm]);
    setMode(p.mode);
    setViewMode("deep_dive");
    if (p.timeQuantum) setTimeQuantum(p.timeQuantum);
    // Apply memory capacity if preset provides it (enables MTS)
    if (p.memoryCapacity !== undefined) setMemoryCapacity(p.memoryCapacity);
  };

  const cols = [
    "1.4fr",
    "1fr",
    "1fr",
    showPriority ? "1fr" : null,
    showQueueNumber ? "0.8fr" : null,
    "1.8fr",
    "auto",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      {/* Preset rail */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pb-6 hairline-b">
        <span className="label-mono">Preset workloads</span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p)}
            title={p.description}
            aria-label={`Apply preset ${p.label}`}
            className="font-display text-base link-underline text-foreground/80 hover:text-accent transition-colors"
          >
            {p.label.toLowerCase()}
          </button>
        ))}
      </div>

      {/* Table header */}
      <div
        className="grid gap-4 items-center pt-6 pb-3"
        style={{ gridTemplateColumns: cols }}
      >
        <span className="label-mono">PID</span>
        <span className="label-mono">Arrival</span>
        <span className="label-mono">CPU burst</span>
        {showPriority && <span className="label-mono">Priority</span>}
        {showQueueNumber && <span className="label-mono">Queue band</span>}
        <span className="label-mono">I/O offset → duration</span>
        <span />
      </div>

      {/* Rows */}
      <div className="divide-y divide-border hairline-t">
        <AnimatePresence initial={false}>
          {processes.map((p, idx) => {
            const io = p.io_requests?.[0];
            return (
              <motion.div
                key={idx}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="grid gap-4 items-center py-3"
                style={{ gridTemplateColumns: cols }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      background: colorForPid(p.pid),
                      boxShadow: `0 0 10px ${colorForPid(p.pid)}99`,
                    }}
                  />
                  <Input
                    value={p.pid}
                    onChange={(e) => patch(idx, { pid: e.target.value })}
                    className="h-9 text-sm font-mono bg-transparent border-0 border-b border-border focus-visible:ring-0 focus-visible:border-accent rounded-none px-1"
                  />
                </div>
                <NumberStepper
                  value={p.arrival_time}
                  min={0}
                  size="sm"
                  onChange={(v) => patch(idx, { arrival_time: v })}
                  ariaLabel="arrival time"
                />
                <NumberStepper
                  value={p.burst_time}
                  min={1}
                  size="sm"
                  onChange={(v) => patch(idx, { burst_time: v })}
                  ariaLabel="burst time"
                />
                {showPriority && (
                  <NumberStepper
                    value={p.priority ?? 0}
                    size="sm"
                    onChange={(v) => patch(idx, { priority: v })}
                    ariaLabel="priority"
                  />
                )}
                {showQueueNumber && (
                  <NumberStepper
                    value={p.queue_number ?? 0}
                    min={0}
                    max={2}
                    size="sm"
                    onChange={(v) => patch(idx, { queue_number: v })}
                    ariaLabel="queue"
                  />
                )}
                <IOPairInput
                  offset={io ? io.offset : null}
                  duration={io ? io.duration : null}
                  onChange={(offset, duration) => {
                    if (offset === null || duration === null) {
                      patch(idx, { io_requests: [] });
                    } else {
                      patch(idx, {
                        io_requests: [{ offset, duration: Math.max(1, duration) }],
                      });
                    }
                  }}
                />
                <button
                  onClick={() => remove(idx)}
                  aria-label="Remove process"
                  className="h-8 w-8 inline-flex items-center justify-center text-muted-foreground hover:text-danger transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add row footer */}
      <button
        onClick={add}
        className="mt-4 group inline-flex items-center gap-2 label-mono hover:text-accent transition-colors"
      >
        <Plus className="h-3 w-3" />
        Add process row
        <span className="font-display-italic text-foreground/40 normal-case tracking-normal text-sm">
          ({processes.length} configured)
        </span>
      </button>
    </div>
  );
}
