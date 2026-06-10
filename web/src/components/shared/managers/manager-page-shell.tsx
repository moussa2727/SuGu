"use client";

import { cn } from "@/src/lib/utils";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import type { ReactNode } from "react";

const accentStyles: Record<"blue" | "red" | "white", string> = {
  blue: "border-blue-200/80 bg-blue-50/70 text-slate-900",
  red: "border-rose-200/80 bg-rose-50/70 text-slate-900",
  white: "border-slate-200/80 bg-white text-slate-900",
};

interface ManagerPageShellProps {
  title: string;
  description: string;
  accent?: "blue" | "red" | "white";
  actions?: ReactNode;
  children: ReactNode;
}

export function ManagerPageShell({
  title,
  description,
  accent = "blue",
  actions,
  children,
}: ManagerPageShellProps) {
  return (
    <div className="space-y-6">
      <Card
        className={cn("overflow-hidden border shadow-sm", accentStyles[accent])}
      >
        <CardHeader className="bg-white/80 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <div className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600 shadow-sm">
                Manager
              </div>
              <CardTitle className="text-3xl font-semibold tracking-tight text-slate-900">
                {title}
              </CardTitle>
              <CardDescription className="max-w-2xl text-sm text-slate-600">
                {description}
              </CardDescription>
            </div>
            {actions ? (
              <div className="flex flex-wrap gap-3">{actions}</div>
            ) : null}
          </div>
        </CardHeader>
      </Card>

      <div className="space-y-6">{children}</div>
    </div>
  );
}
