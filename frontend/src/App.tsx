import React from "react"
import { Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "@/contexts/AuthContext"
import Navbar from "@/components/ui/pages/navbar"
import Footer from "@/components/Footer"
import { Toaster } from "@/components/Toaster"
import ProtectedRoute from "@/components/ProtectedRoute"
import DashboardLayout from "@/components/dashboard/DashboardLayout"
import NotFound from "@/pages/NotFound"
import PrivacyPolicy from "@/pages/PrivacyPolicy"

import Home from "@/pages/Home"
import ProductDetail from "@/pages/ProductDetail"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import ForgotPassword from "@/pages/ForgotPassword"
import ResetPassword from "@/pages/ResetPassword"
import Categories from "@/pages/Categories"
import Shop from "@/pages/Shop"
import Checkout from "@/pages/Checkout"
import PaymentPage from "@/pages/PaymentPage"
import OrderConfirmPage from "@/pages/OrderConfirmPage"
import OrderConfirmation from "@/pages/OrderConfirmation"

import OverviewPage from "@/pages/admin/OverviewPage"
import UsersPage from "@/pages/admin/UsersPage"
import ClientsPage from "@/pages/admin/ClientsPage"
import FSOsPage from "@/pages/admin/FSOsPage"
import CustomersPage from "@/pages/admin/CustomersPage"
import OrdersPage from "@/pages/admin/OrdersPage"
import ProductsPage from "@/pages/admin/ProductsPage"
import CommissionsPage from "@/pages/admin/CommissionsPage"
import PaymentsPage from "@/pages/admin/PaymentsPage"
import AdminReturnsExchangesRefundsPage from "@/pages/admin/AdminReturnsExchangesRefundsPage"
import ReportsPage from "@/pages/admin/ReportsPage"
import CampaignsPage from "@/pages/admin/CampaignsPage"
import WorkflowsPage from "@/pages/admin/WorkflowsPage"
import NotificationsPage from "@/pages/admin/NotificationsPage"
import SettingsPage from "@/pages/admin/SettingsPage"
import CategoriesPage from "@/pages/admin/CategoriesPage"
import TrackingPage from "@/pages/admin/TrackingPage"
import AdminSellersPage from "@/pages/admin/AdminSellersPage"

import CustomerOverviewPage from "@/pages/customer/CustomerOverviewPage"
import CustomerOrdersPage from "@/pages/customer/CustomerOrdersPage"
import CustomerWishlistPage from "@/pages/customer/CustomerWishlistPage"
import CustomerAddressesPage from "@/pages/customer/CustomerAddressesPage"
import CustomerActivityPage from "@/pages/customer/CustomerActivityPage"
import CustomerMessagesPage from "@/pages/customer/CustomerMessagesPage"
import CustomerSettingsPage from "@/pages/customer/CustomerSettingsPage"
import CustomerReviewsPage from "@/pages/customer/CustomerReviewsPage"
import CustomerTrackingPage from "@/pages/customer/CustomerTrackingPage"
import CustomerChatPage from "@/pages/customer/CustomerChatPage"
import CustomerCartPage from "@/pages/customer/CustomerCartPage"
import CustomerHelpPage from "@/pages/customer/CustomerHelpPage"
import CustomerReportPage from "@/pages/customer/CustomerReportPage"

import FSOOverviewPage from "@/pages/fso/FSOOverviewPage"
import FSOOrdersPage from "@/pages/fso/FSOOrdersPage"
import FSOCustomersPage from "@/pages/fso/FSOCustomersPage"
import FSOSellersPage from "@/pages/fso/FSOSellersPage"
import FSOProductsPage from "@/pages/fso/FSOProductsPage"
import FSOCommissionsPage from "@/pages/fso/FSOCommissionsPage"
import FSOTrackingPage from "@/pages/fso/FSOTrackingPage"
import FSOReturnsExchangesRefundsPage from "@/pages/fso/FSOReturnsExchangesRefundsPage"
import FSOMessagesPage from "@/pages/fso/FSOMessagesPage"
import FSOSettingsPage from "@/pages/fso/FSOSettingsPage"
import FSOChatPage from "@/pages/fso/FSOChatPage"
import FSOHelpPage from "@/pages/fso/FSOHelpPage"
import FSOReportsPage from "@/pages/fso/FSOReportsPage"

import ClientTrackingPage from "@/pages/client/ClientTrackingPage"
import ClientChatPage from "@/pages/client/ClientChatPage"
import ClientNotificationsPage from "@/pages/client/ClientNotificationsPage"
import ClientOverviewPage from "@/pages/client/ClientOverviewPage"
import ClientProductsPage from "@/pages/client/ClientProductsPage"
import ClientOrdersPage from "@/pages/client/ClientOrdersPage"

import ClientCommissionsPage from "@/pages/client/ClientCommissionsPage"
import ClientPaymentsPage from "@/pages/client/ClientPaymentsPage"
import ClientReportsPage from "@/pages/client/ClientReportsPage"
import ClientSettingsPage from "@/pages/client/ClientSettingsPage"


import ClientSellersPage from "@/pages/client/ClientSellersPage"
import ClientReturnsExchangesRefundsPage from "@/pages/client/ClientReturnsExchangesRefundsPage"
import CustomerReturnPoliciesPage from "@/pages/customer/CustomerReturnPoliciesPage"

function HomeRedirect() {
  const { user } = useAuth()
  if (user && user.role !== "customer") {
    const routeMap: Record<string, string> = { super_admin: "/super_admin/dashboard", admin: "/admin/dashboard", client: "/client/dashboard", field_sales_officer: "/field_sales_officer/dashboard" }
    return <Navigate to={routeMap[user.role] || "/"} replace />
  }
  return <Home />
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (user) {
    const routeMap: Record<string, string> = { super_admin: "/super_admin/dashboard", admin: "/admin/dashboard", client: "/client/dashboard", field_sales_officer: "/field_sales_officer/dashboard", customer: "/" }
    return <Navigate to={routeMap[user.role] || "/"} replace />
  }
  return <>{children}</>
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
        <Route path="sellers" element={<AdminSellersPage />} />
        <Route path="refunds" element={<AdminReturnsExchangesRefundsPage />} />
        <Route path="return-policies" element={<CustomerReturnPoliciesPage />} />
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
        <Route path="refunds" element={<AdminReturnsExchangesRefundsPage />} />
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
        <Route path="sellers" element={<FSOSellersPage />} />
        <Route path="products" element={<FSOProductsPage />} />
        <Route path="commissions" element={<FSOCommissionsPage />} />
        <Route path="tracking" element={<FSOTrackingPage />} />
        <Route path="returns-exchanges-refunds" element={<FSOReturnsExchangesRefundsPage />} />
        <Route path="messages" element={<FSOMessagesPage />} />
        <Route path="chat" element={<FSOChatPage />} />
        <Route path="report" element={<FSOReportsPage />} />
        <Route path="help" element={<FSOHelpPage />} />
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

        <Route path="commissions" element={<ClientCommissionsPage />} />
        <Route path="payments" element={<ClientPaymentsPage />} />


        <Route path="sellers" element={<ClientSellersPage />} />
        <Route path="returns-exchanges-refunds" element={<ClientReturnsExchangesRefundsPage />} />
        <Route path="reports" element={<ClientReportsPage />} />
        <Route path="chat" element={<ClientChatPage />} />
        <Route path="messages" element={<ClientNotificationsPage />} />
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
        <Route path="cart" element={<CustomerCartPage />} />
        <Route path="addresses" element={<CustomerAddressesPage />} />
        <Route path="activity" element={<CustomerActivityPage />} />
        <Route path="messages" element={<CustomerMessagesPage />} />
        <Route path="settings" element={<CustomerSettingsPage />} />
        <Route path="return-policies" element={<CustomerReturnPoliciesPage />} />
        <Route path="reviews" element={<CustomerReviewsPage />} />
        <Route path="tracking" element={<CustomerTrackingPage />} />
        <Route path="chat" element={<CustomerChatPage />} />
        <Route path="help" element={<CustomerHelpPage />} />
        <Route path="report" element={<CustomerReportPage />} />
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
          {/* Auth pages - no navbar/footer */}
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* Public pages with navbar/footer */}
          <Route
            path="/*"
            element={
              <>
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomeRedirect />} />
                    <Route path="/customer/home" element={<Navigate to="/" replace />} />
                    <Route path="/product/:id" element={<ProductDetail />} />
                    <Route path="/product/:id/checkout" element={<Checkout />} />
                    <Route path="/product/:id/checkout/payment" element={<PaymentPage />} />
                    <Route path="/product/:id/checkout/payment/confirm" element={<OrderConfirmPage />} />
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/categories/:slug" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/checkout/payment" element={<PaymentPage />} />
                    <Route path="/checkout/payment/confirm" element={<OrderConfirmPage />} />
                    <Route path="/order-confirmation" element={<OrderConfirmation />} />
                    <Route path="/privacy" element={<PrivacyPolicy />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </main>
                <Footer />
              </>
            }
          />

          {/* Dashboard routes - no navbar/footer */}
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
