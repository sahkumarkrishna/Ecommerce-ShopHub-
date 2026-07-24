import { Link } from "react-router-dom"
import { FiTrash2, FiShoppingCart, FiHeart, FiChevronRight, FiStar } from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { products } from "@/data/products"
import { useCart } from "@/hooks/use-cart"
import { useWishlist } from "@/hooks/use-wishlist"
import { toast } from "@/hooks/use-toast"

export default function Wishlist() {
  const { ids, toggleWishlist } = useWishlist()
  const { addItem } = useCart()
  const wishlistItems = products.filter((p) => ids.includes(p.id))

  const handleRemove = (product: (typeof products)[0]) => {
    toggleWishlist(product.id)
    toast(`"${product.name.slice(0, 30)}..." removed from Wishlist`, "info")
  }

  const handleMoveToCart = (product: (typeof products)[0]) => {
    addItem({ id: product.id, name: product.name, price: product.price, image: product.image })
    toggleWishlist(product.id)
    toast(`"${product.name.slice(0, 30)}..." moved to Cart`)
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b border-gray-200">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
            <Link to="/" className="hover:text-[#2874F0]">Home</Link>
            <FiChevronRight className="size-3" />
            <span className="font-medium text-gray-800">Wishlist</span>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-20">
          <span className="mb-4 text-6xl">💔</span>
          <h2 className="text-lg font-bold text-gray-900">Your wishlist is empty!</h2>
          <p className="mt-1 text-sm text-gray-500">Save items that you like in your wishlist.</p>
          <Link to="/shop">
            <Button className="mt-6 rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] font-semibold">
              Continue Shopping
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">My Wishlist ({wishlistItems.length})</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="mb-4 flex items-center gap-2">
          <FiHeart className="size-5 text-[#FF6161]" />
          <h1 className="text-base font-bold text-gray-900">My Wishlist ({wishlistItems.length})</h1>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {wishlistItems.map((product) => (
            <Card key={product.id} className="group overflow-hidden border-gray-200 transition-all duration-200 hover:shadow-md">
              <div className="relative bg-gray-50 p-4">
                <Badge className="absolute left-2 top-2 z-10 bg-[#FF6161] text-white text-[10px] rounded-sm">-{product.discount}%</Badge>
                <button
                  onClick={() => handleRemove(product)}
                  className="absolute right-2 top-2 z-10"
                >
                  <FiTrash2 className="size-4 text-gray-400 hover:text-[#FF6161] transition-colors" />
                </button>
                <Link to={`/product/${product.id}`}>
                  <img src={product.image} alt={product.name} className="mx-auto h-40 w-full object-contain transition-transform group-hover:scale-105" />
                </Link>
              </div>
              <CardContent className="p-3">
                <p className="text-[11px] font-medium text-gray-500">{product.brand}</p>
                <Link to={`/product/${product.id}`}>
                  <h3 className="mt-0.5 line-clamp-2 text-[13px] font-medium text-gray-800 hover:text-[#2874F0] leading-tight">{product.name}</h3>
                </Link>
                <div className="mt-1.5 flex items-center gap-1">
                  <div className="flex items-center gap-0.5 rounded-sm bg-green-50 px-1.5 py-0.5 text-[11px] font-semibold text-green-700">
                    <FiStar className="size-3 fill-green-500 text-green-500" />{product.rating}
                  </div>
                  <span className="text-[11px] text-gray-400">({product.reviews.toLocaleString()})</span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-[15px] font-bold text-gray-900">₹{product.price}</span>
                  <span className="text-[12px] text-gray-400 line-through">₹{product.originalPrice}</span>
                  <span className="text-[11px] font-semibold text-green-600">{product.discount}% off</span>
                </div>
                <Button
                  className="mt-2.5 w-full rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] font-semibold"
                  size="sm"
                  onClick={() => handleMoveToCart(product)}
                >
                  <FiShoppingCart className="size-3.5 mr-1" /> Move to Cart
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
