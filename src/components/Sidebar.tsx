"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SHOP_TAGLINE } from "@/data/menu";
import { getOpenShift } from "@/lib/shift";

type NavItem = {
  href: string;
  label: string;
  path: string;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/pos",
    label: "Kasir",
    path: "M4 4h16v4H4zM4 10h10v10H4zM16 10h4v10h-4z",
  },
  {
    href: "/shift",
    label: "Buka / Tutup Toko",
    path: "M12 2a7 7 0 0 0-7 7v3H4v10h16V12h-1V9a7 7 0 0 0-7-7zm-3 7a3 3 0 0 1 6 0v3H9V9z",
  },
  {
    href: "/menu",
    label: "Menu",
    path: "M6 3h12l-1 4H7L6 3zm0 4h12v3a6 6 0 0 1-12 0V7zm5 9h2v5h-2z",
  },
  {
    href: "/categories",
    label: "Kategori",
    path: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z",
  },
  {
    href: "/toppings",
    label: "Topping",
    path: "M12 3l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8L12 3z",
  },
  {
    href: "/settings",
    label: "Pengaturan",
    path: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  },
  {
    href: "/stores",
    label: "Toko",
    path: "M4 9h16v11H4V9zm0-4h16l1 4H3l1-4zm6 8h4v7h-4v-7z",
  },
  {
    href: "/users",
    label: "Pengguna",
    path: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20a6 6 0 0 1 12 0v1H3v-1zm13 1v-1a6.8 6.8 0 0 0-2-4.8A5 5 0 0 1 21 20v1h-5z",
    adminOnly: true,
  },
  {
    href: "/laporan",
    label: "Laporan",
    path: "M4 20h16M7 16V9m5 7V5m5 11v-4",
  },
];

interface SidebarProps {
  onLogout: () => void;
  collapsed: boolean;
  onCollapseToggle: (v: boolean) => void;
}

export default function Sidebar({
  onLogout,
  collapsed,
  onCollapseToggle,
}: SidebarProps) {
  const [user, setUser] = useState<{
    role: string;
    username: string;
    storeName: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [storeOpen, setStoreOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setUser(data.user ?? data);
            setStoreOpen(!!getOpenShift());
            setLoading(false);
          }
        } else if (!cancelled) {
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sync = () => setStoreOpen(!!getOpenShift());
    window.addEventListener("mtea-shift-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mtea-shift-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (loading) return null;

  const items = NAV_ITEMS.filter(
    (item) => !item.adminOnly || user?.role === "admin"
  );

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur transition-[width] duration-300 ${
        collapsed ? "w-[72px]" : "w-64"
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-green-800 to-green-950 text-base font-bold text-white shadow-sm">
          M
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold leading-tight text-slate-900">
              M · Tea
            </p>
            <p className="truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              {SHOP_TAGLINE}
            </p>
          </div>
        )}
        <button
          onClick={() => onCollapseToggle(!collapsed)}
          aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
          className={`rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 ${
            collapsed ? "mx-auto" : ""
          }`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`transition-transform duration-300 ${
              collapsed ? "rotate-180" : ""
            }`}
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-green-900 text-white shadow-sm shadow-green-900/20"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              } ${collapsed ? "justify-center px-0" : ""}`}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <path d={item.path} />
              </svg>
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-100 p-2">
        {!collapsed && (
          <div
            className={`mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-semibold ${
              storeOpen
                ? "bg-green-50 text-green-800"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                storeOpen ? "animate-pulse bg-green-600" : "bg-slate-400"
              }`}
            />
            {storeOpen ? "Toko Buka" : "Toko Tutup"}
          </div>
        )}
        {!collapsed && user && (
          <div className="mb-2 rounded-xl bg-slate-50 px-3 py-2.5">
            <p className="truncate text-xs font-bold text-slate-800">
              {user.storeName || "Toko"}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {user.role} · {user.username}
            </p>
          </div>
        )}
        <button
          onClick={onLogout}
          title={collapsed ? "Keluar" : undefined}
          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          {!collapsed && <span>Keluar</span>}
        </button>
      </div>
    </aside>
  );
}