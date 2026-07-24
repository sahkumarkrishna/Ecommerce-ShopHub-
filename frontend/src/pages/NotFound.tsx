import { Link } from "react-router-dom"

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 flex size-24 items-center justify-center rounded-full bg-gray-100">
        <span className="text-6xl font-bold text-gray-300">404</span>
      </div>
      <h1 className="mb-2 text-3xl font-bold text-gray-900">Page Not Found</h1>
      <p className="mb-8 max-w-md text-muted-foreground">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <div className="flex gap-3">
        <Link
          to="/"
          className="rounded-xl border border-gray-200 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Go Home
        </Link>
        <Link
          to="/shop"
          className="rounded-xl bg-[#059669] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#047857]"
        >
          Browse Shop
        </Link>
      </div>
    </div>
  )
}
