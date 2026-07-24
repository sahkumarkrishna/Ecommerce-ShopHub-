import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  FiChevronRight, FiCreditCard, FiSmartphone,
  FiChevronDown, FiPlus,
  FiTrash2, FiShield, FiTruck,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { useCart } from "@/hooks/use-cart"
import { toast } from "@/hooks/use-toast"

type PaymentMethod = "upi" | "card" | "cod" | "netbanking"

interface Address {
  id: string
  name: string
  phone: string
  pincode: string
  address: string
  city: string
  state: string
  type: "home" | "work"
  isDefault: boolean
}

const savedAddresses: Address[] = [
  {
    id: "1",
    name: "Rahul Sharma",
    phone: "9876543210",
    pincode: "110001",
    address: "42, Green Park Colony, Near Metro Station",
    city: "New Delhi",
    state: "Delhi",
    type: "home",
    isDefault: true,
  },
  {
    id: "2",
    name: "Rahul Sharma",
    phone: "9876543210",
    pincode: "400001",
    address: "15, Andheri East, MIDC Industrial Area",
    city: "Mumbai",
    state: "Maharashtra",
    type: "work",
    isDefault: false,
  },
]

export default function Checkout() {
  const { items, cartTotal, clearCart } = useCart()
  const navigate = useNavigate()
  const [selectedAddress, setSelectedAddress] = useState(savedAddresses[0].id)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi")
  const [showNewAddress, setShowNewAddress] = useState(false)
  const [upiId, setUpiId] = useState("")
  const [processing, setProcessing] = useState(false)

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0)
  const delivery = cartTotal > 499 ? 0 : 49
  const packagingFee = 69
  const totalDiscount = items.reduce(
    (acc, item) => acc + (item.price * 0.6) * item.quantity,
    0
  )
  const totalAmount = cartTotal + delivery + packagingFee

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-white border-b border-gray-200">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
            <Link to="/" className="hover:text-[#2874F0]">Home</Link>
            <FiChevronRight className="size-3" />
            <span className="font-medium text-gray-800">Checkout</span>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-20">
          <span className="mb-4 text-6xl">📦</span>
          <h2 className="text-lg font-bold text-gray-900">No items to checkout</h2>
          <p className="mt-1 text-sm text-gray-500">Add some products to your cart first.</p>
          <Link to="/shop">
            <Button className="mt-6 rounded-sm bg-[#2874F0] text-white hover:bg-[#1a5dc8] font-semibold">
              Shop Now
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  function handlePlaceOrder() {
    setProcessing(true)
    setTimeout(() => {
      clearCart()
      toast("Order placed successfully!")
      navigate("/order-confirmation", {
        state: {
          orderId: `ORD${Date.now().toString().slice(-8)}`,
          total: totalAmount,
          items: items.length,
          payment: paymentMethod,
        },
      })
    }, 1500)
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white border-b border-gray-200">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to="/cart" className="hover:text-[#2874F0]">Cart</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Checkout</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          {/* Left - Address & Payment */}
          <div className="space-y-4">
            {/* Step 1: Delivery Address */}
            <Card className="border-gray-200">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex size-7 items-center justify-center rounded-full bg-[#2874F0] text-xs font-bold text-white">1</div>
                  <h2 className="text-sm font-bold text-gray-900">DELIVERY ADDRESS</h2>
                </div>

                <div className="space-y-3">
                  {savedAddresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex cursor-pointer gap-3 rounded-sm border p-3 transition-colors ${
                        selectedAddress === addr.id
                          ? "border-[#2874F0] bg-[#2874F0]/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddress === addr.id}
                        onChange={() => setSelectedAddress(addr.id)}
                        className="mt-0.5 size-4 accent-[#2874F0]"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-900">{addr.name}</span>
                          <Badge variant="outline" className="rounded-sm border-gray-200 px-1.5 py-0 text-[10px] font-medium text-gray-500">
                            {addr.type.toUpperCase()}
                          </Badge>
                          {addr.isDefault && (
                            <Badge className="rounded-sm bg-green-50 px-1.5 py-0 text-[10px] font-medium text-green-700 border-0">
                              DEFAULT
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-600">{addr.address}</p>
                        <p className="text-xs text-gray-600">{addr.city}, {addr.state} - {addr.pincode}</p>
                        <p className="mt-1 text-xs text-gray-500">Phone: {addr.phone}</p>
                      </div>
                      <button className="self-start text-gray-400 hover:text-[#FF6161]">
                        <FiTrash2 className="size-3.5" />
                      </button>
                    </label>
                  ))}

                  {/* Add New Address */}
                  <button
                    onClick={() => setShowNewAddress(!showNewAddress)}
                    className="flex w-full items-center gap-2 rounded-sm border border-dashed border-gray-300 p-3 text-[13px] font-medium text-[#2874F0] transition-colors hover:border-[#2874F0] hover:bg-[#2874F0]/5"
                  >
                    <FiPlus className="size-4" />
                    Add a new address
                  </button>

                  {showNewAddress && (
                    <div className="rounded-sm border border-gray-200 bg-gray-50 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input type="text" placeholder="Full Name" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                        <input type="text" placeholder="Phone Number" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                        <input type="text" placeholder="Pincode" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                        <input type="text" placeholder="City" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                        <input type="text" placeholder="State" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none sm:col-span-2" />
                        <input type="text" placeholder="Full Address (Area, Street, Landmark)" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none sm:col-span-2" />
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" className="rounded-sm bg-[#2874F0] text-white text-xs" onClick={() => { setShowNewAddress(false); toast("Address saved") }}>
                          Save Address
                        </Button>
                        <Button size="sm" variant="ghost" className="text-xs text-gray-500" onClick={() => setShowNewAddress(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Step 2: Payment */}
            <Card className="border-gray-200">
              <CardContent className="p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex size-7 items-center justify-center rounded-full bg-[#2874F0] text-xs font-bold text-white">2</div>
                  <h2 className="text-sm font-bold text-gray-900">PAYMENT METHOD</h2>
                </div>

                <div className="space-y-2">
                  {/* UPI */}
                  <label className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 transition-colors ${paymentMethod === "upi" ? "border-[#2874F0] bg-[#2874F0]/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="payment" checked={paymentMethod === "upi"} onChange={() => setPaymentMethod("upi")} className="size-4 accent-[#2874F0]" />
                    <FiSmartphone className="size-4 text-gray-500" />
                    <span className="text-sm text-gray-800">UPI</span>
                    <FiChevronDown className="ml-auto size-4 text-gray-400" />
                  </label>
                  {paymentMethod === "upi" && (
                    <div className="ml-7 mt-2 space-y-2">
                      <div className="flex gap-2">
                        {["Google Pay", "PhonePe", "Paytm"].map((app) => (
                          <button key={app} className="rounded-sm border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-[#2874F0] hover:text-[#2874F0]">
                            {app}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Enter UPI ID"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="h-9 w-full rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Card */}
                  <label className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 transition-colors ${paymentMethod === "card" ? "border-[#2874F0] bg-[#2874F0]/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="payment" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="size-4 accent-[#2874F0]" />
                    <FiCreditCard className="size-4 text-gray-500" />
                    <span className="text-sm text-gray-800">Credit / Debit / ATM Card</span>
                  </label>
                  {paymentMethod === "card" && (
                    <div className="ml-7 mt-2 grid gap-2 sm:grid-cols-2">
                      <input type="text" placeholder="Card Number" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none sm:col-span-2" />
                      <input type="text" placeholder="Valid Thru (MM/YY)" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                      <input type="text" placeholder="CVV" className="h-9 rounded-sm border border-gray-200 bg-white px-3 text-xs focus:border-[#2874F0] focus:outline-none" />
                    </div>
                  )}

                  {/* Net Banking */}
                  <label className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 transition-colors ${paymentMethod === "netbanking" ? "border-[#2874F0] bg-[#2874F0]/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="payment" checked={paymentMethod === "netbanking"} onChange={() => setPaymentMethod("netbanking")} className="size-4 accent-[#2874F0]" />
                    <FiCreditCard className="size-4 text-gray-500" />
                    <span className="text-sm text-gray-800">Net Banking</span>
                  </label>
                  {paymentMethod === "netbanking" && (
                    <div className="ml-7 mt-2 flex flex-wrap gap-2">
                      {["SBI", "HDFC", "ICICI", "Axis", "Kotak", "PNB"].map((bank) => (
                        <button key={bank} className="rounded-sm border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:border-[#2874F0] hover:text-[#2874F0]">
                          {bank}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* COD */}
                  <label className={`flex cursor-pointer items-center gap-3 rounded-sm border p-3 transition-colors ${paymentMethod === "cod" ? "border-[#2874F0] bg-[#2874F0]/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="payment" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="size-4 accent-[#2874F0]" />
                    <FiTruck className="size-4 text-gray-500" />
                    <span className="text-sm text-gray-800">Cash on Delivery</span>
                    <Badge className="ml-1 rounded-sm bg-green-50 px-1.5 py-0 text-[10px] text-green-700 border-0">Available</Badge>
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right - Order Summary */}
          <div className="space-y-3">
            <Card className="border-gray-200 lg:sticky lg:top-32">
              <CardContent className="p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900 uppercase">Order Summary</h3>

                {/* Items */}
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-2.5">
                      <img src={item.image} alt="" className="size-12 shrink-0 rounded-sm bg-gray-50 object-contain p-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-gray-700">{item.name}</p>
                        <p className="text-[11px] text-gray-400">Qty: {item.quantity}</p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-gray-800">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <Separator className="my-3" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Item Total ({totalItems})</span>
                    <span className="font-medium">₹{(cartTotal + totalDiscount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Discount</span>
                    <span className="font-medium text-green-600">-₹{totalDiscount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Delivery</span>
                    <span className={`font-medium ${delivery === 0 ? "text-green-600" : ""}`}>
                      {delivery === 0 ? "FREE" : `₹${delivery}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Packaging Fee</span>
                    <span className="font-medium">₹{packagingFee}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-base">
                    <span className="font-bold text-gray-900">Total</span>
                    <span className="font-bold text-gray-900">₹{totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <div className="mt-3 rounded-sm bg-green-50 px-3 py-2 text-xs text-green-700 font-medium">
                  You will save ₹{totalDiscount.toLocaleString()} on this order
                </div>

                <Button
                  className="mt-4 w-full rounded-sm bg-[#FF6161] text-white hover:bg-[#e55555] font-semibold"
                  size="lg"
                  onClick={handlePlaceOrder}
                  disabled={processing}
                >
                  {processing ? (
                    <span className="flex items-center gap-2">
                      <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Processing...
                    </span>
                  ) : (
                    `PAY ₹${totalAmount.toLocaleString()}`
                  )}
                </Button>

                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
                  <FiShield className="size-3" />
                  Safe & Secure Payment
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Pay Button */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white p-3 lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <p className="text-[11px] text-gray-500">Total ({totalItems} items)</p>
            <p className="text-lg font-bold text-gray-900">₹{totalAmount.toLocaleString()}</p>
          </div>
          <Button
            className="rounded-sm bg-[#FF6161] px-8 text-white hover:bg-[#e55555] font-semibold"
            onClick={handlePlaceOrder}
            disabled={processing}
          >
            {processing ? "Processing..." : "PLACE ORDER"}
          </Button>
        </div>
      </div>
    </div>
  )
}
