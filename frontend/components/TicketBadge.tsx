"use client";

import { useLanguage } from "@/lib/i18n";

interface TicketBadgeProps {
  type: "urgency" | "sentiment" | "status";
  value: string;
}

const colorMap = {
  urgency: {
    Low: "bg-emerald-100 text-emerald-700 border-emerald-200",
    Medium: "bg-amber-100 text-amber-700 border-amber-200",
    High: "bg-rose-100 text-rose-700 border-rose-200",
  },
  sentiment: {
    Happy: "bg-emerald-100 text-emerald-700 border-emerald-200",
    Neutral: "bg-sky-100 text-sky-700 border-sky-200",
    Angry: "bg-rose-100 text-rose-700 border-rose-200",
  },
  status: {
    Open: "bg-indigo-100 text-indigo-700 border-indigo-200",
    "In Progress": "bg-amber-100 text-amber-700 border-amber-200",
    Resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  },
};

export default function TicketBadge({ type, value }: TicketBadgeProps) {
  const { t } = useLanguage();
  const style = colorMap[type][value as keyof typeof colorMap[typeof type]] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = t(`badge.${type}.${value}`) || value;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${style} transition-transform duration-200 hover:scale-105`}
    >
      {label}
    </span>
  );
}
