"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock, Mail, Shield, User } from "lucide-react";
import { api } from "@/lib/axios";
import { getToken, parseJwt, storeAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import AuthShell from "@/components/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [agentSecret, setAgentSecret] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) {
      router.push("/");
    }
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = { ...form, agent_secret: agentSecret || undefined };
      const res = await api.post("/auth/register", payload);
      const { access_token } = res.data;
      const decoded = parseJwt(access_token);
      if (!decoded) throw new Error("Invalid token");
      storeAuth(access_token, decoded.role);
      router.push("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      {t("register.hasAccount")}{" "}
      <Link href="/login" className="font-semibold text-blue-600 hover:underline">
        {t("register.login")}
      </Link>
    </>
  );

  return (
    <AuthShell title={t("register.title")} subtitle={t("register.subtitle")} footer={footer}>
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 text-rose-600 text-sm animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("register.username")}</label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              type="text"
              className="input-field !pl-12"
              placeholder="johndoe"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("register.email")}</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              name="email"
              value={form.email}
              onChange={handleChange}
              type="email"
              className="input-field !pl-12"
              placeholder="john@example.com"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">{t("register.password")}</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              name="password"
              value={form.password}
              onChange={handleChange}
              type="password"
              className="input-field !pl-12"
              placeholder="••••••••"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            {t("register.agentSecret")} <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <div className="relative">
            <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              value={agentSecret}
              onChange={(e) => setAgentSecret(e.target.value)}
              type="text"
              className="input-field !pl-12"
              placeholder={t("register.agentSecretHint")}
            />
          </div>
          <p className="text-xs text-slate-500">{t("register.agentSecretHelp")}</p>
        </div>

        <button disabled={loading} type="submit" className="btn-primary w-full">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("common.loading")}
            </>
          ) : (
            t("register.createAccount")
          )}
        </button>
      </form>
    </AuthShell>
  );
}
