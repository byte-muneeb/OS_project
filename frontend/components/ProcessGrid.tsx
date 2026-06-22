"use client";
import { useSim } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import { colorForPid } from "@/lib/colors";

interface Props {
  showPriority: boolean;
  showQueueNumber: boolean;
}

export function ProcessGrid({ showPriority, showQueueNumber }: Props) {
  const processes = useSim((s) => s.processes);
  const patch = useSim((s) => s.patchProcess);
  const remove = useSim((s) => s.removeProcess);

  return (
    <div className="space-y-2">
      <div className="grid gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"
           style={{ gridTemplateColumns: `1.2fr 1fr 1fr ${showPriority ? "0.8fr " : ""}${showQueueNumber ? "0.6fr " : ""}1.4fr 0.4fr` }}>
        <Label>PID</Label>
        <Label>AT</Label>
        <Label>BT</Label>
        {showPriority && <Label>Pri</Label>}
        {showQueueNumber && <Label>Q</Label>}
        <Label>I/O (off,dur)</Label>
        <span />
      </div>

      {processes.map((p, idx) => {
        const io = p.io_requests?.[0];
        const ioStr = io ? `${io.offset},${io.duration}` : "";
        return (
          <div
            key={idx}
            className="grid gap-1 items-center"
            style={{ gridTemplateColumns: `1.2fr 1fr 1fr ${showPriority ? "0.8fr " : ""}${showQueueNumber ? "0.6fr " : ""}1.4fr 0.4fr` }}
          >
            <div className="flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ background: colorForPid(p.pid) }}
              />
              <Input
                value={p.pid}
                onChange={(e) => patch(idx, { pid: e.target.value })}
                className="h-7 px-1.5 text-xs"
              />
            </div>
            <Input
              type="number"
              min={0}
              value={p.arrival_time}
              onChange={(e) => patch(idx, { arrival_time: Math.max(0, +e.target.value || 0) })}
              className="h-7 px-1.5 text-xs"
            />
            <Input
              type="number"
              min={1}
              value={p.burst_time}
              onChange={(e) => patch(idx, { burst_time: Math.max(1, +e.target.value || 1) })}
              className="h-7 px-1.5 text-xs"
            />
            {showPriority && (
              <Input
                type="number"
                value={p.priority ?? 0}
                onChange={(e) => patch(idx, { priority: +e.target.value || 0 })}
                className="h-7 px-1.5 text-xs"
              />
            )}
            {showQueueNumber && (
              <Input
                type="number"
                min={0}
                value={p.queue_number ?? 0}
                onChange={(e) => patch(idx, { queue_number: Math.max(0, +e.target.value || 0) })}
                className="h-7 px-1.5 text-xs"
              />
            )}
            <Input
              placeholder="e.g. 2,3"
              value={ioStr}
              onChange={(e) => {
                const raw = e.target.value.trim();
                if (!raw) return patch(idx, { io_requests: [] });
                const [o, d] = raw.split(",").map((x) => +x.trim());
                if (Number.isFinite(o) && Number.isFinite(d) && d > 0) {
                  patch(idx, { io_requests: [{ offset: o, duration: d }] });
                }
              }}
              className="h-7 px-1.5 text-xs"
            />
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => remove(idx)}
              aria-label="Remove process"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        );
      })}
    </div>
  );
}
