import { Link, useLocation, useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { FiCheckCircle, FiPackage, FiTruck, FiMail, FiChevronRight, FiShoppingBag } from "react-icons/fi"

export default function OrderConfirmPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as {
    orderId?: string
    total?: number
    items?: number
    payment?: string
    address?: { name?: string; phone?: string; address?: string; city?: string; state?: string; pincode?: string }
  } | null

  useEffect(() => {
    if (!state) {
      navigate("/", { replace: true })
    }
  }, [state, navigate])

  if (!state) return null

  const orderId = state.orderId || `ORD${Date.now().toString().slice(-8)}`
  const total = state.total || 0
  const itemCount = state.items || 0
  const payment = state.payment || "card"
  const addr = state.address

  const paymentLabels: Record<string, string> = {
    card: "Credit/Debit Card",
    cod: "Cash on Delivery",
    upi: "UPI Payment",
    netbanking: "Net Banking",
  }

  const orderDate = new Date()
  const formattedOrderDate = orderDate.toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  })

  const estimatedDays = 3
  const deliveryDate = new Date()
  deliveryDate.setDate(deliveryDate.getDate() + estimatedDays)
  const formattedDeliveryDate = deliveryDate.toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short",
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-400">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-semibold text-gray-800">Order Confirmed</span>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-10">
        {/* Success Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-green-400 to-emerald-500 shadow-lg shadow-green-500/25">
            <FiCheckCircle className="size-10 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">Order Placed Successfully!</h1>
          <p className="mt-2 text-sm text-gray-500">Thank you for shopping with us</p>
        </div>

        {/* Order ID Card */}
        <div className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-50 px-6 py-4 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Order ID</p>
            <p className="mt-1 font-mono text-lg font-extrabold text-[#2874F0]">{orderId}</p>
            <p className="mt-1 text-xs text-gray-400">Placed on {formattedOrderDate}</p>
          </div>

          <div className="grid divide-x divide-gray-100 sm:grid-cols-3">
            <div className="flex flex-col items-center gap-2 p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-green-50 text-green-500">
                <FiCheckCircle className="size-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-gray-900">Confirmed</p>
                <p className="text-[10px] text-gray-400">Order received</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                <FiPackage className="size-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-gray-400">Packing</p>
                <p className="text-[10px] text-gray-400">Being prepared</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 p-5">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                <FiTruck className="size-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-gray-400">Delivery</p>
                <p className="text-[10px] text-gray-400">By {formattedDeliveryDate}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Order Details */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Order Details</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Items</span>
                <span className="font-semibold text-gray-800">{itemCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Payment</span>
                <span className="font-semibold text-gray-800">{paymentLabels[payment] || payment}</span>
              </div>
              <div className="h-px bg-gray-100" />
              <div className="flex justify-between">
                <span className="text-sm font-bold text-gray-900">Total Paid</span>
                <span className="text-lg font-extrabold text-gray-900">₹{total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {addr && (
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">Delivery Address</h3>
              <div>
                <p className="text-sm font-bold text-gray-900">{addr.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-gray-500">
                  {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                </p>
                {addr.phone && <p className="mt-1 text-[11px] text-gray-400">Phone: {addr.phone}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Email Notice */}
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/50 px-5 py-4">
          <FiMail className="size-5 shrink-0 text-[#2874F0]" />
          <p className="text-xs text-gray-600">A confirmation email has been sent with your order details and tracking information.</p>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link to="/customer/dashboard/orders">
            <button className="flex items-center gap-2 rounded-xl bg-[#2874F0] px-8 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition-all hover:bg-[#1a5dc8]">
              <FiPackage className="size-4" /> View My Orders
            </button>
          </Link>
          <Link to="/shop">
            <button className="flex items-center gap-2 rounded-xl border-2 border-gray-200 bg-white px-8 py-3 text-sm font-bold text-gray-700 transition-all hover:border-[#2874F0] hover:text-[#2874F0]">
              <FiShoppingBag className="size-4" /> Continue Shopping
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
