"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Sidebar from "@/components/Sidebar";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/login";
  const isVercel =
    typeof process !== "undefined" && process.env.VERCEL === "1";
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <>
      {isVercel && (
        <div className="bg-amber-100 border-b border-amber-200 px-4 py-2 text-amber-800 text-xs">
          Perhatian: Data transaksi disimpan di database lokal (SQLite) yang
          tidak persisten di serverless Vercel. Setiap redeploy akan mereset
          data transaksi. Gunakan export laporan untuk cadangan data.
        </div>
      )}
      {isLogin ? (
        <main className="flex-1 p-4 md:p-6">{children}</main>
      ) : (
        <div className="flex">
          <Sidebar
            onLogout={handleLogout}
            collapsed={collapsed}
            onCollapseToggle={setCollapsed}
          />
          <main
            className={`flex-1 p-4 md:p-6 overflow-y-auto transition-all duration-300 ${
              collapsed ? "ml-16" : "ml-64"
            }`}
          >
            {children}
          </main>
        </div>
      )}
    </>
  );
}
