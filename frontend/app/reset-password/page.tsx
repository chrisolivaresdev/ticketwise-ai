"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Key, Loader2, Lock } from "lucide-react";
import { api } from "@/lib/axios";
import { useLanguage } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") || "");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await api.post("/auth/reset-password", { token, new_password: newPassword });
      setMessage(t("reset.success"));
      setTimeout(() => router.push("/login"), 1500);
    } catch (err: any) {
      setError(err.response?.data?.error || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title={t("reset.title")} subtitle={t("reset.subtitle")} footer={undefined}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-600 text-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 text-emerald-600 text-sm animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message}
          </div>
        )}

        <input type="hidden" value={token} />

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("reset.newPassword")}</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              type="password"
              className="input-field !pl-12"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("reset.confirmPassword")}</label>
          <div className="relative">
            <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              type="password"
              className="input-field !pl-12"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <button disabled={loading || !token} type="submit" className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("reset.updating")}
            </>
          ) : (
            t("reset.update")
          )}
        </button>

        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="font-semibold text-blue-600 hover:underline">
            {t("reset.backToLogin")}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
