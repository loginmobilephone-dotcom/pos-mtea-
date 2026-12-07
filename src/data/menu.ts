export type Category =
  | "Original Tea"
  | "Latte"
  | "High Fruit Tea"
  | "Fruit Tea"
  | "Yogurt Tea"
  | "Milk Tea"
  | "Topping";

export interface Topping {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: Category;
  priceR: number;
  priceL: number;
  image?: string;
}

export const TOPPINGS: Topping[] = [
  { id: "bubble", name: "Original Bubble", price: 5000 },
  { id: "egg-pudding", name: "Egg Pudding", price: 5000 },
  { id: "grass-jelly", name: "Grass Jelly", price: 5000 },
  { id: "rainbow-jelly", name: "Rainbow Jelly", price: 5000 },
  { id: "popping-pearls", name: "Popping Pearls", price: 5000 },
  { id: "redbean", name: "Redbean", price: 5000 },
];

export const MENU_ITEMS: MenuItem[] = [
  // Original Tea
  { id: "black-ice-tea", name: "Black Ice Tea", category: "Original Tea", priceR: 12000, priceL: 15000, image: "https://picsum.photos/seed/black-ice-tea/300/300" },
  { id: "jasmine-ice-tea", name: "Jasmine Ice Tea", category: "Original Tea", priceR: 15000, priceL: 18000, image: "https://picsum.photos/seed/jasmine-ice-tea/300/300" },
  { id: "oolong-ice-tea", name: "Oolong Ice Tea", category: "Original Tea", priceR: 15000, priceL: 18000, image: "https://picsum.photos/seed/oolong-ice-tea/300/300" },
  // Latte
  { id: "milk-latte-bubble", name: "Milk Latte Bubble", category: "Latte", priceR: 25000, priceL: 28000, image: "https://picsum.photos/seed/milk-latte-bubble/300/300" },
  { id: "matcha-latte-redbean", name: "Matcha Latte Red Bean", category: "Latte", priceR: 28000, priceL: 31000, image: "https://picsum.photos/seed/matcha-latte-redbean/300/300" },
  // High Fruit Tea
  { id: "sweet-summer-tea", name: "Sweet Summer Tea", category: "High Fruit Tea", priceR: 22000, priceL: 25000, image: "https://picsum.photos/seed/sweet-summer-tea/300/300" },
  // Fruit Tea
  { id: "passion-fruit-ice-tea", name: "Passion Fruit Ice Tea", category: "Fruit Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/passion-fruit-ice-tea/300/300" },
  { id: "strawberry-ice-tea", name: "Strawberry Ice Tea", category: "Fruit Tea", priceR: 21000, priceL: 24000, image: "https://picsum.photos/seed/strawberry-ice-tea/300/300" },
  { id: "mango-ice-tea", name: "Mango Ice Tea", category: "Fruit Tea", priceR: 21000, priceL: 24000, image: "https://picsum.photos/seed/mango-ice-tea/300/300" },
  // Yogurt Tea
  { id: "yogurt-black-tea", name: "Yogurt Black Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/yogurt-black-tea/300/300" },
  { id: "yogurt-green-tea", name: "Yogurt Green Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/yogurt-green-tea/300/300" },
  { id: "yogurt-oolong-tea", name: "Yogurt Oolong Tea", category: "Yogurt Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/yogurt-oolong-tea/300/300" },
  // Milk Tea
  { id: "original-milk-tea", name: "Original Milk Tea", category: "Milk Tea", priceR: 15000, priceL: 18000, image: "https://picsum.photos/seed/original-milk-tea/300/300" },
  { id: "jasmine-milk-tea", name: "Jasmine Milk Tea", category: "Milk Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/jasmine-milk-tea/300/300" },
  { id: "oolong-milk-tea", name: "Oolong Milk Tea", category: "Milk Tea", priceR: 18000, priceL: 21000, image: "https://picsum.photos/seed/oolong-milk-tea/300/300" },
  { id: "taro-milk-tea", name: "Taro Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000, image: "https://picsum.photos/seed/taro-milk-tea/300/300" },
  { id: "honeydew-milk-tea", name: "Honeydew Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000, image: "https://picsum.photos/seed/honeydew-milk-tea/300/300" },
  { id: "chocolate-milk-tea", name: "Chocolate Milk Tea", category: "Milk Tea", priceR: 21000, priceL: 24000, image: "https://picsum.photos/seed/chocolate-milk-tea/300/300" },
];

export const CATEGORIES: Category[] = [
  "Original Tea",
  "Latte",
  "High Fruit Tea",
  "Fruit Tea",
  "Yogurt Tea",
  "Milk Tea",
];

export const SUGAR_OPTIONS = ["Normal", "Less Sugar", "Extra Sugar", "No Sugar"];
export const ICE_OPTIONS = ["Normal", "Less Ice", "Extra Ice", "No Ice"];

export const ORDER_MODES = ["Dine-in", "Takeaway", "Layanan Pesan"];
export const PAYMENT_METHODS = ["Tunai", "QRIS", "Transfer / E-Wallet"];

export const SHOP_NAME = "M - Tea For Every Mood";
export const SHOP_TAGLINE = "TEA FOR EVERY MOOD";
export const SHOP_PHONE = "+62 0123 4567 890";
export const TOPPING_PRICE = 5000;
export const PPN_RATE = 0.11;

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);
}
