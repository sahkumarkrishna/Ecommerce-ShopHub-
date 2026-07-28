import { Link } from "react-router-dom"
import { FiChevronRight, FiLock } from "react-icons/fi"

const sections = [
  {
    title: "Information We Collect",
    content:
      "We collect personal information you provide directly, such as your name, email address, phone number, and payment details when you create an account, make a purchase, or contact us. We also automatically collect device information, browsing activity, and usage data through cookies and similar technologies.",
  },
  {
    title: "How We Use Your Information",
    content:
      "We use your information to process transactions, send order updates, provide customer support, personalise your experience, improve our platform, detect fraud, and comply with legal obligations. We may also send marketing communications with your consent.",
  },
  {
    title: "Information Sharing",
    content:
      "We share your information with trusted service providers who assist in operating our platform (payment processors, logistics partners, cloud hosting), when required by law, to protect our rights, or in connection with a merger or acquisition. We do not sell your personal information to third parties.",
  },
  {
    title: "Data Security",
    content:
      "We implement industry-standard security measures including 256-bit SSL encryption, secure server infrastructure, access controls, and regular security audits. However, no method of transmission over the Internet is 100% secure.",
  },
  {
    title: "Cookies & Tracking",
    content:
      "We use cookies, web beacons, and similar technologies to maintain your session, remember preferences, analyse traffic, and deliver personalised content. You can manage cookie preferences through your browser settings.",
  },
  {
    title: "Your Rights",
    content:
      "You have the right to access, correct, delete, or port your personal data. You can opt out of marketing communications at any time. To exercise these rights, contact us at support@shophub.com.",
  },
  {
    title: "Data Retention",
    content:
      "We retain your information for as long as your account is active or as needed to provide services. We may retain certain data as required by law or for legitimate business purposes such as fraud prevention.",
  },
  {
    title: "Children's Privacy",
    content:
      "Our platform is not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If we become aware that a child has provided us with personal data, we will take steps to delete it.",
  },
  {
    title: "Changes to This Policy",
    content:
      "We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the effective date. Your continued use of the platform constitutes acceptance of the updated policy.",
  },
  {
    title: "Contact Us",
    content:
      "If you have any questions about this Privacy Policy, please contact us at support@shophub.com or write to us at ShopHub, Bengaluru, Karnataka, India.",
  },
]

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 text-xs text-gray-500">
          <Link to="/" className="hover:text-[#2874F0] transition-colors">Home</Link>
          <FiChevronRight className="size-3" />
          <span className="font-medium text-gray-800">Privacy Policy</span>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-600/20">
            <FiLock className="size-6" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900">Privacy Policy</h1>
          <p className="mt-2 text-sm text-gray-500">Effective date: July 27, 2026</p>
        </div>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <div key={i} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h2 className="mb-3 text-lg font-bold text-gray-900">{section.title}</h2>
              <p className="text-sm leading-relaxed text-gray-600">{section.content}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-500 active:scale-[0.98]"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  )
}
