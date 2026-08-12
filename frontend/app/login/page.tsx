"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock, User } from "lucide-react";
import { api } from "@/lib/axios";
import { getToken, parseJwt, storeAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) {
      router.push("/");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { username, password });
      const { access_token } = res.data;
      const decoded = parseJwt(access_token);
      if (!decoded) throw new Error("Invalid token");
      storeAuth(access_token, decoded.role);
      router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      {t("login.noAccount")}{" "}
      <Link href="/register" className="font-semibold text-blue-600 hover:underline">
        {t("login.register")}
      </Link>
    </>
  );

  return (
    <AuthShell title={t("login.title")} subtitle={t("login.subtitle")} footer={footer}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-600 text-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("login.username")}</label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              type="text"
              className="input-field !pl-12"
              placeholder="johndoe"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("login.password")}</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              className="input-field !pl-12"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-slate-600">
            <input type="checkbox" className="rounded border-slate-300" />
            {t("login.rememberMe")}
          </label>
          <Link href="/forgot-password" className="font-semibold text-blue-600 hover:underline">
            {t("login.forgotPassword")}
          </Link>
        </div>

        <button disabled={loading} type="submit" className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("common.loading")}
            </>
          ) : (
            t("login.signIn")
          )}
        </button>
      </form>
    </AuthShell>
  );
}
