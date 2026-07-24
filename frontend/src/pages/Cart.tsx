import { Link, useNavigate } from "react-router-dom"
import {
  FiTrash2, FiMinus, FiPlus, FiShield, FiChevronRight,
  FiTag, FiGift, FiTruck, FiRotateCcw, FiClock,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/hooks/use-cart"
import { toast } from "@/hooks/use-toast"

export default function Cart() {
  const { items, updateQuantity, removeItem, cartTotal } = useCart()
  const navigate = useNavigate()
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0)
  const delivery = cartTotal > 499 ? 0 : 49
  const packagingFee = 69
  const totalDiscount = items.reduce(
    (acc, item) => acc + (item.price * 0.6) * item.quantity,
    0
  )

  function handleRemove(id: string, name: string) {
    removeItem(id)
    toast(`"${name.slice(0, 30)}..." removed from cart`, "info")
  }

  function handlePlaceOrder() {
    navigate("/checkout")
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b border-gray-200">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
            <Link to="/" className="hover:text-[#2874F0]">Home</Link>
            <FiChevronRight className="size-3" />
            <span className="font-medium text-gray-800">Cart</span>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-20">
          <span className="mb-4 text-6xl">🛒</span>
          <h2 className="text-lg font-bold text-gray-900">Your cart is empty!</h2>
          <p className="mt-1 text-sm text-gray-500">Add items to it now.</p>
          <Link to="/shop">
            <Button className="mt-6 rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] font-semibold">
              Shop Now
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
          <span className="font-medium text-gray-800">My Cart ({totalItems})</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          {/* Cart Items */}
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id} className="border-gray-200">
                <CardContent className="flex gap-4 p-4">
                  <Link to={`/product/${item.id}`} className="shrink-0">
                    <img src={item.image} alt={item.name} className="h-24 w-24 bg-gray-50 object-contain p-1" />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/product/${item.id}`} className="text-sm font-medium text-gray-800 hover:text-[#2874F0] line-clamp-2">
                        {item.name}
                      </Link>
                      <button
                        onClick={() => handleRemove(item.id, item.name)}
                        className="shrink-0 text-gray-400 transition-colors hover:text-[#FF6161]"
                      >
                        <FiTrash2 className="size-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-green-600 font-semibold">Seller: ShopHub Assured</p>
                    <div className="mt-2 flex items-center gap-4">
                      <div className="inline-flex items-center border border-gray-200">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex size-7 items-center justify-center text-gray-600 hover:bg-gray-50"
                        >
                          <FiMinus className="size-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex size-7 items-center justify-center text-gray-600 hover:bg-gray-50"
                        >
                          <FiPlus className="size-3" />
                        </button>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-gray-900">₹{(item.price * item.quantity).toLocaleString()}</span>
                        <span className="text-xs text-gray-400 line-through">₹{(item.price * 2.5 * item.quantity).toFixed(0)}</span>
                        <span className="text-[11px] font-semibold text-green-600">60% off</span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-gray-500">
                      <span className="flex items-center gap-1"><FiClock className="size-3" /> Delivery in 1 day</span>
                      <span className="flex items-center gap-1"><FiTruck className="size-3" /> Free</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Place Order - Mobile */}
            <div className="sticky bottom-0 border border-gray-200 bg-white p-3 lg:hidden">
              <Button
                className="w-full rounded-sm bg-[#FF6161] text-white hover:bg-[#e55555] font-semibold"
                size="lg"
                onClick={handlePlaceOrder}
              >
                PLACE ORDER
              </Button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="space-y-3">
            <Card className="border-gray-200">
              <CardContent className="p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900 uppercase">Price Details</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Price ({totalItems} items)</span>
                    <span className="font-medium">₹{(cartTotal + totalDiscount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Discount</span>
                    <span className="font-medium text-green-600">-₹{totalDiscount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Delivery Charges</span>
                    <span className={`font-medium ${delivery === 0 ? "text-green-600" : ""}`}>
                      {delivery === 0 ? "FREE" : `₹${delivery}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Secured Packaging Fee</span>
                    <span className="font-medium">₹{packagingFee}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base">
                    <span className="font-bold text-gray-900">Total Amount</span>
                    <span className="font-bold text-gray-900">₹{(cartTotal + delivery + packagingFee).toLocaleString()}</span>
                  </div>
                </div>
                <div className="mt-3 rounded-sm bg-green-50 px-3 py-2 text-xs text-green-700 font-medium">
                  You will save ₹{totalDiscount.toLocaleString()} on this order
                </div>
                <Button
                  className="mt-4 w-full rounded-sm bg-[#FF6161] text-white hover:bg-[#e55555] font-semibold"
                  size="lg"
                  onClick={handlePlaceOrder}
                >
                  PLACE ORDER
                </Button>
              </CardContent>
            </Card>

            {/* Delivery Info */}
            <Card className="border-gray-200">
              <CardContent className="p-4">
                <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">Delivery</h4>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5 text-xs text-gray-600">
                    <FiTruck className="mt-0.5 size-3.5 text-[#2874F0]" />
                    <div>
                      <p className="font-medium text-gray-800">Free Delivery</p>
                      <p>On orders above ₹499</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-gray-600">
                    <FiRotateCcw className="mt-0.5 size-3.5 text-[#2874F0]" />
                    <div>
                      <p className="font-medium text-gray-800">7-Day Returns</p>
                      <p>Hassle-free return policy</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Benefits */}
            <Card className="border-gray-200">
              <CardContent className="p-4">
                <div className="space-y-3">
                  {[
                    { icon: <FiShield className="size-4" />, text: "Safe and secure payments" },
                    { icon: <FiTag className="size-4" />, text: "Best prices guaranteed" },
                    { icon: <FiGift className="size-4" />, text: "No hidden charges" },
                  ].map((item) => (
                    <div key={item.text} className="flex items-center gap-2 text-xs text-gray-600">
                      <div className="text-[#2874F0]">{item.icon}</div>
                      {item.text}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
