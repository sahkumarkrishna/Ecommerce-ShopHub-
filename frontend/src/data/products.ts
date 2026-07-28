export interface Product {
  id: string
  name: string
  brand: string
  category: string
  price: number
  originalPrice: number
  discount: number
  rating: number
  reviews: number
  image: string
  images: string[]
  inStock: boolean
  description: string
  features: string[]
  colors: string[]
  tags?: string[]
  specs?: Array<{ label: string; value: string }>
  options?: Array<{ label: string; values: string[] }>
}

export interface Category {
  id: number
  name: string
  icon?: string
  color?: string
  count?: number
}

export const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5f5f5/999999?text=Product"

export function mapApiProduct(p: any): Product {
  const price = Number(p.price)
  const compareAt = Number(p.compareAtPrice) || price
  const discount = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0
  let imgs: string[] = []
  try {
    const raw = typeof p.images === "string" ? JSON.parse(p.images) : Array.isArray(p.images) ? p.images : []
    imgs = raw.map((img: any) => typeof img === "string" ? img : img?.url || "").filter(Boolean)
  } catch { imgs = [] }
  if (imgs.length === 0) imgs = [PLACEHOLDER_IMG]
  let colors: string[] = []
  try {
    const rawColors = typeof p.availableColors === "string" ? JSON.parse(p.availableColors) : Array.isArray(p.availableColors) ? p.availableColors : []
    colors = rawColors.map((c: any) => typeof c === "string" ? c : c?.hexCode || c?.name || "").filter(Boolean)
  } catch { colors = [] }
  let options: Array<{ label: string; values: string[] }> | undefined
  try {
    if (typeof p.availableSizes === "string") {
      const parsed = JSON.parse(p.availableSizes)
      if (Array.isArray(parsed) && parsed.length > 0) options = [{ label: "Size", values: parsed.map(String) }]
    } else if (Array.isArray(p.availableSizes) && p.availableSizes.length > 0) {
      options = [{ label: "Size", values: p.availableSizes.map(String) }]
    }
  } catch { /* skip */ }
  let features: string[] = []
  try {
    features = typeof p.features === "string" ? JSON.parse(p.features) : Array.isArray(p.features) ? p.features : []
  } catch { features = [] }
  if (features.length === 0) {
    try {
      features = typeof p.tags === "string" ? JSON.parse(p.tags) : Array.isArray(p.tags) ? p.tags : []
    } catch { /* skip */ }
  }
  return {
    id: String(p.id), name: p.name || "", brand: p.brand || "",
    category: (p.category || "").toLowerCase().replace(/\s+/g, "-"),
    price, originalPrice: compareAt, discount,
    rating: Number(p.rating) || 4.0, reviews: Number(p.totalSold) || 0,
    image: imgs[0], images: imgs,
    inStock: p.trackInventory !== false ? (p.stock || 0) > 0 : true,
    description: p.description || "", features, colors, options,
  }
}
