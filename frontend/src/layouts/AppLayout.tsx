import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  Award,
  BookOpen,
  Bot,
  Building2,
  ClipboardCheck,
  FlaskConical,
  LayoutDashboard,
  Menu,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { useRole } from "@/hooks/useRole";
import { apiClient } from "@/services/api";
import { ROLE_OPTIONS, type HealthStatus, type UserRole } from "@/types";
import { cn } from "@/utils/cn";

const NAV_ITEMS = [
  { to: "/", label: "Home Dashboard", icon: LayoutDashboard },
  { to: "/assistant", label: "AI BIS Assistant", icon: Bot },
  { to: "/standards", label: "Standards Explorer", icon: BookOpen },
  { to: "/certification", label: "Certification Navigator", icon: ClipboardCheck },
  { to: "/laboratories", label: "Laboratory Finder", icon: FlaskConical },
  { to: "/consumer", label: "Consumer Assistance", icon: ShieldCheck },
  { to: "/admin", label: "Admin Console", icon: ShieldAlert },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const { role, setRole } = useRole();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((res) => {
        if (active) {
          setHealth(res);
          setApiError(false);
        }
      })
      .catch(() => {
        if (active) setApiError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.id === role) ?? ROLE_OPTIONS[0];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-white">
          <Award className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-navy-900">BIS Sahayak AI</p>
          <p className="text-[11px] font-medium text-slate-500">SIH 2026 • ID SIH26107</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-navy-800 text-white shadow-soft"
                    : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center justify-between text-xs font-medium text-navy-900">
            <span>Backend Status</span>
            {apiError ? (
              <Badge variant="destructive">Offline</Badge>
            ) : health ? (
              <Badge variant="emerald">Connected</Badge>
            ) : (
              <Badge variant="slate">Checking</Badge>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            {health
              ? `API active • ${health.ai_configured ? "AI Demo Mode" : "AI Key Pending"}`
              : apiError
              ? "Start FastAPI server on port 8000."
              : "Connecting to FastAPI backend..."}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/70 text-navy-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 border-r border-slate-200 bg-white shadow-xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="hidden sm:block">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Standards & Conformity Intelligence
                </p>
                <p className="text-sm font-semibold text-navy-900">
                  Bureau of Indian Standards Digital Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-1.5 text-xs text-slate-500 md:flex">
                {role === "industry" ? (
                  <Building2 className="h-3.5 w-3.5 text-navy-700" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>Active Role:</span>
              </div>
              <Select
                aria-label="Select active user role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="h-9 w-48 text-xs font-medium"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-1.5 text-[11px] text-slate-600 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-navy-800">{activeRoleMeta.label} View:</strong>{" "}
                {activeRoleMeta.description}
              </span>
              <span className="font-medium text-emerald-700">
                Foundation Mode • Sample records labelled explicitly
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
