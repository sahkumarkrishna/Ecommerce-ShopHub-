import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "@/contexts/AuthContext"
import Navbar from "@/components/ui/pages/navbar"
import Footer from "@/components/Footer"
import { Toaster } from "@/components/Toaster"
import ProtectedRoute from "@/components/ProtectedRoute"
import DashboardLayout from "@/components/dashboard/DashboardLayout"
import NotFound from "@/pages/NotFound"

import Home from "@/pages/Home"
import Shop from "@/pages/Shop"
import ProductDetail from "@/pages/ProductDetail"
import Cart from "@/pages/Cart"
import Wishlist from "@/pages/Wishlist"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import ForgotPassword from "@/pages/ForgotPassword"
import ResetPassword from "@/pages/ResetPassword"
import Categories from "@/pages/Categories"
import Deals from "@/pages/Deals"
import Checkout from "@/pages/Checkout"
import OrderConfirmation from "@/pages/OrderConfirmation"

import OverviewPage from "@/pages/admin/OverviewPage"
import UsersPage from "@/pages/admin/UsersPage"
import ClientsPage from "@/pages/admin/ClientsPage"
import FSOsPage from "@/pages/admin/FSOsPage"
import CustomersPage from "@/pages/admin/CustomersPage"
import OrdersPage from "@/pages/admin/OrdersPage"
import ProductsPage from "@/pages/admin/ProductsPage"
import ReturnsPage from "@/pages/admin/ReturnsPage"
import CommissionsPage from "@/pages/admin/CommissionsPage"
import PaymentsPage from "@/pages/admin/PaymentsPage"
import ReportsPage from "@/pages/admin/ReportsPage"
import CampaignsPage from "@/pages/admin/CampaignsPage"
import WorkflowsPage from "@/pages/admin/WorkflowsPage"
import NotificationsPage from "@/pages/admin/NotificationsPage"
import SettingsPage from "@/pages/admin/SettingsPage"
import CategoriesPage from "@/pages/admin/CategoriesPage"
import TrackingPage from "@/pages/admin/TrackingPage"

import CustomerOverviewPage from "@/pages/customer/CustomerOverviewPage"
import CustomerOrdersPage from "@/pages/customer/CustomerOrdersPage"
import CustomerWishlistPage from "@/pages/customer/CustomerWishlistPage"
import CustomerAddressesPage from "@/pages/customer/CustomerAddressesPage"
import CustomerActivityPage from "@/pages/customer/CustomerActivityPage"
import CustomerMessagesPage from "@/pages/customer/CustomerMessagesPage"
import CustomerSettingsPage from "@/pages/customer/CustomerSettingsPage"
import CustomerReturnsPage from "@/pages/customer/CustomerReturnsPage"
import CustomerReviewsPage from "@/pages/customer/CustomerReviewsPage"
import CustomerTrackingPage from "@/pages/customer/CustomerTrackingPage"
import CustomerChatPage from "@/pages/customer/CustomerChatPage"
import CustomerHelpPage from "@/pages/customer/CustomerHelpPage"

import FSOOverviewPage from "@/pages/fso/FSOOverviewPage"
import FSOOrdersPage from "@/pages/fso/FSOOrdersPage"
import FSOCustomersPage from "@/pages/fso/FSOCustomersPage"
import FSOVisitsPage from "@/pages/fso/FSOVisitsPage"
import FSOProductsPage from "@/pages/fso/FSOProductsPage"
import FSOCommissionsPage from "@/pages/fso/FSOCommissionsPage"
import FSOLeadsPage from "@/pages/fso/FSOLeadsPage"
import FSOMessagesPage from "@/pages/fso/FSOMessagesPage"
import FSOSettingsPage from "@/pages/fso/FSOSettingsPage"
import FSOChatPage from "@/pages/fso/FSOChatPage"
import FSOHelpPage from "@/pages/fso/FSOHelpPage"
import FSOTrackingPage from "@/pages/fso/FSOTrackingPage"

import ClientTrackingPage from "@/pages/client/ClientTrackingPage"
import ClientOverviewPage from "@/pages/client/ClientOverviewPage"
import ClientProductsPage from "@/pages/client/ClientProductsPage"
import ClientOrdersPage from "@/pages/client/ClientOrdersPage"
import ClientCustomersPage from "@/pages/client/ClientCustomersPage"
import ClientCommissionsPage from "@/pages/client/ClientCommissionsPage"
import ClientPaymentsPage from "@/pages/client/ClientPaymentsPage"
import ClientReportsPage from "@/pages/client/ClientReportsPage"
import ClientSettingsPage from "@/pages/client/ClientSettingsPage"

function HomeRedirect() {
  const { user } = useAuth()
  if (user?.role === "super_admin") return <Navigate to="/super_admin/dashboard" replace />
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />
  if (user?.role === "client") return <Navigate to="/client/dashboard" replace />
  if (user?.role === "field_sales_officer") return <Navigate to="/field_sales_officer/dashboard" replace />
  return <Home />
}

function SuperAdminDashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="fsos" element={<FSOsPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="returns" element={<ReturnsPage />} />
        <Route path="commissions" element={<CommissionsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="tracking" element={<TrackingPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="workflows" element={<WorkflowsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function AdminDashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="returns" element={<ReturnsPage />} />
        <Route path="commissions" element={<CommissionsPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function FSODashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<FSOOverviewPage />} />
        <Route path="orders" element={<FSOOrdersPage />} />
        <Route path="customers" element={<FSOCustomersPage />} />
        <Route path="visits" element={<FSOVisitsPage />} />
        <Route path="products" element={<FSOProductsPage />} />
        <Route path="commissions" element={<FSOCommissionsPage />} />
        <Route path="leads" element={<FSOLeadsPage />} />
        <Route path="messages" element={<FSOMessagesPage />} />
        <Route path="chat" element={<FSOChatPage />} />
        <Route path="help" element={<FSOHelpPage />} />
        <Route path="tracking" element={<FSOTrackingPage />} />
        <Route path="settings" element={<FSOSettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function ClientDashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<ClientOverviewPage />} />
        <Route path="products" element={<ClientProductsPage />} />
        <Route path="orders" element={<ClientOrdersPage />} />
        <Route path="tracking" element={<ClientTrackingPage />} />
        <Route path="customers" element={<ClientCustomersPage />} />
        <Route path="commissions" element={<ClientCommissionsPage />} />
        <Route path="payments" element={<ClientPaymentsPage />} />
        <Route path="reports" element={<ClientReportsPage />} />
        <Route path="settings" element={<ClientSettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function CustomerDashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<CustomerOverviewPage />} />
        <Route path="orders" element={<CustomerOrdersPage />} />
        <Route path="wishlist" element={<CustomerWishlistPage />} />
        <Route path="addresses" element={<CustomerAddressesPage />} />
        <Route path="activity" element={<CustomerActivityPage />} />
        <Route path="messages" element={<CustomerMessagesPage />} />
        <Route path="settings" element={<CustomerSettingsPage />} />
        <Route path="returns" element={<CustomerReturnsPage />} />
        <Route path="reviews" element={<CustomerReviewsPage />} />
        <Route path="tracking" element={<CustomerTrackingPage />} />
        <Route path="chat" element={<CustomerChatPage />} />
        <Route path="help" element={<CustomerHelpPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col">
        <Routes>
          <Route
            path="/*"
            element={
              <>
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomeRedirect />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/product/:id" element={<ProductDetail />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password/:token" element={<ResetPassword />} />
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/categories/:slug" element={<Shop />} />
                    <Route path="/deals" element={<Deals />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/order-confirmation" element={<OrderConfirmation />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </main>
                <Footer />
              </>
            }
          />

          <Route
            path="/super_admin/dashboard/*"
            element={
              <ProtectedRoute roles={["super_admin"]}>
                <SuperAdminDashboardRoutes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard/*"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboardRoutes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/client/dashboard/*"
            element={
              <ProtectedRoute roles={["client"]}>
                <ClientDashboardRoutes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/field_sales_officer/dashboard/*"
            element={
              <ProtectedRoute roles={["field_sales_officer"]}>
                <FSODashboardRoutes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/dashboard/*"
            element={
              <ProtectedRoute roles={["customer"]}>
                <CustomerDashboardRoutes />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </div>
    </AuthProvider>
  )
}
