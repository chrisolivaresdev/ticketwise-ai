"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, FileText, Loader2, Mail, MessageSquare, Save, Tag, User } from "lucide-react";
import { api } from "@/lib/axios";
import LanguageToggle from "@/components/LanguageToggle";
import { getRole, getToken, logout } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export default function NewTicket() {
  const router = useRouter();
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    customer_name: "",
    email: "",
    subject: "",
    description: "",
    category: "Technical",
  });

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    if (getRole() !== "customer") {
      setError(t("newTicket.unauthorized"));
    }
  }, [router, t]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.post("/api/tickets", form);
      router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.error || t("common.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen p-6 sm:p-10 animate-fade-in">
      <div className="max-w-2xl mx-auto space-y-6">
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
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-2">
            {t("newTicket.title")}
          </h1>
          <p className="text-slate-400 mb-6">
            {t("newTicket.subtitle")}
          </p>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 text-rose-400 text-sm mb-6 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("newTicket.customerName")}</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  name="customer_name"
                  required
                  onChange={handleChange}
                  className="input-field !pl-12 bg-slate-900/50 text-white border-slate-700"
                  placeholder={t("newTicket.customerNamePlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("newTicket.email")}</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  name="email"
                  type="email"
                  required
                  onChange={handleChange}
                  className="input-field !pl-12 bg-slate-900/50 text-white border-slate-700"
                  placeholder={t("newTicket.emailPlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("newTicket.subject")}</label>
              <div className="relative">
                <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  name="subject"
                  required
                  onChange={handleChange}
                  className="input-field !pl-12 bg-slate-900/50 text-white border-slate-700"
                  placeholder={t("newTicket.subjectPlaceholder")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("newTicket.category")}</label>
              <div className="relative">
                <FileText className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  name="category"
                  list="category-suggestions"
                  value={form.category}
                  onChange={handleChange}
                  className="input-field !pl-12 bg-slate-900/50 text-white border-slate-700"
                  placeholder={t("newTicket.categoryPlaceholder")}
                />
                <datalist id="category-suggestions">
                  <option value="Technical" label={t("categories.Technical")} />
                  <option value="Billing" label={t("categories.Billing")} />
                  <option value="General" label={t("categories.General")} />
                </datalist>
              </div>
              <p className="text-xs text-slate-500">{t("newTicket.categoryHelp")}</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-300">{t("newTicket.description")}</label>
              <div className="relative">
                <MessageSquare className="absolute left-3.5 top-4 w-5 h-5 text-slate-400" />
                <textarea
                  name="description"
                  required
                  rows={5}
                  onChange={handleChange}
                  className="input-field !pl-12 bg-slate-900/50 text-white border-slate-700"
                  placeholder={t("newTicket.descriptionPlaceholder")}
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("newTicket.creating")}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {t("newTicket.create")}
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
