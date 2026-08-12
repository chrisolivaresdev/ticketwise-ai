"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ClipboardList, LogOut, Plus, Sparkles, Ticket, User } from "lucide-react";
import { api } from "@/lib/axios";
import TicketBadge from "@/components/TicketBadge";
import LanguageToggle from "@/components/LanguageToggle";
import { getRole, getToken, logout } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { Ticket as TicketType } from "@/lib/types";

export default function Dashboard() {
  const router = useRouter();
  const { t } = useLanguage();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    setRole(getRole());
    api
      .get("/api/tickets")
      .then((res) => setTickets(res.data))
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [router, t]);

  const isAgent = role === "agent";

  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      resolved: tickets.filter((t) => t.status === "Resolved").length,
      inProgress: tickets.filter((t) => t.status === "In Progress").length,
    };
  }, [tickets]);

  if (loading) {
    return (
      <main className="min-h-screen p-6 sm:p-10">
        <div className="max-w-6xl mx-auto animate-fade-in">
          <div className="h-10 w-48 bg-slate-800/50 rounded-xl animate-pulse mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-28 glass-dark rounded-2xl animate-pulse"
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
          <div className="h-96 glass-dark rounded-2xl animate-pulse" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="glass p-8 rounded-3xl text-center animate-fade-in">
          <p className="text-rose-500 font-semibold">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 text-blue-500 hover:underline"
          >
            {t("common.retry")}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6 sm:p-10 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-slide-up">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-amber-400" />
              TicketWise AI
            </h1>
            <p className="text-slate-400 mt-1">
              {isAgent ? t("dashboard.agentDescription") : t("dashboard.customerDescription")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <LanguageToggle variant="dark" />
            <span className="glass-dark px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2">
              <User className="w-4 h-4 text-blue-400" />
              {isAgent ? t("common.agent") : t("common.customer")} {t("common.view")}
            </span>
            <Link
              href="/tickets/new"
              className="inline-flex items-center gap-2 btn-primary"
            >
              <Plus className="w-4 h-4" />
              {t("dashboard.newTicket")}
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-slate-300 bg-slate-800/60 hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              {t("common.logout")}
            </button>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-slide-up" style={{ animationDelay: "100ms" }}>
          <StatCard icon={<Ticket className="w-6 h-6" />} label={t("dashboard.total")} value={stats.total} color="blue" />
          <StatCard icon={<ClipboardList className="w-6 h-6" />} label={t("dashboard.open")} value={stats.open} color="indigo" />
          <StatCard icon={<Ticket className="w-6 h-6" />} label={t("dashboard.inProgress")} value={stats.inProgress} color="amber" />
          <StatCard icon={<Sparkles className="w-6 h-6" />} label={t("dashboard.resolved")} value={stats.resolved} color="emerald" />
        </section>

        <section className="glass-dark rounded-3xl overflow-hidden animate-slide-up" style={{ animationDelay: "200ms" }}>
          <div className="p-6 border-b border-slate-700/40 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">{t("dashboard.tickets")}</h2>
            <span className="text-sm text-slate-400">{tickets.length} {t("dashboard.found")}</span>
          </div>

          {tickets.length === 0 ? (
            <div className="p-12 text-center text-slate-400 animate-fade-in">
              <Ticket className="w-12 h-12 mx-auto mb-3 text-slate-600" />
              <p className="text-lg font-medium">{t("dashboard.noTickets")}</p>
              <p className="text-sm">{t("dashboard.noTicketsHint")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900/60 text-slate-400 uppercase text-xs">
                  <tr>
                    <th className="px-6 py-4 font-semibold">{t("common.subject")}</th>
                    <th className="px-6 py-4 font-semibold">{t("common.customer")}</th>
                    {isAgent && <th className="px-6 py-4 font-semibold">{t("common.assigned")}</th>}
                    <th className="px-6 py-4 font-semibold">{t("common.urgency")}</th>
                    <th className="px-6 py-4 font-semibold">{t("common.status")}</th>
                    <th className="px-6 py-4 font-semibold"></th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((item, i) => (
                    <tr
                      key={item.id}
                      className="border-t border-slate-700/30 hover:bg-slate-800/40 transition-colors animate-slide-in-right"
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      <td className="px-6 py-4 font-semibold text-white">{item.subject}</td>
                      <td className="px-6 py-4 text-slate-300">{item.customer_name}</td>
                      {isAgent && (
                        <td className="px-6 py-4 text-slate-400 text-xs">
                          {item.assigned_to ? item.assigned_to.slice(0, 8) : t("ticket.unassigned")}
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <TicketBadge type="urgency" value={item.urgency} />
                      </td>
                      <td className="px-6 py-4">
                        <TicketBadge type="status" value={item.status} />
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          href={`/tickets/${item.id}`}
                          className="text-blue-400 hover:text-blue-300 font-semibold text-sm hover:underline transition-colors"
                        >
                          {t("common.view")}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: "blue" | "indigo" | "amber" | "emerald";
}) {
  const colorMap = {
    blue: "from-blue-500/20 to-blue-600/5 text-blue-400 border-blue-500/20",
    indigo: "from-indigo-500/20 to-indigo-600/5 text-indigo-400 border-indigo-500/20",
    amber: "from-amber-500/20 to-amber-600/5 text-amber-400 border-amber-500/20",
    emerald: "from-emerald-500/20 to-emerald-600/5 text-emerald-400 border-emerald-500/20",
  };

  return (
    <div
      className={`relative overflow-hidden p-6 rounded-2xl glass-dark card-hover border bg-gradient-to-br ${colorMap[color]}`}
    >
      <div className="flex items-center gap-3 mb-2">
        {icon}
        <span className="text-slate-400 font-medium text-sm">{label}</span>
      </div>
      <p className="text-4xl font-extrabold text-white">{value}</p>
    </div>
  );
}
