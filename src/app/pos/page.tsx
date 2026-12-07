"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  PPN_RATE,
  SHOP_TAGLINE,
  MenuItem,
  Topping,
} from "@/data/menu";
import CategoryFilter from "@/components/CategoryFilter";
import CartPanel from "@/components/CartPanel";
import CustomizationModal from "@/components/CustomizationModal";
import CheckoutModal from "@/components/CheckoutModal";
import Receipt from "@/components/Receipt";
import TransactionHistory from "@/components/TransactionHistory";
import { useRouter } from "next/navigation";

type MenuItemData = {
  id: string;
  store_id: string;
  category_id: string;
  category_name: string;
  name: string;
  price_r: number;
  price_l: number;
  image_url: string | null;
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
  ppnAmount: number;
  netAmount: number;
  grandTotal: number;
  orderMode: string;
  paymentMethod: string;
  cashAmount: number;
  change: number;
  transactionId: string;
};

type TransactionListItem = {
  id: string;
  store_id: string;
  user_id: string;
  order_mode: string;
  payment_method: string;
  subtotal: number;
  ppn_amount: number;
  net_amount: number;
  grand_total: number;
  cash_amount: number;
  change_amount: number;
  is_voided: number;
  created_at: string;
  cashier_name: string;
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

  // Load session + menu data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [meRes, menuRes, toppingsRes, txRes] =
          await Promise.all([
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
            data.map(
              (t: { id: string; name: string; price: number }) => ({
                id: t.id,
                name: t.name,
                price: t.price,
              })
            )
          );
        }

        if (menuRes.ok) {
          const rawItems = await menuRes.json();
          const transformed: MenuItem[] = rawItems.map(
            (item: MenuItemData) => ({
              id: item.id,
              name: item.name,
              category: item.category_name,
              priceR: item.priceR ?? item.price_r,
              priceL: item.priceL ?? item.price_l,
              image: item.image_url || undefined,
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
            // API empty (e.g. Vercel no-persist): fall back to localStorage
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
      } catch (err) {
        console.error("Failed to load data", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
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
    const q = search.toLowerCase();
    return menuItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [menuItems, search]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.total, 0),
    [cart]
  );

  const ppnAmount = useMemo(() => {
    return Math.round((subtotal / (1 + PPN_RATE)) * PPN_RATE);
  }, [subtotal]);

  const netAmount = useMemo(() => subtotal - ppnAmount, [subtotal, ppnAmount]);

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
        const total =
          (item.basePrice + item.toppingPrice) * newQty;
        return { ...item, quantity: newQty, total };
      })
    );
  }, []);

  const openCustomization = (item: MenuItem) => {
    setOpenItem(item);
  };

  const closeCustomization = () => {
    setOpenItem(null);
  };

  const openCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutOpen(true);
  };

  const closeCheckout = () => {
    setCheckoutOpen(false);
  };

  const handleCheckoutConfirm = async (data: {
    orderMode: string;
    paymentMethod: string;
    cashAmount: number;
    change: number;
  }) => {
    const ppnAmount = Math.round((subtotal / (1 + PPN_RATE)) * PPN_RATE);
    const netAmount = subtotal - ppnAmount;

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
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
          })),
          orderMode: data.orderMode,
          paymentMethod: data.paymentMethod,
          cashAmount: data.cashAmount,
          changeAmount: data.change,
          subtotal,
          ppnAmount,
          netAmount,
          grandTotal: subtotal,
        }),
      });

      if (!res.ok) throw new Error("Gagal menyimpan transaksi");

      const tx = await res.json();

      setReceiptData({
        items: [...cart],
        subtotal,
        ppnAmount,
        netAmount,
        grandTotal: subtotal,
        orderMode: data.orderMode,
        paymentMethod: data.paymentMethod,
        cashAmount: data.cashAmount,
        change: data.change,
        transactionId: tx.id,
      });
      setCart([]);
      setCheckoutOpen(false);

      // Build transaction record for history + localStorage persistence
      const newTx: TransactionListItem = {
        id: tx.id,
        store_id: user?.storeId || "",
        user_id: user?.userId || "",
        order_mode: data.orderMode,
        payment_method: data.paymentMethod,
        subtotal,
        ppn_amount: ppnAmount,
        net_amount: netAmount,
        grand_total: subtotal,
        cash_amount: data.cashAmount,
        change_amount: data.change,
        is_voided: 0,
        created_at: new Date().toISOString(),
        cashier_name: user?.username || "",
        items: cart.map((item) => ({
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

      // Try API refresh, but do not overwrite local state if API is empty
      try {
        const txRes = await fetch("/api/transactions");
        if (txRes.ok) {
          const apiData = await txRes.json();
          if (apiData && apiData.length > 0) {
            setTransactions(apiData);
            try {
              localStorage.setItem(
                TX_STORAGE_KEY,
                JSON.stringify(apiData)
              );
            } catch {}
          }
        }
      } catch {}
    } catch (err) {
      alert("Gagal menyimpan transaksi: " + err);
    }
  };

  const closeReceipt = () => {
    setReceiptData(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="text-green-900 font-medium">Memuat data...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center">
        <div className="text-green-900 font-medium">Sesi tidak valid, silakan login ulang</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 text-green-900">
      {/* Header */}
      <header className="bg-white border-b border-green-100 px-6 py-4 sticky top-0 z-40 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-900 flex items-center justify-center text-white font-bold text-xl">
              M
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                {user.storeName || "M - Tea For Every Mood"}
              </h1>
              <p className="text-xs text-green-500 uppercase tracking-wider font-semibold">
                {SHOP_TAGLINE}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-green-600">
            <span>👤 {user.username} ({user.role})</span>
            <span>📍 {user.storeName}</span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded border border-green-200 bg-white text-green-700 font-medium text-xs hover:bg-green-50"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 p-4 md:p-6">
        {/* Search */}
        <div className="mb-6 relative">
          <input
            type="text"
            placeholder="Cari menu atau kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-green-200 bg-white text-green-900 focus:ring-2 focus:ring-green-500 outline-none text-sm"
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-green-400 text-sm">
            🔍
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Menu Catalog */}
          <div className="lg:col-span-8">
            <CategoryFilter
              items={filteredItems}
              onAdd={openCustomization}
            />
          </div>

          {/* Cart Panel */}
          <div className="lg:col-span-4">
            <div className="sticky top-5">
              <CartPanel
                items={cart}
                onRemove={removeFromCart}
                onQtyChange={changeQty}
                subtotal={subtotal}
                ppnAmount={ppnAmount}
                netAmount={netAmount}
                grandTotal={subtotal}
                toppingMap={toppingMap}
              />
              <div className="mt-4">
                <button
                  onClick={openCheckout}
                  disabled={cart.length === 0}
                  className={`w-full py-4 rounded-xl font-bold text-lg transition ${
                    cart.length === 0
                      ? "bg-green-200 text-green-400 cursor-not-allowed"
                      : "bg-green-900 text-white hover:bg-green-800"
                  }`}
                >
                  Proses Pembayaran
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction History */}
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
              orderMode: t.order_mode,
              paymentMethod: t.payment_method,
              cashAmount: t.cash_amount,
              change: t.change_amount,
              createdAt: t.created_at,
              is_voided: t.is_voided,
            }))}
          />
        </div>
      </div>

      {/* Modals */}
      {openItem && (
        <CustomizationModal
          item={openItem}
          isOpen
          onClose={closeCustomization}
          onConfirm={addToCart}
          toppings={toppings}
        />
      )}

      {checkoutOpen && (
        <CheckoutModal
          isOpen
          onClose={closeCheckout}
          subtotal={subtotal}
          onConfirm={handleCheckoutConfirm}
        />
      )}

      {receiptData && (
        <Receipt
          items={receiptData.items}
          subtotal={receiptData.subtotal}
          ppnAmount={receiptData.ppnAmount}
          netAmount={receiptData.netAmount}
          grandTotal={receiptData.grandTotal}
          orderMode={receiptData.orderMode}
          paymentMethod={receiptData.paymentMethod}
          cashAmount={receiptData.cashAmount}
          change={receiptData.change}
          transactionId={receiptData.transactionId}
          onClose={closeReceipt}
        />
      )}
    </div>
  );
}
