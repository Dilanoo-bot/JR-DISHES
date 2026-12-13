/** Local copy of the seeded menu — used as fallback if Supabase isn't configured yet,
 *  and as the source of truth when seeding the DB. Prices always come from the DB
 *  when available (owner dashboard can change them). */

export type MenuItem = {
  id: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
};

export const FALLBACK_MENU: MenuItem[] = [
  // Main Dishes
  { id: "ugali-plain", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Plain", description: "Ugali served plain — a hearty Kenyan classic.", price: 30, imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-fish", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Fish", description: "Ugali served with fresh fried fish.", price: 150, imageUrl: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-matumbo", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Matumbo", description: "Ugali served with tasty matumbo (tripe) stew.", price: 120, imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-omena", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Omena", description: "Ugali served with omena (small silver fish).", price: 100, imageUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-kienyeji-mboga", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Kienyeji Mboga", description: "Ugali served with traditional kienyeji vegetables.", price: 100, imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4239?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-kuku", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Kuku", description: "Ugali served with kuku (chicken) stew.", price: 200, imageUrl: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "ugali-ndengu", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Ugali Ndengu", description: "Ugali served with ndengu (green grams) stew.", price: 80, imageUrl: "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "chapati-maharagwe", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Chapati Maharagwe", description: "Soft chapati served with maharagwe (beans) curry.", price: 100, imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "fried-chicken-only", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Fried Chicken Only", description: "Crispy golden fried chicken pieces.", price: 250, imageUrl: "https://images.unsplash.com/photo-1562967914-608f82629710?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "pilau", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Pilau", description: "Aromatic Kenyan pilau rice with spices.", price: 120, imageUrl: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "rice-plain", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Rice Plain", description: "Steamed plain rice.", price: 70, imageUrl: "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "rice-ndengu", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Rice Ndengu", description: "Rice served with ndengu (green grams) stew.", price: 100, imageUrl: "https://images.unsplash.com/photo-1596797038530-2c10722ba65?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "chapati-ndengu", categorySlug: "main-dishes", categoryName: "Main Dishes", name: "Chapati + Ndengu", description: "Chapati served with ndengu stew.", price: 80, imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  // Breakfast
  { id: "sausage", categorySlug: "breakfast", categoryName: "Breakfast", name: "Sausage", description: "Grilled sausage.", price: 50, imageUrl: "https://images.unsplash.com/photo-1521390188846-e2a3a97453a0?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "smokie", categorySlug: "breakfast", categoryName: "Breakfast", name: "Smokie", description: "Hot smokie with kachumbari.", price: 40, imageUrl: "https://images.unsplash.com/photo-1576107232684-1279f390859f?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "fried-eggs", categorySlug: "breakfast", categoryName: "Breakfast", name: "Fried Eggs (2)", description: "Two fried eggs, cooked fresh.", price: 60, imageUrl: "https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "mandazi", categorySlug: "breakfast", categoryName: "Breakfast", name: "Mandazi", description: "Fresh golden mandazi.", price: 5, imageUrl: "https://images.unsplash.com/photo-1600112355360-4b1a542b7e2f?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "chapati", categorySlug: "breakfast", categoryName: "Breakfast", name: "Chapati", description: "Soft layered chapati.", price: 20, imageUrl: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  // Snacks & Sides
  { id: "chips-small", categorySlug: "snacks-sides", categoryName: "Snacks & Sides", name: "Chips (Small)", description: "Small portion of golden fries.", price: 70, imageUrl: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "chips-large", categorySlug: "snacks-sides", categoryName: "Snacks & Sides", name: "Chips (Large)", description: "Large portion of golden fries.", price: 100, imageUrl: "https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "chips-masala", categorySlug: "snacks-sides", categoryName: "Snacks & Sides", name: "Chips Masala", description: "Fries tossed in spicy masala sauce.", price: 150, imageUrl: "https://images.unsplash.com/photo-1576107232274-2a9f9b12b5e0?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "samosa", categorySlug: "snacks-sides", categoryName: "Snacks & Sides", name: "Samosa", description: "Crispy vegetable samosa.", price: 10, imageUrl: "https://images.unsplash.com/photo-1601050690597-3a3e5b9e4c1f?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "beef-samosa", categorySlug: "snacks-sides", categoryName: "Snacks & Sides", name: "Beef Samosa", description: "Crispy samosa filled with spiced beef.", price: 30, imageUrl: "https://images.unsplash.com/photo-1615297928064-24977384d0da?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  // Drinks
  { id: "tea", categorySlug: "drinks", categoryName: "Drinks", name: "Tea", description: "Hot Kenyan chai.", price: 20, imageUrl: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "special-tea", categorySlug: "drinks", categoryName: "Drinks", name: "Special Tea", description: "Chai with extra milk, spices and love.", price: 80, imageUrl: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "black-coffee", categorySlug: "drinks", categoryName: "Drinks", name: "Black Coffee", description: "Strong black coffee.", price: 30, imageUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80&auto=format&fit=crop", isAvailable: true },
  { id: "white-coffee", categorySlug: "drinks", categoryName: "Drinks", name: "White Coffee", description: "Coffee with creamy milk.", price: 80, imageUrl: "https://images.unsplash.com/photo-1541167760496-1628856abb77?w=600&q=80&auto=format&fit=crop", isAvailable: true },
];

export const CATEGORIES = [
  { slug: "main-dishes", name: "Main Dishes" },
  { slug: "breakfast", name: "Breakfast" },
  { slug: "snacks-sides", name: "Snacks & Sides" },
  { slug: "drinks", name: "Drinks" },
];
