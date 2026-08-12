"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Bot, Check, Loader2, RefreshCw, Send, Sparkles } from "lucide-react";
import { api } from "@/lib/axios";
import TicketBadge from "@/components/TicketBadge";
import LanguageToggle from "@/components/LanguageToggle";
import { getRole, getToken, logout } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { Ticket } from "@/lib/types";

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const [finalResponse, setFinalResponse] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      window.location.href = "/login";
      return;
    }
    setRole(getRole());
    if (!id) return;
    api
      .get(`/api/tickets/${id}`)
      .then((res) => {
        const data = res.data as Ticket;
        setTicket(data);
        setFinalResponse(data.final_response || "");
        setStatus(data.status);
      })
      .catch(() => setError(t("ticket.loadError")))
      .finally(() => setLoading(false));
  }, [id, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setSaving(true);
    try {
      await api.put(`/api/tickets/${id}`, {
        status,
        final_response: finalResponse,
      });
      const res = await api.get(`/api/tickets/${id}`);
      const data = res.data as Ticket;
      setTicket(data);
      setFinalResponse(data.final_response || "");
      setStatus(data.status);
    } catch {
      setError(t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!ticket) return;
    setRegenerating(true);
    setError("");
    try {
      const res = await api.post(`/api/tickets/${id}/regenerate`);
      setTicket(res.data);
    } catch {
      setError(t("common.error"));
    } finally {
      setRegenerating(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen p-6 sm:p-10">
        <div className="max-w-3xl mx-auto glass-dark rounded-3xl h-96 animate-pulse" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="glass p-8 rounded-3xl text-center animate-fade-in">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <p className="text-rose-500 font-semibold">{error}</p>
          <Link
            href="/"
            className="mt-4 inline-block text-blue-500 hover:underline"
          >
            {t("common.back")}
          </Link>
        </div>
      </main>
    );
  }

  if (!ticket) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-slate-400">{t("ticket.notFound")}</p>
      </main>
    );
  }

  const isAgent = role === "agent";

  return (
    <main className="min-h-screen p-6 sm:p-10 animate-fade-in">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="flex items-center justify-between animate-slide-up">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" /> {t("common.back")}
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle variant="dark" />
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-300 bg-slate-800/60 hover:bg-slate-800 transition-colors"
            >
              {t("common.logout")}
            </button>
          </div>
        </header>

        <section className="glass-dark rounded-3xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: "100ms" }}>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <TicketBadge type="urgency" value={ticket.urgency} />
            <TicketBadge type="sentiment" value={ticket.sentiment} />
            <TicketBadge type="status" value={ticket.status} />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
            {ticket.subject}
          </h1>

          <div className="grid sm:grid-cols-2 gap-6 text-sm">
            <Info label={t("ticket.customer")} value={`${ticket.customer_name} <${ticket.email}>`} />
            <Info
              label={t("ticket.category")}
              value={(() => {
                const label = t(`categories.${ticket.category}`);
                return label.startsWith("categories.") ? ticket.category : label;
              })()}
            />
            <Info label={t("ticket.created")} value={new Date(ticket.created_at).toLocaleString()} />
            <Info
              label={t("ticket.assigned")}
              value={ticket.assigned_to ? ticket.assigned_to.slice(0, 8) : t("ticket.unassigned")}
            />
          </div>
        </section>

        <section className="glass-dark rounded-3xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: "150ms" }}>
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <ClipboardListIcon />
            {t("ticket.description")}
          </h2>
          <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">
            {ticket.description}
          </p>
        </section>

        {isAgent && (
          <section className="glass-dark rounded-3xl p-6 sm:p-8 relative overflow-hidden animate-slide-up" style={{ animationDelay: "200ms" }}>
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Bot className="w-24 h-24 text-violet-400" />
            </div>
            <div className="flex items-center justify-between mb-4 relative z-10">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-400" />
                {t("ticket.aiDraft")}
              </h2>
              <button
                onClick={handleRegenerate}
                disabled={regenerating}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-violet-300 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 transition-all disabled:opacity-50"
              >
                {regenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {regenerating ? t("ticket.regenerating") : t("ticket.regenerate")}
              </button>
            </div>
            <div className="relative z-10 p-5 rounded-2xl bg-slate-900/50 border border-slate-700/40 text-slate-200 whitespace-pre-wrap leading-relaxed">
              {ticket.ai_draft_response}
            </div>
          </section>
        )}

        {ticket.final_response && (
          <section className="glass-dark rounded-3xl p-6 sm:p-8 animate-slide-up" style={{ animationDelay: "250ms" }}>
            <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
              <Check className="w-5 h-5 text-emerald-400" />
              {t("ticket.finalResponse")}
            </h2>
            <p className="text-slate-200 whitespace-pre-wrap leading-relaxed p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
              {ticket.final_response}
            </p>
          </section>
        )}

        {isAgent ? (
          <form
            onSubmit={handleSubmit}
            className="glass-dark rounded-3xl p-6 sm:p-8 space-y-5 animate-slide-up"
            style={{ animationDelay: "300ms" }}
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-blue-400" />
              {t("ticket.respond")}
            </h2>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("ticket.status")}</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="input-field bg-slate-900/50 text-white border-slate-700 focus:ring-blue-500/50"
              >
                <option value="Open">{t("badge.status.Open")}</option>
                <option value="In Progress">{t("badge.status.In Progress")}</option>
                <option value="Resolved">{t("badge.status.Resolved")}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("ticket.finalResponse")}</label>
              <textarea
                value={finalResponse}
                onChange={(e) => setFinalResponse(e.target.value)}
                rows={6}
                className="input-field bg-slate-900/50 text-white border-slate-700 focus:ring-blue-500/50"
                placeholder={t("ticket.responsePlaceholder")}
              />
            </div>

            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("ticket.saving")}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {t("ticket.send")}
                </>
              )}
            </button>
          </form>
        ) : (
          <section className="glass-dark rounded-3xl p-6 sm:p-8 text-center animate-slide-up" style={{ animationDelay: "300ms" }}>
            <p className="text-slate-400">
              {ticket.status === "Resolved" ? t("ticket.resolved") : t("ticket.waiting")}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">{label}</p>
      <p className="text-slate-200 mt-1">{value}</p>
    </div>
  );
}

function ClipboardListIcon() {
  return (
    <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
    </svg>
  );
}
