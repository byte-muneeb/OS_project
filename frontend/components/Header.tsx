"use client";
import { Cpu, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-3 glass">
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="absolute inset-0 bg-accent/30 blur-lg rounded-full" />
          <Cpu className="relative h-6 w-6 text-accent" />
        </div>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-glow">
            OS Process Lifecycle Simulator
          </h1>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Group F · CSC203 Operating Systems · Spring 2026
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge className="bg-success/10 border-success/40 text-success">
          <span className="mr-1 h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          live
        </Badge>
        <Badge className="hidden sm:inline-flex">
          <GitBranch className="mr-1 h-3 w-3" />
          v1.0
        </Badge>
      </div>
    </header>
  );
}
