"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { PPN_RATE, MenuItem, Topping } from "@/data/menu";
import CategoryFilter from "@/components/CategoryFilter";
import CartPanel from "@/components/CartPanel";
import CustomizationModal from "@/components/CustomizationModal";
import CheckoutModal from "@/components/CheckoutModal";
import Receipt from "@/components/Receipt";
import TransactionHistory from "@/components/TransactionHistory";
import Loader from "@/components/ui/Loader";
import { getOpenShift } from "@/lib/shift";
import { calculateMenuPromoDiscount, normalizePromo, PromoId } from "@/lib/promo";
import { isLowStock } from "@/lib/stock";
import { buildReceiptLines, buildStickerLabels } from "@/lib/receipt-lines";
import {
  openPrintWindow,
  printReceiptInWindow,
  printStickersInWindow,
} from "@/lib/print";
import Link from "next/link";
import { useRouter } from "next/navigation";

type MenuItemData = {
  id: string;
  store_id: string;
  category_id: string;
  category_name?: string;
  category?: string;
  name: string;
  price_r: number;
  price_l: number;
  image_url: string | null;
  promo_type?: string;
  stock?: number | null;
  low_stock_threshold?: number;
  is_active: number;
  created_at: string;
  priceR?: number;
  priceL?: number;
};

type CartItemType = {
  id: string;
  menuItemId: string;
  name: string;
  category: string;
  size: "R" | "L";
  basePrice: number;
  toppings: string[];
  toppingPrice: number;
  quantity: number;
  sugar?: string;
  ice?: string;
  notes?: string;
  total: number;
  toppingNames?: string[];
  promoType?: PromoId;
};

type UserSession = {
  userId: string;
  storeId: string;
  storeName: string;
  username: string;
  role: string;
};

type ReceiptData = {
  items: CartItemType[];
  subtotal: number;
  discount: number;
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  transactionId: string;
  customerName?: string;
  customerPhone?: string;
};

type TransactionListItem = {
  id: string;
  store_id: string;
  user_id: string;
  order_mode: string;
  payment_method: string;
  subtotal: number;
  discount_amount?: number;
  ppn_amount: number;
  net_amount: number;
  grand_total: number;
  cash_amount: number;
  change_amount: number;
  is_voided: number;
  created_at: string;
  cashier_name: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  items: Array<{
    id: string;
    transaction_id: string;
    menu_item_id: string;
    menu_item_name: string;
    size: string;
    base_price: number;
    quantity: number;
    topping_price: number;
    total: number;
    sugar: string | null;
    ice: string | null;
    notes: string | null;
    toppings: Array<{
      id: string;
      topping_id: string;
      topping_item_id: string;
      topping_name: string;
      price: number;
    }>;
  }>;
};

const TX_STORAGE_KEY = "mtea_pos_transactions";

export default function POSPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [toppings, setToppings] = useState<Topping[]>([]);
  const [cart, setCart] = useState<CartItemType[]>([]);
  const [transactions, setTransactions] = useState<TransactionListItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [openItem, setOpenItem] = useState<MenuItem | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [storeOpen, setStoreOpen] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [meRes, menuRes, toppingsRes, txRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/menu"),
          fetch("/api/toppings"),
          fetch("/api/transactions"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.user);
        }

        if (toppingsRes.ok) {
          const data = await toppingsRes.json();
          setToppings(
            data.map((t: { id: string; name: string; price: number }) => ({
              id: t.id,
              name: t.name,
              price: t.price,
            }))
          );
        }

        if (menuRes.ok) {
          const rawItems = await menuRes.json();
          const transformed: MenuItem[] = rawItems.map(
            (item: MenuItemData) => ({
              id: item.id,
              name: item.name,
              category: item.category_name ?? item.category ?? "Lainnya",
              priceR: item.priceR ?? item.price_r,
              priceL: item.priceL ?? item.price_l,
              image: item.image_url || undefined,
              promoType: normalizePromo(item.promo_type),
              stock: item.stock ?? null,
              lowStockThreshold: item.low_stock_threshold ?? 5,
            })
          );
          setMenuItems(transformed);
        }

        if (txRes.ok) {
          const data = await txRes.json();
          if (data && data.length > 0) {
            setTransactions(data);
            try {
              localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(data));
            } catch {}
          } else {
            try {
              const stored = localStorage.getItem(TX_STORAGE_KEY);
              if (stored) setTransactions(JSON.parse(stored));
            } catch {}
          }
        } else {
          try {
            const stored = localStorage.getItem(TX_STORAGE_KEY);
            if (stored) setTransactions(JSON.parse(stored));
          } catch {}
        }

        setStoreOpen(!!getOpenShift());
      } catch (err) {
        console.error("Failed to load data", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    const sync = () => setStoreOpen(!!getOpenShift());
    window.addEventListener("mtea-shift-change", sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("mtea-shift-change", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const toppingMap = useMemo(() => {
    const map: Record<string, string> = {};
    toppings.forEach((t) => {
      map[t.id] = t.name;
    });
    return map;
  }, [toppings]);

  const filteredItems = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return menuItems;
    return menuItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [menuItems, search]);

  const lowStockItems = useMemo(
    () => menuItems.filter((item) => isLowStock(item.stock, item.lowStockThreshold)),
    [menuItems]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.total, 0),
    [cart]
  );

  const discount = useMemo(() => calculateMenuPromoDiscount(cart), [cart]);

  const payable = subtotal - discount;

  const ppnAmount = useMemo(
    () => Math.round((payable / (1 + PPN_RATE)) * PPN_RATE),
    [payable]
  );

  const netAmount = useMemo(() => payable - ppnAmount, [payable, ppnAmount]);

  const addToCart = useCallback(
    (cartItem: Omit<CartItemType, "id" | "total">) => {
      const id = uuidv4();
      const total =
        (cartItem.basePrice + cartItem.toppingPrice) * cartItem.quantity;
      setCart((prev) => [...prev, { ...cartItem, id, total }]);
    },
    []
  );

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const changeQty = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const newQty = Math.max(1, item.quantity + delta);
        const total = (item.basePrice + item.toppingPrice) * newQty;
        return { ...item, quantity: newQty, total };
      })
    );
  }, []);

  const openCustomization = (item: MenuItem) => setOpenItem(item);
  const closeCustomization = () => setOpenItem(null);

  const openCheckout = () => {
    if (!storeOpen) {
      router.push("/shift");
      return;
    }
    if (cart.length === 0) return;
    setCheckoutOpen(true);
  };
  const closeCheckout = () => setCheckoutOpen(false);

  const handleCheckoutConfirm = async (data: {
    orderMode: string;
    paymentMethod: string;
    cashAmount: number;
    change: number;
    customerName?: string;
    customerPhone?: string;
  }) => {
    // Open both print windows inside the click so popups are not blocked.
    const stickerWindow = openPrintWindow({
      width: 400,
      height: 360,
      name: "mtea_sticker",
    });
    const receiptWindow = openPrintWindow({
      width: 380,
      height: 640,
      name: "mtea_receipt",
    });

    const ppn = Math.round((payable / (1 + PPN_RATE)) * PPN_RATE);
    const net = payable - ppn;

    const snapshot = [...cart];

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: snapshot.map((item) => ({
            menuItemId: item.menuItemId,
            name: item.name,
            size: item.size,
            basePrice: item.basePrice,
            toppings: item.toppings,
            toppingPrice: item.toppingPrice,
            quantity: item.quantity,
            sugar: item.sugar,
            ice: item.ice,
            notes: item.notes,
            total: item.total,
            promoType: item.promoType,
          })),
          orderMode: data.orderMode,
          paymentMethod: data.paymentMethod,
          cashAmount: data.cashAmount,
          changeAmount: data.change,
          subtotal,
          discountAmount: discount,
          ppnAmount: ppn,
          netAmount: net,
          grandTotal: payable,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "Gagal menyimpan transaksi");
      }
      const tx = await res.json();

      const printData = {
        transactionId: tx.id,
        date: new Date(),
        orderMode: data.orderMode,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        items: snapshot,
        subtotal,
        discount,
        ppnAmount: ppn,
        netAmount: net,
        grandTotal: payable,
        paymentMethod: data.paymentMethod,
        cashAmount: data.cashAmount,
        change: data.change,
      };

      printStickersInWindow(
        stickerWindow,
        "Label Gelas",
        buildStickerLabels(printData)
      );
      printReceiptInWindow(
        receiptWindow,
        "Struk Pembelian",
        buildReceiptLines(printData)
      );

      setReceiptData({
        items: snapshot,
        subtotal,
        discount,
        ppnAmount: ppn,
        netAmount: net,
        grandTotal: payable,
        orderMode: data.orderMode,
        paymentMethod: data.paymentMethod,
        cashAmount: data.cashAmount,
        change: data.change,
        transactionId: tx.id,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
      });
      setCart([]);
      setCheckoutOpen(false);

      const newTx: TransactionListItem = {
        id: tx.id,
        store_id: user?.storeId || "",
        user_id: user?.userId || "",
        order_mode: data.orderMode,
        payment_method: data.paymentMethod,
        subtotal,
        ppn_amount: ppn,
        net_amount: net,
        grand_total: payable,
        cash_amount: data.cashAmount,
        change_amount: data.change,
        is_voided: 0,
        created_at: new Date().toISOString(),
        cashier_name: user?.username || "",
        customer_name: data.customerName || null,
        customer_phone: data.customerPhone || null,
        items: snapshot.map((item) => ({
          id: item.id,
          transaction_id: tx.id,
          menu_item_id: item.menuItemId,
          menu_item_name: item.name,
          size: item.size,
          base_price: item.basePrice,
          quantity: item.quantity,
          topping_price: item.toppingPrice,
          total: item.total,
          sugar: item.sugar || null,
          ice: item.ice || null,
          notes: item.notes || null,
          toppings: (item.toppings || []).map((tid) => ({
            id: "",
            topping_id: tid,
            topping_item_id: "",
            topping_name: toppingMap[tid] || "",
            price: 0,
          })),
        })),
      };

      setTransactions((prev) => [newTx, ...prev]);
      try {
        localStorage.setItem(
          TX_STORAGE_KEY,
          JSON.stringify([newTx, ...transactions])
        );
      } catch {}
    } catch (err) {
      stickerWindow?.close();
      receiptWindow?.close();
      alert(err instanceof Error ? err.message : "Gagal menyimpan transaksi");
    }
  };

  const closeReceipt = () => setReceiptData(null);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <Loader label="Menyiapkan kasir..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto mt-16 max-w-sm rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <div className="mb-3 text-3xl">🔒</div>
        <p className="text-sm font-semibold text-slate-800">
          Sesi tidak valid
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Silakan login ulang untuk melanjutkan.
        </p>
        <button
          onClick={handleLogout}
          className="mt-5 rounded-xl bg-green-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800"
        >
          Ke Halaman Login
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Kasir
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {user.storeName || "M - Tea For Every Mood"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/shift"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
              storeOpen
                ? "bg-green-50 text-green-800 ring-green-600/20 hover:bg-green-100"
                : "bg-amber-50 text-amber-800 ring-amber-600/20 hover:bg-amber-100"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                storeOpen ? "animate-pulse bg-green-600" : "bg-amber-500"
              }`}
            />
            {storeOpen ? "Toko Buka" : "Toko Tutup"}
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            {user.username}
            <span className="text-slate-300">·</span>
            <span className="capitalize text-slate-400">{user.role}</span>
          </span>
        </div>
      </div>

      {!storeOpen && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-800">
            <span className="font-semibold">Toko belum dibuka.</span> Buka toko
            untuk mulai menerima transaksi.
          </p>
          <Link
            href="/shift"
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Buka Toko
          </Link>
        </div>
      )}

      {lowStockItems.length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Stok tipis:</span>{" "}
          {lowStockItems.map((item) => `${item.name} (${item.stock})`).join(", ")}
        </div>
      )}

      {/* Search */}
      <div className="relative mb-5">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          placeholder="Cari menu atau kategori..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-green-700 focus:ring-2 focus:ring-green-700/20"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 pb-36 lg:grid-cols-12 lg:pb-0">
        {/* Catalog */}
        <div className="lg:col-span-8 max-h-[60vh] overflow-y-auto pr-1 lg:max-h-none lg:overflow-visible">
          <CategoryFilter items={filteredItems} onAdd={openCustomization} />
        </div>

        {/* Cart */}
        <div className="lg:col-span-4">
          <div className="fixed bottom-0 left-0 right-0 z-30 flex max-h-[35vh] flex-col gap-3 overflow-y-auto border-t border-slate-200 bg-white p-3 shadow-lg lg:static lg:sticky lg:top-4 lg:z-20 lg:h-[calc(100vh-2rem)] lg:max-h-none lg:overflow-visible lg:border-0 lg:p-0 lg:shadow-none">
            <div className="min-h-0 flex-1">
              <CartPanel
                items={cart}
                onRemove={removeFromCart}
                onQtyChange={changeQty}
                subtotal={subtotal}
                ppnAmount={ppnAmount}
                netAmount={netAmount}
                grandTotal={payable}
                toppingMap={toppingMap}
                discount={discount}
              />
            </div>
            <button
              onClick={openCheckout}
              disabled={cart.length === 0 || !storeOpen}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-base font-bold shadow-lg transition ${
                cart.length === 0 || !storeOpen
                  ? "cursor-not-allowed bg-slate-200 text-slate-400 shadow-none"
                  : "bg-green-900 text-white shadow-green-900/20 hover:bg-green-800"
              }`}
            >
              {storeOpen ? (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 3h2l2.4 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6" />
                  <circle cx="10" cy="20" r="1" />
                  <circle cx="18" cy="20" r="1" />
                </svg>
              ) : (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              )}
              {!storeOpen ? "Buka Toko Dulu" : "Proses Pembayaran"}
            </button>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="mt-8">
        <TransactionHistory
          transactions={transactions.map((t) => ({
            id: t.id,
            items: t.items.map((item) => ({
              id: item.id,
              menuItemId: item.menu_item_id,
              name: item.menu_item_name,
              category: "",
              size: item.size as "R" | "L",
              basePrice: item.base_price,
              toppings: item.toppings.map((tp) => tp.topping_id),
              toppingPrice: item.topping_price,
              quantity: item.quantity,
              sugar: item.sugar || undefined,
              ice: item.ice || undefined,
              notes: item.notes || undefined,
              total: item.total,
              toppingNames: item.toppings.map((tp) => tp.topping_name),
            })),
            subtotal: t.subtotal,
            discountAmount: t.discount_amount || 0,
            orderMode: t.order_mode,
            paymentMethod: t.payment_method,
            cashAmount: t.cash_amount,
            change: t.change_amount,
            createdAt: t.created_at,
            is_voided: t.is_voided,
            customerName: t.customer_name || undefined,
            customerPhone: t.customer_phone || undefined,
          }))}
        />
      </div>

      {openItem && (
        <CustomizationModal
          item={openItem}
          isOpen
          onClose={closeCustomization}
          onConfirm={addToCart}
          toppings={toppings}
          menuItems={menuItems}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          isOpen
          onClose={closeCheckout}
          subtotal={payable}
          onConfirm={handleCheckoutConfirm}
        />
      )}

      {receiptData && (
        <Receipt
          items={receiptData.items}
          subtotal={receiptData.subtotal}
          discount={receiptData.discount}
          ppnAmount={receiptData.ppnAmount}
          netAmount={receiptData.netAmount}
          grandTotal={receiptData.grandTotal}
          orderMode={receiptData.orderMode}
          paymentMethod={receiptData.paymentMethod}
          cashAmount={receiptData.cashAmount}
          change={receiptData.change}
          transactionId={receiptData.transactionId}
          customerName={receiptData.customerName}
          customerPhone={receiptData.customerPhone}
          onClose={closeReceipt}
        />
      )}
    </div>
  );
}