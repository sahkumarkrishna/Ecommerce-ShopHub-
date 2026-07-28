import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { FiChevronRight } from "react-icons/fi"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"

interface Category {
  id: number
  name: string
  icon?: string
  color?: string
  count?: number
  slug?: string
}

const defaultIcons: Record<string, { icon: string; color: string }> = {
  electronics: { icon: "📱", color: "#2874F0" },
  fashion: { icon: "👗", color: "#FF6161" },
  "home-living": { icon: "🏡", color: "#059669" },
  sports: { icon: "🏏", color: "#7c3aed" },
  books: { icon: "📚", color: "#ea580c" },
}

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function fetchCategories() {
      try {
        const res = await api.getPublicCategories() as any
        if (!cancelled && res?.data) {
          const cats = res.data.map((c: any) => {
            const slug = (c.name || "").toLowerCase().replace(/ & /g, "-").replace(/\s+/g, "-")
            const fallback = defaultIcons[slug] || { icon: "🛍️", color: "#6366f1" }
            return {
              id: c.id,
              name: c.name,
              icon: fallback.icon,
              color: fallback.color,
              count: c.productCount || c.product_count || 0,
              slug,
            }
          })
          if (cats.length > 0) setCategories(cats)
        }
      } catch { /* keep fallback */ }
      finally { if (!cancelled) setLoading(false) }
    }
    fetchCategories()
    return () => { cancelled = true }
  }, [])

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">All Categories</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-2 text-base font-bold text-gray-900">All Categories</h1>
        <p className="mb-6 text-sm text-gray-500">Browse through our wide range of categories</p>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="animate-pulse rounded-sm border border-gray-200 bg-white p-6">
                <div className="mx-auto size-20 rounded-full bg-gray-200" />
                <div className="mt-3 mx-auto h-4 w-24 rounded bg-gray-200" />
                <div className="mt-1 mx-auto h-3 w-16 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => {
              const slug = cat.slug || cat.name.toLowerCase().replace(/ & /g, "-")
              const color = cat.color || "#6366f1"
              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${slug}`}
                >
                  <Card className="group cursor-pointer border-gray-200 transition-all duration-200 hover:shadow-md h-full">
                    <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                      <div
                        className="flex size-20 items-center justify-center rounded-full text-4xl transition-transform group-hover:scale-110"
                        style={{ backgroundColor: `${color}10` }}
                      >
                        {cat.icon}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-800 group-hover:text-[#2874F0] transition-colors">{cat.name}</h3>
                        <p className="mt-1 text-xs text-gray-400">{(cat.count ?? 0).toLocaleString()} products</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
