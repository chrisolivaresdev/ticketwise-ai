"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { api } from "@/lib/axios";
import { useLanguage } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setToken("");
    try {
      const res = await api.post("/auth/forgot-password", { email });
      setMessage(res.data.message);
      if (res.data.reset_token) {
        setToken(res.data.reset_token);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t("forgot.title")} subtitle={t("forgot.subtitle")} footer={undefined}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-600 text-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {message && !token && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 text-emerald-600 text-sm animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            {message}
          </div>
        )}

        {token && (
          <div className="space-y-3 p-4 rounded-2xl bg-amber-50 border border-amber-100 text-sm animate-fade-in">
            <div className="flex items-start gap-2 text-amber-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="font-medium">{t("forgot.note")}</p>
            </div>
            <p className="text-slate-600">{t("forgot.noteBody")}</p>
            <code className="block w-full p-2.5 bg-white rounded-lg break-all text-xs text-slate-700 border border-slate-100">
              {token}
            </code>
            <Link
              href={`/reset-password?token=${token}`}
              className="inline-flex items-center justify-center w-full gap-1.5 py-2 rounded-xl bg-amber-500 text-white font-semibold hover:bg-amber-600 transition-colors"
            >
              {t("forgot.continue")} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("forgot.email")}</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className="input-field !pl-12"
              placeholder="you@example.com"
              required
            />
          </div>
        </div>

        <button disabled={loading || !!token} type="submit" className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("forgot.sending")}
            </>
          ) : (
            t("forgot.send")
          )}
        </button>

        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            {t("forgot.backToLogin")}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
