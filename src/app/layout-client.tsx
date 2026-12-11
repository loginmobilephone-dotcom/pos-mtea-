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
      {isVercel && !isLogin && (
        <div className="sticky top-0 z-30 flex items-center justify-center gap-2 border-b border-amber-200/70 bg-amber-50/90 px-4 py-1.5 text-center text-[11px] font-medium text-amber-800 backdrop-blur">
          <span aria-hidden>ℹ️</span>
          Mode demo · transaksi tersimpan di perangkat ini (localStorage) dan
          tidak permanen di server.
        </div>
      )}
      {isLogin ? (
        <main className="min-h-screen">{children}</main>
      ) : (
        <div className="min-h-screen">
          <Sidebar
            onLogout={handleLogout}
            collapsed={collapsed}
            onCollapseToggle={setCollapsed}
          />
          <main
            className={`min-h-screen px-4 py-5 transition-[margin] duration-300 sm:px-6 lg:px-8 ${
              collapsed ? "ml-[72px]" : "ml-64"
            }`}
          >
            {children}
          </main>
        </div>
      )}
    </>
  );
}