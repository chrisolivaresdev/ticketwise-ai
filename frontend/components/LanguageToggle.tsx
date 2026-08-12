"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export default function LanguageToggle({
  variant = "dark",
}: {
  variant?: "dark" | "light";
}) {
  const { lang, t, setLang } = useLanguage();

  const base =
    variant === "dark"
      ? "bg-slate-800/60 text-slate-300 hover:bg-slate-700 border border-slate-700/40"
      : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200";

  return (
    <div className="inline-flex items-center gap-1.5">
      <Globe className="w-4 h-4 text-slate-400" />
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as "en" | "es")}
        className={`text-sm font-semibold rounded-lg px-2.5 py-1.5 outline-none transition-colors appearance-none pr-7 cursor-pointer ${base}`}
        style={{ backgroundImage: "none" }}
      >
        <option value="en">{t("language.en")}</option>
        <option value="es">{t("language.es")}</option>
      </select>
    </div>
  );
}
