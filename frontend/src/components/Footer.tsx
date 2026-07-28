import {
  FiFacebook,
  FiTwitter,
  FiInstagram,
  FiYoutube,
  FiMail,
  FiPhone,
  FiMapPin,
  FiArrowRight,
} from "react-icons/fi"

const footerLinks = {
  "Shop": [
    "All Products",
    "New Arrivals",
    "Best Sellers",
    "Deals & Offers",
    "Gift Cards",
  ],
  "Help": [
    "Payments",
    "Shipping",
    "Returns & Cancellations",
    "FAQ",
    "Report Infringement",
  ],
  "About": [
    "About Us",
    "Careers",
    "ShopHub Stories",
    "Press",
    "Corporate Info",
  ],
  "Policy": [
    "Cancellation Policy",
    "Privacy Policy",
    "Terms of Use",
    "Security",
    "Sitemap",
  ],
}

const socialLinks = [
  { icon: FiFacebook, href: "https://facebook.com", label: "Facebook" },
  { icon: FiTwitter, href: "https://twitter.com", label: "Twitter" },
  { icon: FiInstagram, href: "https://instagram.com", label: "Instagram" },
  { icon: FiYoutube, href: "https://youtube.com", label: "YouTube" },
]

const paymentMethods = [
  "Visa", "Mastercard", "UPI", "Net Banking", "Wallets", "EMI", "COD",
]

export default function Footer() {
  return (
    <footer className="bg-gray-900">
      {/* Newsletter */}
      <div className="border-b border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-10 sm:flex-row sm:justify-between sm:px-8">
          <div>
            <h3 className="text-base font-semibold text-white">Stay in the loop</h3>
            <p className="mt-1 text-sm text-gray-400">Get the latest deals, new arrivals and exclusive offers.</p>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex w-full max-w-md overflow-hidden rounded-xl border border-white/10 bg-white/5 sm:w-auto"
          >
            <input
              type="email"
              placeholder="Enter your email"
              className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              Subscribe <FiArrowRight className="size-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Links */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid grid-cols-2 gap-8 py-12 sm:grid-cols-3 lg:grid-cols-6">
          {/* Brand + Social */}
          <div className="col-span-2">
            <div className="inline-flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-500 text-xs font-black text-white">
                S
              </div>
              <span className="text-lg font-extrabold text-white">
                Shop<span className="text-emerald-400">Hub</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-gray-400">
              Your one-stop destination for the best deals on electronics, fashion, home essentials and more.
            </p>
            <div className="mt-5 flex gap-2">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-lg bg-white/5 text-gray-400 transition-all duration-200 hover:bg-emerald-600 hover:text-white"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center gap-2.5 text-sm text-gray-400">
                <FiMail className="size-4 text-emerald-400" />
                support@shophub.com
              </div>
              <div className="flex items-center gap-2.5 text-sm text-gray-400">
                <FiPhone className="size-4 text-emerald-400" />
                1800-123-4567 (Toll Free)
              </div>
              <div className="flex items-start gap-2.5 text-sm text-gray-400">
                <FiMapPin className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                <span>Bengaluru, Karnataka, India</span>
              </div>
            </div>
          </div>

          {/* Link Columns */}
          {Object.entries(footerLinks).map(([title, items]) => (
            <div key={title}>
              <h4 className="text-[11px] font-bold uppercase tracking-[0.15em] text-gray-500">{title}</h4>
              <ul className="mt-4 space-y-2.5">
                {items.map((item) => (
                  <li key={item} className="text-sm text-gray-400">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Payment + Bottom */}
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-6 py-6 sm:flex-row sm:justify-between sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500">We accept</span>
            <div className="flex flex-wrap gap-1.5">
              {paymentMethods.map((method) => (
                <span
                  key={method}
                  className="rounded-md border border-white/5 bg-white/5 px-2.5 py-1 text-[10px] font-medium text-gray-400"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>
          <div className="text-xs text-gray-500">
            © 2026 ShopHub.com. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  )
}
