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
  options?: Array<{ label: string; values: string[] }>
}

export interface Category {
  id: number
  name: string
  icon?: string
  color?: string
  count?: number
}

export const categories: Category[] = [
  { id: 1, name: "Electronics", icon: "📱", color: "#2874F0" },
  { id: 2, name: "Fashion", icon: "👗", color: "#FF6161" },
  { id: 3, name: "Home & Living", icon: "🏡", color: "#059669" },
  { id: 4, name: "Sports", icon: "🏏", color: "#7c3aed" },
  { id: 5, name: "Books", icon: "📚", color: "#ea580c" },
]

const placeholderImg = "https://placehold.co/400x400/f5f5f5/999999?text=Product"

export const products: Product[] = [
  {
    id: "1", name: "iPhone 15 Pro Max 256GB Natural Titanium", brand: "Apple", category: "electronics",
    price: 134900, originalPrice: 159900, discount: 16, rating: 4.6, reviews: 12453,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "The most powerful iPhone ever with A17 Pro chip, titanium design, and 48MP camera system.",
    features: ["A17 Pro Chip", "48MP Camera System", "Titanium Design", "USB-C", "Action Button", "All-Day Battery Life"],
    colors: ["#3C3C3C", "#F5F5DC", "#1C1C1E", "#4A4A6A"],
    options: [
      { label: "Storage", values: ["256GB", "512GB", "1TB"] },
    ],
  },
  {
    id: "2", name: "Samsung Galaxy S24 Ultra 5G (12GB/256GB)", brand: "Samsung", category: "electronics",
    price: 129999, originalPrice: 149999, discount: 13, rating: 4.5, reviews: 8721,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Galaxy AI is here. Search like never before, Circle to Search, Chat Assist, Live Translate.",
    features: ["Snapdragon 8 Gen 3", "200MP Camera", "Titanium Frame", "S Pen Built-in", "Galaxy AI"],
    colors: ["#1C1C1E", "#F5F5F5", "#E8D5B7", "#5B3A6B"],
    options: [
      { label: "Storage", values: ["256GB", "512GB", "1TB"] },
    ],
  },
  {
    id: "3", name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones", brand: "Sony", category: "electronics",
    price: 24990, originalPrice: 34990, discount: 29, rating: 4.7, reviews: 5432,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Industry-leading noise cancellation with Auto NC Optimizer and crystal clear hands-free calling.",
    features: ["Industry-Leading ANC", "30hr Battery", "Multipoint Connection", "Speak-to-Chat", "Hi-Res Audio"],
    colors: ["#1C1C1E", "#C0C0C0", "#1E3A5F"],
  },
  {
    id: "4", name: "Apple MacBook Air 15\" M3 Chip (8GB/256GB)", brand: "Apple", category: "electronics",
    price: 144900, originalPrice: 164900, discount: 12, rating: 4.8, reviews: 3241,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Strikingly thin. Incredibly powerful. The remarkably thin MacBook Air with the M3 chip.",
    features: ["Apple M3 Chip", "15.3\" Liquid Retina Display", "18hr Battery", "MagSafe Charging", "Fanless Design"],
    colors: ["#C0C0C0", "#1C1C1E", "#F5F5DC", "#1E3A5F"],
  },
  {
    id: "5", name: "boAt Airdopes 141 TWS Earbuds", brand: "boAt", category: "electronics",
    price: 1099, originalPrice: 4490, discount: 76, rating: 4.1, reviews: 234561,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Experience true wireless bliss with ASAP Charge, ENx technology, and 42H total playback.",
    features: ["42H Playtime", "ASAP Charge", "ENx Technology", "IPX4 Water Resistant", "BEAST Mode"],
    colors: ["#1C1C1E", "#FFFFFF", "#1E3A5F", "#FF6161"],
  },
  {
    id: "6", name: "Nike Air Zoom Pegasus 40 Running Shoes", brand: "Nike", category: "fashion",
    price: 8695, originalPrice: 12695, discount: 32, rating: 4.4, reviews: 6789,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "The iconic running shoe that helps you push your limits with responsive foam and secure fit.",
    features: ["React Foam Cushioning", "Engineered Mesh Upper", "Flywire Cables", "Rubber Outsole", "Breathable Design"],
    colors: ["#1C1C1E", "#FFFFFF", "#FF6161", "#4A4A6A", "#059669"],
    options: [
      { label: "Size", values: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"] },
    ],
  },
  {
    id: "7", name: "Levi's 511 Slim Fit Jeans - Dark Indigo", brand: "Levi's", category: "fashion",
    price: 2799, originalPrice: 3999, discount: 30, rating: 4.3, reviews: 4532,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Classic slim fit jeans with a modern feel. Sits below waist, slim through hip and thigh.",
    features: ["Slim Fit", "Stretch Fabric", "5-Pocket Styling", "Button Closure", "Machine Washable"],
    colors: ["#1C3B6B", "#2C2C2C", "#4A4A6A"],
    options: [
      { label: "Size", values: ["28", "30", "32", "34", "36"] },
    ],
  },
  {
    id: "8", name: "Prestige Iris 750W Mixer Grinder", brand: "Prestige", category: "home-living",
    price: 3499, originalPrice: 5995, discount: 42, rating: 4.2, reviews: 8901,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Powerful 750W motor mixer grinder with 3 stainless steel jars for all your kitchen needs.",
    features: ["750W Powerful Motor", "3 SS Jars", "Super Efficient Blade System", "Anti-skid Feet", "2 Year Warranty"],
    colors: ["#FFFFFF", "#1C1C1E", "#FF6161"],
  },
  {
    id: "9", name: "Milton Thermosteel Flask 1L", brand: "Milton", category: "home-living",
    price: 849, originalPrice: 1699, discount: 50, rating: 4.1, reviews: 12345,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Keep your beverages hot or cold for 24 hours with double-wall vacuum insulation.",
    features: ["24hr Hot/Cold", "Double Wall Vacuum", "Stainless Steel Interior", "Leak Proof", "BPA Free"],
    colors: ["#C0C0C0", "#1C1C1E", "#1E3A5F"],
  },
  {
    id: "10", name: "Yoga Mat 6mm Premium Anti-Skid", brand: "Boldfit", category: "sports",
    price: 699, originalPrice: 1999, discount: 65, rating: 4.3, reviews: 34567,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Extra thick 6mm yoga mat with anti-skid surface for comfortable workouts at home or gym.",
    features: ["6mm Extra Thick", "Anti-Skid Surface", "Moisture Resistant", "Lightweight", "Carry Strap Included"],
    colors: ["#7C3AED", "#FF6161", "#059669", "#1E3A5F", "#1C1C1E"],
  },
  {
    id: "11", name: "SS Cricket Bat English Willow Pro", brand: "SS", category: "sports",
    price: 7499, originalPrice: 12999, discount: 42, rating: 4.5, reviews: 1234,
    image: placeholderImg, images: [placeholderImg, placeholderImg, placeholderImg, placeholderImg],
    inStock: true, description: "Professional grade English willow cricket bat with thick edges and sweet spot.",
    features: ["English Willow", "Thick Edges", "Full Size SH", "Short Handle", "Comes with Bat Cover"],
    colors: [],
    options: [
      { label: "Weight", values: ["2lb 8oz", "2lb 9oz", "2lb 10oz"] },
    ],
  },
  {
    id: "12", name: "Atomic Habits by James Clear (Paperback)", brand: "Penguin", category: "books",
    price: 359, originalPrice: 699, discount: 49, rating: 4.8, reviews: 45678,
    image: placeholderImg, images: [placeholderImg],
    inStock: true, description: "An easy & proven way to build good habits & break bad ones. #1 NYT Bestseller.",
    features: ["Paperback", "#1 NYT Bestseller", "400 Pages", "2018 Edition", "English"],
    colors: [],
  },
]
