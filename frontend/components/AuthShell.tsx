"use client";

import { ReactNode } from "react";
import LanguageToggle from "./LanguageToggle";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="min-h-screen relative flex items-center justify-center p-6 overflow-hidden">
      {/* animated background blobs */}
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl animate-float" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl animate-float-delayed" />

      <section className="w-full max-w-md glass rounded-3xl p-8 sm:p-10 animate-slide-up relative z-10">
        <div className="absolute top-4 right-4">
          <LanguageToggle variant="light" />
        </div>

        <div className="text-center mb-8 pt-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-lg shadow-blue-500/30 mb-4 animate-pop-in">
            <span className="text-2xl font-bold text-white">T</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-slate-500 mt-2 text-sm">{subtitle}</p>
          )}
        </div>

        {children}

        {footer && (
          <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-500">
            {footer}
          </div>
        )}
      </section>
    </main>
  );
}
