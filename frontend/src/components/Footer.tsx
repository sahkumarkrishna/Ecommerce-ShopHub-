import { Link } from "react-router-dom"
import { FiFacebook, FiTwitter, FiInstagram, FiYoutube, FiChevronRight } from "react-icons/fi"

const footerLinks = {
  ABOUT: ["Contact Us", "About Us", "Careers", "ShopHub Stories", "Press", "Corporate Information"],
  HELP: ["Payments", "Shipping", "Cancellation & Returns", "FAQ", "Report Infringement"],
  POLICY: ["Cancellation Policy", "Privacy Policy", "Terms Of Use", "Security", "Sitemap", "Grievance Officer", "EPR Compliance"],
}

const socialLinks = [
  { icon: FiFacebook, href: "#", label: "Facebook" },
  { icon: FiTwitter, href: "#", label: "Twitter" },
  { icon: FiInstagram, href: "#", label: "Instagram" },
  { icon: FiYoutube, href: "#", label: "YouTube" },
]

const paymentMethods = [
  { label: "Visa", icon: "💳" },
  { label: "Mastercard", icon: "💳" },
  { label: "UPI", icon: "📱" },
  { label: "Net Banking", icon: "🏦" },
  { label: "Wallets", icon: "💰" },
  { label: "EMI", icon: "📄" },
  { label: "Cash on Delivery", icon: "💵" },
]

const sellerLinks = [
  { label: "Sell on ShopHub", link: "/sell" },
  { label: "Advertise", link: "/advertise" },
  { label: "Gift Cards", link: "/gift-cards" },
  { label: "Help", link: "/help" },
]

export default function Footer() {
  return (
    <footer>
      {/* Main Footer */}
      <div className="bg-[#2874F0]">
        <div className="mx-auto max-w-7xl">
          {/* Links Row */}
          <div className="grid grid-cols-2 gap-0 border-b border-white/20 md:grid-cols-6">
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title} className="px-6 py-6">
                <h4 className="mb-3 text-xs font-semibold tracking-wider text-white">{title}</h4>
                <ul className="space-y-2">
                  {links.map((link) => (
                    <li key={link}>
                      <Link
                        to="#"
                        className="text-xs text-gray-200 hover:text-white transition-colors"
                      >
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Social Links */}
            <div className="px-6 py-6">
              <h4 className="mb-3 text-xs font-semibold tracking-wider text-white">SOCIAL</h4>
              <div className="flex gap-3">
                {socialLinks.map(({ icon: Icon, href, label }) => (
                  <a
                    key={label}
                    href={href}
                    aria-label={label}
                    className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    <Icon className="size-4" />
                  </a>
                ))}
              </div>
              <div className="mt-4">
                <h4 className="mb-2 text-xs font-semibold tracking-wider text-white">Mail Us:</h4>
                <p className="text-[11px] text-gray-200 leading-relaxed">
                  ShopHub Internet Private Limited,<br />
                  Buildings Alyssa, Begonia &<br />
                  Clove Embassy Tech Village,<br />
                  Outer Ring Road, Devarabeesanahalli Village,<br />
                  Bengaluru, 560103, Karnataka, India
                </p>
              </div>
            </div>

            {/* Registered Office */}
            <div className="px-6 py-6">
              <h4 className="mb-3 text-xs font-semibold tracking-wider text-white">
                Registered Office Address:
              </h4>
              <p className="text-[11px] text-gray-200 leading-relaxed mb-4">
                ShopHub Internet Private Limited,<br />
                Buildings Alyssa, Begonia &<br />
                Clove Embassy Tech Village,<br />
                Outer Ring Road, Devarabeesanahalli Village,<br />
                Bengaluru, 560103, Karnataka, India<br />
                CIN : U51109KA2012PTC066107<br />
                Telephone: 044-45614700 / 044-67415800
              </p>
            </div>
          </div>

          {/* Bottom Links Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <div className="flex flex-wrap items-center gap-4">
              {sellerLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.link}
                  className="flex items-center gap-1 text-[11px] font-semibold text-white hover:underline"
                >
                  <FiChevronRight className="size-3" />
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-gray-300">
              <span>Payment Methods:</span>
              <div className="flex flex-wrap gap-1.5">
                {paymentMethods.map((method) => (
                  <span
                    key={method.label}
                    className="flex items-center gap-1 rounded-sm bg-white/10 px-2 py-1 text-[10px] text-white"
                    title={method.label}
                  >
                    {method.icon}
                    <span className="hidden sm:inline">{method.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright Bar */}
      <div className="bg-[#1a5dc8]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-3 text-[11px] text-gray-300 md:flex-row">
          <p>
            © 2007-2026 ShopHub.com
          </p>
          <div className="flex gap-3">
            <span>Best viewed on desktop</span>
            <span>|</span>
            <span>Terms & Conditions</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
