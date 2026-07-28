import { useState, useEffect } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  FiChevronRight, FiCreditCard, FiTruck, FiCheck, FiShield,
  FiLock, FiAlertCircle, FiPackage, FiHome, FiBriefcase,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useCart } from "@/hooks/use-cart"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

type PaymentMethod = "card" | "cod"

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

interface CouponData {
  code: string
  applied: boolean
  discount: number
}

function formatCardNumber(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 16)
  return digits.replace(/(.{4})/g, "$1 ").trim()
}

function formatExpiry(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 4)
  if (digits.length > 2) return digits.slice(0, 2) + "/" + digits.slice(2)
  return digits
}

function getCardBrand(num: string): { name: string; color: string } {
  const d = num.replace(/\s/g, "")
  if (d.startsWith("4")) return { name: "Visa", color: "from-blue-600 to-blue-800" }
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return { name: "Mastercard", color: "from-red-500 to-orange-600" }
  if (d.startsWith("6")) return { name: "RuPay", color: "from-emerald-500 to-teal-600" }
  return { name: "Card", color: "from-gray-500 to-gray-700" }
}

export default function PaymentPage() {
  const { id: productId } = useParams<{ id: string }>()
  const { items, cartTotal, clearCart } = useCart()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [address, setAddress] = useState<Address | null>(null)
  const [coupon, setCoupon] = useState<CouponData>({ code: "", applied: false, discount: 0 })

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card")
  const [cardNumber, setCardNumber] = useState("")
  const [cardExpiry, setCardExpiry] = useState("")
  const [cardCvv, setCardCvv] = useState("")
  const [cardName, setCardName] = useState("")
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    const stored = sessionStorage.getItem("checkout_address")
    if (stored) {
      setAddress(JSON.parse(stored))
    } else {
      if (productId) {
        navigate(`/product/${productId}/checkout`, { replace: true })
      } else {
        navigate("/checkout", { replace: true })
      }
    }

    const couponStored = sessionStorage.getItem("checkout_coupon")
    if (couponStored) {
      const c = JSON.parse(couponStored)
      setCoupon({ code: c.code || "", applied: c.applied || false, discount: c.discount || 0 })
    }
  }, [navigate, productId])

  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0)
  const delivery = cartTotal > 499 ? 0 : 49
  const packagingFee = 69
  const discount = coupon.applied ? coupon.discount : 0
  const totalAmount = cartTotal + delivery + packagingFee - discount
  const cardBrand = getCardBrand(cardNumber)

  function validatePayment(): string | null {
    if (paymentMethod === "card") {
      const name = cardName.trim()
      if (!name) return "Enter cardholder name"
      const d = cardNumber.replace(/\s/g, "")
      if (d.length < 13 || d.length > 16) return "Enter a valid card number"
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) return "Enter expiry as MM/YY"
      const [mm] = cardExpiry.split("/")
      if (parseInt(mm) < 1 || parseInt(mm) > 12) return "Invalid expiry month"
      if (cardCvv.length < 3) return "Enter a valid CVV"
    }
    return null
  }

  async function handlePlaceOrder() {
    if (!user) { toast("Please login to place order", "error"); navigate("/login"); return }
    if (!address) { toast("No delivery address selected", "error"); return }
    const pe = validatePayment()
    if (pe) { toast(pe, "error"); return }
    setProcessing(true)
    try {
      const orderData: Record<string, unknown> = {
        items: items.map((item) => ({ product_id: parseInt(item.id), quantity: item.quantity, price: item.price })),
        shippingAddress: { name: address.name, phone: address.phone, addressLine: address.address, city: address.city, state: address.state, pincode: address.pincode, country: "India" },
        paymentMethod: paymentMethod === "cod" ? "cash_on_delivery" : "card",
        paymentDetails: paymentMethod === "card" ? {
          cardNumber: cardNumber.replace(/\s/g, "").slice(-4),
          cardExpiry,
          cardName: cardName.trim(),
          cardBrand: getCardBrand(cardNumber).name,
          status: "success",
          transactionId: `TXN${Date.now().toString().slice(-12)}`,
        } : undefined,
        couponCode: coupon.applied ? coupon.code.toUpperCase() : undefined,
        notes: coupon.applied ? `Coupon: ${coupon.code.toUpperCase()}` : undefined,
      }
      const res = await api.createMyOrder(orderData) as any
      const orderId = res?.data?.id || res?.data?.orderId || `ORD${Date.now().toString().slice(-8)}`
      clearCart()
      sessionStorage.removeItem("checkout_address")
      sessionStorage.removeItem("checkout_coupon")
      if (paymentMethod === "card") {
        toast("Payment successful! Order placed.")
      } else {
        toast("Order placed successfully!")
      }
      navigate("/checkout/payment/confirm", { state: { orderId, total: totalAmount, items: totalItems, payment: paymentMethod, address } })
    } catch (err: any) { toast(err?.message || "Failed to place order. Please try again.", "error") }
    finally { setProcessing(false) }
  }

  if (!address || items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24">
          <FiPackage className="mb-4 size-12 text-gray-300" />
          <h2 className="text-lg font-bold text-gray-900">No items to pay for</h2>
          <p className="mt-2 text-sm text-gray-500">Go back to checkout to select an address</p>
          <Link to={productId ? `/product/${productId}/checkout` : "/checkout"}>
            <Button className="mt-6 rounded-xl bg-[#2874F0] px-8 text-white hover:bg-[#1a5dc8]">Back to Checkout</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-400">
          <Link to="/" className="transition-colors hover:text-[#2874F0]">Home</Link>
          <FiChevronRight className="size-3" />
          <Link to={productId ? `/product/${productId}/checkout` : "/checkout"} className="transition-colors hover:text-[#2874F0]">Checkout</Link>
          <FiChevronRight className="size-3" />
          <span className="font-semibold text-gray-800">Payment</span>
          <span className="ml-auto rounded-full bg-[#2874F0]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#2874F0]">{totalItems} items</span>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-6 flex items-center justify-center gap-0">
          {["Address", "Payment", "Confirm"].map((step, i) => (
            <div key={step} className="flex items-center">
              <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all ${i <= 1 ? "bg-[#2874F0] text-white shadow-lg shadow-blue-500/20" : "bg-gray-100 text-gray-400"}`}>
                <span className="flex size-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">{i + 1}</span>
                <span className="hidden sm:inline">{step}</span>
              </div>
              {i < 2 && <div className={`mx-1 h-0.5 w-8 sm:w-16 ${i <= 0 ? "bg-[#2874F0]" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-5">
            {/* Delivery Address Summary */}
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md">
              <div className="flex items-center gap-3 border-b border-gray-50 px-6 py-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/25">
                  <FiCheck className="size-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Delivery Address</h2>
                  <p className="text-[11px] text-gray-400">Delivering to</p>
                </div>
                <button
                  onClick={() => {
                    if (productId) navigate(`/product/${productId}/checkout`)
                    else navigate("/checkout")
                  }}
                  className="ml-auto text-xs font-semibold text-[#2874F0] hover:underline"
                >
                  Change
                </button>
              </div>
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${address.type === "home" ? "bg-amber-50 text-amber-600" : "bg-purple-50 text-purple-600"}`}>
                    {address.type === "home" ? <FiHome className="size-4" /> : <FiBriefcase className="size-4" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{address.name}</span>
                      <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-500">{address.type.toUpperCase()}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">
                      {address.address}, {address.city}, {address.state} - {address.pincode}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">Phone: {address.phone}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md">
              <div className="flex items-center gap-3 border-b border-gray-50 px-6 py-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2874F0] to-blue-600 text-white shadow-lg shadow-blue-500/25">
                  <FiCreditCard className="size-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Payment Method</h2>
                  <p className="text-[11px] text-gray-400">How would you like to pay?</p>
                </div>
              </div>

              <div className="space-y-2.5 p-5">
                {/* Card Payment */}
                <div className={`overflow-hidden rounded-xl border-2 transition-all ${paymentMethod === "card" ? "border-[#2874F0] bg-[#2874F0]/[0.03] shadow-sm shadow-blue-500/10" : "border-gray-100 hover:border-gray-200"}`}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5">
                    <input type="radio" name="payment" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="size-4 accent-[#2874F0]" />
                    <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
                      <FiCreditCard className="size-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-bold text-gray-800">Credit / Debit / ATM Card</span>
                      <p className="text-[10px] text-gray-400">Visa, Mastercard, RuPay</p>
                    </div>
                    {paymentMethod === "card" && <FiCheck className="size-4 text-[#2874F0]" />}
                  </label>
                  {paymentMethod === "card" && (
                    <div className="border-t border-gray-100 bg-gray-50/50 px-4 py-3">
                      {cardNumber.replace(/\s/g, "").length >= 4 && (
                        <div className={`mb-3 rounded-xl bg-gradient-to-br ${cardBrand.color} p-4 text-white shadow-lg`}>
                          <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">{cardBrand.name}</span>
                            <span className="text-[10px] font-bold opacity-70">DEBIT</span>
                          </div>
                          <p className="font-mono text-sm tracking-[0.2em] mb-3">{cardNumber || "•••• •••• •••• ••••"}</p>
                          <div className="flex items-end justify-between">
                            <div>
                              <p className="text-[8px] uppercase opacity-50">Card Holder</p>
                              <p className="text-[11px] font-semibold">{cardName || "YOUR NAME"}</p>
                            </div>
                            <div>
                              <p className="text-[8px] uppercase opacity-50">Expires</p>
                              <p className="text-[11px] font-semibold">{cardExpiry || "MM/YY"}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Cardholder Name</label>
                          <input type="text" placeholder="Name on card" value={cardName} onChange={(e) => setCardName(e.target.value)} className="h-10 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Card Number</label>
                          <div className="relative">
                            <input type="text" placeholder="1234 5678 9012 3456" value={cardNumber} onChange={(e) => setCardNumber(formatCardNumber(e.target.value))} maxLength={19} className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-3.5 pr-10 text-sm tracking-widest font-mono transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10" />
                            <FiLock className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-300" />
                          </div>
                          {cardNumber.replace(/\s/g, "").length > 0 && (cardNumber.replace(/\s/g, "").length < 13 || cardNumber.replace(/\s/g, "").length > 16) && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-500"><FiAlertCircle className="size-3" /> Enter a valid card number</p>
                          )}
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">Expiry</label>
                          <input type="text" placeholder="MM/YY" value={cardExpiry} onChange={(e) => setCardExpiry(formatExpiry(e.target.value))} maxLength={5} className="h-10 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm font-mono transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10" />
                          {cardExpiry.length > 0 && !/^\d{2}\/\d{2}$/.test(cardExpiry) && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-500"><FiAlertCircle className="size-3" /> MM/YY format</p>
                          )}
                        </div>
                        <div>
                          <label className="mb-1 block text-[10px] font-bold text-gray-500 uppercase tracking-wider">CVV</label>
                          <div className="relative">
                            <input type="password" placeholder="***" value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} maxLength={4} className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-3.5 pr-10 text-sm font-mono transition-all focus:border-[#2874F0] focus:outline-none focus:ring-2 focus:ring-[#2874F0]/10" />
                            <FiLock className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-300" />
                          </div>
                          {cardCvv.length > 0 && cardCvv.length < 3 && (
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-500"><FiAlertCircle className="size-3" /> 3 or 4 digits</p>
                          )}
                        </div>
                      </div>
                      <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-gray-400">
                        <FiLock className="size-3" /> This is a demo payment. No real charges will be made.
                      </p>
                    </div>
                  )}
                </div>

                {/* Cash on Delivery */}
                <div className={`overflow-hidden rounded-xl border-2 transition-all ${paymentMethod === "cod" ? "border-[#2874F0] bg-[#2874F0]/[0.03] shadow-sm shadow-blue-500/10" : "border-gray-100 hover:border-gray-200"}`}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5">
                    <input type="radio" name="payment" checked={paymentMethod === "cod"} onChange={() => setPaymentMethod("cod")} className="size-4 accent-[#2874F0]" />
                    <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white">
                      <FiTruck className="size-4" />
                    </div>
                    <div className="flex-1">
                      <span className="text-sm font-bold text-gray-800">Cash on Delivery</span>
                      <p className="text-[10px] text-gray-400">Pay when you receive</p>
                    </div>
                    {paymentMethod === "cod" && <FiCheck className="size-4 text-[#2874F0]" />}
                  </label>
                  {paymentMethod === "cod" && (
                    <div className="border-t border-gray-100 bg-amber-50/30 px-4 py-3">
                      <p className="flex items-start gap-2 text-[11px] text-gray-500"><FiAlertCircle className="mt-0.5 size-3.5 shrink-0 text-amber-400" /> Pay cash when your order is delivered. Please keep exact change ready.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:sticky lg:top-20">
              <div className="flex items-center gap-3 border-b border-gray-50 px-5 py-4">
                <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2874F0] to-blue-600 text-white shadow-lg shadow-blue-500/25">
                  <FiPackage className="size-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Order Summary</h3>
                  <p className="text-[11px] text-gray-400">{totalItems} item{totalItems > 1 ? "s" : ""}</p>
                </div>
              </div>

              <div className="p-5">
                <div className="max-h-40 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="relative shrink-0">
                        <img src={item.image || "https://placehold.co/56x56/f5f5f5/999999?text=P"} alt="" className="size-14 rounded-xl bg-gray-50 object-contain p-1 ring-1 ring-gray-100" />
                        <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#2874F0] text-[9px] font-bold text-white shadow-sm">{item.quantity}</span>
                      </div>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="truncate text-xs font-semibold text-gray-800">{item.name}</p>
                        <p className="mt-0.5 text-[11px] text-gray-400">Qty: {item.quantity}</p>
                      </div>
                      <span className="shrink-0 pt-1 text-xs font-bold text-gray-900">₹{(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <Separator className="my-4" />

                {coupon.applied && (
                  <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5">
                    <span className="text-xs font-bold text-green-700">{coupon.code.toUpperCase()}</span>
                    <span className="text-[11px] text-green-600">- ₹{coupon.discount}</span>
                  </div>
                )}

                <div className="space-y-2.5 rounded-xl bg-gray-50/80 p-3.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Item Total ({totalItems})</span>
                    <span className="font-semibold text-gray-800">₹{cartTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Delivery</span>
                    <span className={`font-semibold ${delivery === 0 ? "text-green-600" : "text-gray-800"}`}>
                      {delivery === 0 ? <span className="inline-flex items-center gap-1"><FiCheck className="size-3" /> FREE</span> : `₹${delivery}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Packaging Fee</span>
                    <span className="font-semibold text-gray-800">₹{packagingFee}</span>
                  </div>
                  {coupon.applied && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Coupon Discount</span>
                      <span className="font-semibold text-green-600">-₹{coupon.discount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="h-px bg-gray-200" />
                  <div className="flex justify-between">
                    <span className="text-sm font-bold text-gray-900">Total</span>
                    <span className="text-lg font-extrabold text-gray-900">₹{totalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={handlePlaceOrder}
                  disabled={processing}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6161] to-rose-500 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-500/25 transition-all hover:from-[#e55555] hover:to-rose-600 hover:shadow-xl hover:shadow-rose-500/30 disabled:opacity-50 disabled:shadow-none"
                >
                  {processing ? (
                    <span className="flex items-center gap-2">
                      <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      {paymentMethod === "card" ? "Processing Payment..." : "Placing Order..."}
                    </span>
                  ) : (
                    <>
                      <FiLock className="size-4" />
                      {paymentMethod === "card" ? `Pay ₹${totalAmount.toLocaleString()}` : `Place Order · ₹${totalAmount.toLocaleString()}`}
                    </>
                  )}
                </button>

                <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-gray-400">
                  <FiShield className="size-3.5" />
                  <span>256-bit SSL Encrypted · Safe & Secure</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 bg-white/95 backdrop-blur-md p-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-gray-400">Total ({totalItems} item{totalItems > 1 ? "s" : ""})</p>
            <p className="text-xl font-extrabold text-gray-900">₹{totalAmount.toLocaleString()}</p>
          </div>
          <button
            onClick={handlePlaceOrder}
            disabled={processing}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6161] to-rose-500 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/25 transition-all hover:from-[#e55555] hover:to-rose-600 disabled:opacity-50"
          >
            {processing ? "Processing..." : <><FiLock className="size-4" /> {paymentMethod === "card" ? "Pay Now" : "Place Order"}</>}
          </button>
        </div>
      </div>
      <div className="h-24 lg:hidden" />
    </div>
  )
}
