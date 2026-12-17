import type { ReactNode } from 'react';
import { ThemeToggle } from './ThemeToggle';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-[0_12px_32px_rgba(15,23,42,0.08)] sm:p-8">
        <div className="mb-3 text-sm font-bold tracking-[0.08em] text-red-600 uppercase">
          Food Delivery
        </div>
        <h1 className="mb-1 text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mb-6 text-sm text-slate-500">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
