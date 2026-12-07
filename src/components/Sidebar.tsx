"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/pos", label: "POS", icon: "🧾" },
  { href: "/menu", label: "Manajemen Menu", icon: "☕" },
  { href: "/categories", label: "Kategori", icon: "📂" },
  { href: "/toppings", label: "Topping", icon: "🍮" },
  { href: "/stores", label: "Toko", icon: "🏪" },
  { href: "/users", label: "Pengguna", icon: "👥", adminOnly: true },
  { href: "/laporan", label: "Laporan", icon: "📊" },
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
  const [user, setUser] = useState<{ role: string; username: string; storeName: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setUser(data);
            setLoading(false);
          }
        } else {
          if (!cancelled) setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return null;

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 bg-white border-r border-green-100 transition-all duration-300 ${collapsed ? "w-16" : "w-64"} overflow-hidden`}>
      <div className="flex items-center justify-between h-14 px-3 border-b border-green-100 bg-green-50">
        {!collapsed && <div className="text-xl font-bold text-green-900 tracking-tight">M Tea</div>}
        <button
          onClick={() => onCollapseToggle(!collapsed)}
          className="p-1 text-green-500 hover:bg-green-100 rounded"
          aria-label="Toggle sidebar"
        >
          {collapsed ? ">" : "<"}
        </button>
      </div>

      <nav className="p-2 space-y-1">
        {NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === "admin").map(
          (item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition group ${isActive ? "bg-green-900 text-white" : "text-green-700 hover:bg-green-50 hover:text-green-900"}`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          }
        )}
      </nav>

      {!collapsed && (
        <div className="absolute bottom-0 w-full p-2 border-t border-green-100 bg-green-50">
          <div className="px-2 py-1">
            {user && (
              <>
                <p className="text-xs font-bold text-green-900 truncate">
                  {user.storeName || "-"}
                </p>
                <p className="text-[10px] text-green-500 truncate">
                  {user.role} • {user.username}
                </p>
              </>
            )}
          </div>
          <button
            onClick={onLogout}
            className="w-full py-2 px-2 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition"
          >
            Keluar
          </button>
        </div>
      )}
    </aside>
  );
}
