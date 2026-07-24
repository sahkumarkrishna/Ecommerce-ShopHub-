import { Link } from "react-router-dom"
import { FiChevronRight } from "react-icons/fi"
import { Card, CardContent } from "@/components/ui/card"
import { categories } from "@/data/products"

export default function Categories() {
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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.name.toLowerCase().replace(/ & /g, "-")}`}
            >
              <Card className="group cursor-pointer border-gray-200 transition-all duration-200 hover:shadow-md h-full">
                <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
                  <div
                    className="flex size-20 items-center justify-center rounded-full text-4xl transition-transform group-hover:scale-110"
                    style={{ backgroundColor: `${cat.color}10` }}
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
          ))}
        </div>
      </div>
    </div>
  )
}
