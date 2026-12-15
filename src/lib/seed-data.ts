import { verifyPassword } from "@/lib/password";
import { MENU_ITEMS, TOPPINGS, CATEGORIES, PPN_RATE, SHOP_NAME, SHOP_TAGLINE, SHOP_PHONE } from "@/data/menu";

export const SEED_STORE = {
  id: "store_default",
  name: SHOP_NAME,
  address: "",
  phone: SHOP_PHONE,
  tagline: SHOP_TAGLINE,
  logo_url: "",
  ppn_rate: PPN_RATE,
  is_active: 1,
  created_at: new Date().toISOString(),
};

export const SEED_USERS = [
  {
    id: "user_admin",
    store_id: "store_default",
    username: "admin",
    password_hash: "admin123",
    role: "admin",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "user_kasir",
    store_id: "store_default",
    username: "kasir",
    password_hash: "kasir123",
    role: "kasir",
    is_active: 1,
    created_at: new Date().toISOString(),
  },
];

export const SEED_CATEGORIES = CATEGORIES.map((name, i) => ({
  id: "cat_" + i,
  store_id: "store_default",
  name,
  created_at: new Date().toISOString(),
}));

export const SEED_TOPPINGS = TOPPINGS.map((t, i) => ({
  id: "top_" + i,
  store_id: "store_default",
  name: t.name,
  price: t.price,
  is_active: 1,
  created_at: new Date().toISOString(),
}));

export const SEED_MENU_ITEMS = MENU_ITEMS.map((item, i) => {
  const cat = SEED_CATEGORIES.find((c) => c.name === item.category);
  return {
    id: "item_" + i,
    store_id: "store_default",
    category_id: cat?.id || "cat_0",
    category_name: item.category,
    name: item.name,
    price_r: item.priceR,
    price_l: item.priceL,
    image_url: item.image || "",
    is_active: 1,
    created_at: new Date().toISOString(),
  };
});

export function getSeedMenuItems() {
  return SEED_MENU_ITEMS.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category_name,
    priceR: item.price_r,
    priceL: item.price_l,
    image: item.image_url,
  }));
}

export function getSeedCategories() {
  return SEED_CATEGORIES;
}

export function getSeedToppings() {
  return SEED_TOPPINGS;
}

export async function findSeedUser(username: string, password: string) {
  const user = SEED_USERS.find((u) => u.username === username);
  if (!user) return null;
  
  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) return null;
  
  const store = SEED_STORE;
  return {
    id: user.id,
    userId: user.id,
    storeId: user.store_id,
    storeName: store.name,
    username: user.username,
    role: user.role,
  };
}