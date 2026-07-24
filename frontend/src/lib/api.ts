const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"

export interface User {
  id: number
  name: string
  email: string
  role: "customer" | "client" | "field_sales_officer" | "admin" | "super_admin"
  phone?: string
  avatar?: string
  company?: { name: string; address?: string; gstNumber?: string; phone?: string; email?: string }
  employeeId?: string
  department?: string
  commissionRate?: number
  assignedOfficer?: number
  isActive?: boolean
  created_at?: string
}

export interface AuthResponse {
  success: boolean
  token: string
  user: User
}

export interface ApiError {
  success: false
  message: string
}

export interface PaginatedResponse<T> {
  success: boolean
  count: number
  total: number
  totalPages: number
  currentPage: number
  data: T[]
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private getToken(): string | null {
    return localStorage.getItem("token")
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken()
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> || {}),
    }
    if (token) headers["Authorization"] = `Bearer ${token}`

    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers, credentials: "include" })
    const data = await res.json()
    if (!res.ok) {
      const msg = data.errors?.length
        ? data.errors.map((e: { message: string }) => e.message).join(", ")
        : data.message || "Something went wrong"
      throw { success: false, message: msg } as ApiError
    }
    return data as T
  }

  async get<T>(path: string): Promise<T> { return this.request<T>(path, { method: "GET" }) }
  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined })
  }
  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined })
  }
  async delete<T>(path: string): Promise<T> { return this.request<T>(path, { method: "DELETE" }) }

  // ======================== AUTH ========================
  async register(data: Record<string, unknown>): Promise<AuthResponse> { return this.post("/auth/register", data) }
  async customerRegister(data: { name: string; email: string; phone: string; password: string }): Promise<AuthResponse> { return this.post("/auth/customer/register", data) }
  async login(email: string, password: string, rememberMe?: boolean): Promise<AuthResponse> { return this.post("/auth/login", { email, password, rememberMe }) }
  async customerLogin(email: string, password: string, rememberMe?: boolean): Promise<AuthResponse> { return this.post("/auth/customer/login", { email, password, rememberMe }) }
  async getMe(): Promise<{ success: boolean; user: User }> { return this.get("/auth/me") }
  async forgotPassword(email: string) { return this.post("/auth/forgot-password", { email }) }
  async resetPassword(token: string, password: string) { return this.put(`/auth/reset-password/${token}`, { password }) }
  async logout() { return this.post("/auth/logout") }
  async updateProfile(data: Record<string, unknown>) { return this.put("/auth/updatedetails", data) }
  async updatePassword(data: { currentPassword: string; newPassword: string }) { return this.put("/auth/updatepassword", data) }

  // ======================== SUPER ADMIN ========================
  async getAdminDashboard() { return this.get("/admin/dashboard") }
  async getAdminReports(params?: string) { return this.get(`/admin/reports${params ? "?" + params : ""}`) }
  async getAdminUsers(params?: string) { return this.get(`/admin/users${params ? "?" + params : ""}`) }
  async getAdminUser(id: number) { return this.get(`/admin/users/${id}`) }
  async createAdminUser(data: Record<string, unknown>) { return this.post("/admin/users", data) }
  async updateAdminUser(id: number, data: Record<string, unknown>) { return this.put(`/admin/users/${id}`, data) }
  async deleteAdminUser(id: number) { return this.delete(`/admin/users/${id}`) }
  async getAdminProducts(params?: string) { return this.get(`/admin/products${params ? "?" + params : ""}`) }
  async updateProductStatus(id: number, data: { status: string; reason?: string }) { return this.put(`/admin/products/${id}/status`, data) }
  async getAdminOrders(params?: string) { return this.get(`/admin/orders${params ? "?" + params : ""}`) }
  async getAdminPayments(params?: string) { return this.get(`/admin/payments${params ? "?" + params : ""}`) }
  async getAdminCommissionStats() { return this.get("/admin/commissions/stats") }
  async getAdminCommissions(params?: string) { return this.get(`/admin/commissions${params ? "?" + params : ""}`) }
  async getAdminCommission(id: number) { return this.get(`/admin/commissions/${id}`) }
  async approveCommission(id: number, data?: Record<string, unknown>) { return this.put(`/admin/commissions/${id}/approve`, data) }
  async rejectCommission(id: number, data?: Record<string, unknown>) { return this.put(`/admin/commissions/${id}/reject`, data) }
  async payCommission(id: number, data?: Record<string, unknown>) { return this.put(`/admin/commissions/${id}/pay`, data) }
  async getAdminCustomers(params?: string) { return this.get(`/admin/customers${params ? "?" + params : ""}`) }
  async getAdminCustomer(id: number) { return this.get(`/admin/customers/${id}`) }
  async deleteAdminCustomer(id: number) { return this.delete(`/admin/customers/${id}`) }
  async getAdminNotifications(params?: string) { return this.get(`/admin/notifications${params ? "?" + params : ""}`) }
  async sendAdminNotification(data: Record<string, unknown>) { return this.post("/admin/notifications", data) }
  async getAdminSettings() { return this.get("/admin/settings") }
  async updateAdminSettings(data: Record<string, unknown>) { return this.put("/admin/settings", data) }

  // ======================== CLIENT - PRODUCTS ========================
  async getProducts(params?: string) { return this.get(`/products${params ? "?" + params : ""}`) }
  async getProductStats() { return this.get("/products/stats") }
  async getProductCategories() { return this.get("/products/categories") }
  async getLowStockProducts() { return this.get("/products/low-stock") }
  async getProduct(id: number) { return this.get(`/products/${id}`) }
  async createProduct(data: Record<string, unknown>) { return this.post("/products", data) }
  async updateProduct(id: number, data: Record<string, unknown>) { return this.put(`/products/${id}`, data) }
  async deleteProduct(id: number) { return this.delete(`/products/${id}`) }
  async updateStock(id: number, data: { stock: number; operation?: string }) { return this.put(`/products/${id}/stock`, data) }
  async bulkUpdateProducts(data: { ids: number[]; updates: Record<string, unknown> }) { return this.put("/products/bulk", data) }

  // ======================== CLIENT - ORDERS ========================
  async getOrders(params?: string) { return this.get(`/orders${params ? "?" + params : ""}`) }
  async getOrderStats(params?: string) { return this.get(`/orders/stats${params ? "?" + params : ""}`) }
  async getOrder(id: number) { return this.get(`/orders/${id}`) }
  async createOrder(data: Record<string, unknown>) { return this.post("/orders", data) }
  async updateOrder(id: number, data: Record<string, unknown>) { return this.put(`/orders/${id}`, data) }
  async updateOrderStatus(id: number, data: { status: string; notes?: string; trackingNumber?: string; trackingUrl?: string }) { return this.put(`/orders/${id}/status`, data) }
  async cancelOrder(id: number, data?: { reason?: string }) { return this.put(`/orders/${id}/cancel`, data) }

  // ======================== CLIENT - CUSTOMERS ========================
  async getCustomers(params?: string) { return this.get(`/customers${params ? "?" + params : ""}`) }
  async getCustomerStats() { return this.get("/customers/stats") }
  async getClientCustomer(id: number) { return this.get(`/customers/${id}`) }
  async createCustomer(data: Record<string, unknown>) { return this.post("/customers", data) }
  async updateCustomer(id: number, data: Record<string, unknown>) { return this.put(`/customers/${id}`, data) }
  async deleteClientCustomer(id: number) { return this.delete(`/customers/${id}`) }
  async assignFso(customerId: number, fsoId: number) { return this.put(`/customers/${customerId}/assign-fso`, { fieldSalesOfficer: fsoId }) }
  async addCustomerAddress(customerId: number, data: Record<string, unknown>) { return this.post(`/customers/${customerId}/addresses`, data) }
  async updateCustomerAddress(customerId: number, addressId: number, data: Record<string, unknown>) { return this.put(`/customers/${customerId}/addresses/${addressId}`, data) }
  async deleteCustomerAddress(customerId: number, addressId: number) { return this.delete(`/customers/${customerId}/addresses/${addressId}`) }
  async addCustomerNote(customerId: number, data: { content: string; isInternal?: boolean }) { return this.post(`/customers/${customerId}/notes`, data) }
  async getCustomerOrders(customerId: number, params?: string) { return this.get(`/customers/${customerId}/orders${params ? "?" + params : ""}`) }

  // ======================== CLIENT - COMMISSIONS ========================
  async getClientCommissions(params?: string) { return this.get(`/commissions${params ? "?" + params : ""}`) }
  async getClientCommissionStats(params?: string) { return this.get(`/commissions/stats${params ? "?" + params : ""}`) }
  async getClientCommission(id: number) { return this.get(`/commissions/${id}`) }
  async approveClientCommission(id: number, data?: Record<string, unknown>) { return this.put(`/commissions/${id}/approve`, data) }
  async rejectClientCommission(id: number, data: { reason: string }) { return this.put(`/commissions/${id}/reject`, data) }
  async payClientCommission(id: number, data?: Record<string, unknown>) { return this.put(`/commissions/${id}/pay`, data) }
  async bulkApproveCommissions(data: { ids: number[]; notes?: string }) { return this.put("/commissions/bulk-approve", data) }
  async bulkPayCommissions(data: { ids: number[]; paymentReference?: string; paymentMethod?: string }) { return this.put("/commissions/bulk-pay", data) }

  // ======================== CLIENT - CART & WISHLIST ========================
  async getCart() { return this.get("/cart") }
  async addToCart(data: { productId: number; quantity?: number }) { return this.post("/cart/items", data) }
  async updateCartItem(itemId: number, data: { quantity: number }) { return this.put(`/cart/items/${itemId}`, data) }
  async removeFromCart(itemId: number) { return this.delete(`/cart/items/${itemId}`) }
  async clearCart() { return this.delete("/cart") }
  async getWishlist() { return this.get("/cart/wishlist") }
  async addToWishlist(productId: number) { return this.post("/cart/wishlist", { productId }) }
  async removeFromWishlist(productId: number) { return this.delete(`/cart/wishlist/${productId}`) }

  // ======================== CLIENT - PAYMENTS ========================
  async getMyPayments(params?: string) { return this.get(`/payments/my${params ? "?" + params : ""}`) }

  // ======================== FSO ========================
  async getFsoProfile() { return this.get("/fso/profile") }
  async updateFsoProfile(data: Record<string, unknown>) { return this.put("/fso/profile", data) }
  async getFsoOrders(params?: string) { return this.get(`/fso/orders/my-orders${params ? "?" + params : ""}`) }
  async createFsoOrder(data: Record<string, unknown>) { return this.post("/fso/orders", data) }
  async updateFsoOrderStatus(id: number, data: { status: string; notes?: string }) { return this.put(`/fso/orders/${id}/status`, data) }
  async getFsoCustomers(params?: string) { return this.get(`/fso/customers/my-customers${params ? "?" + params : ""}`) }
  async createFsoCustomer(data: Record<string, unknown>) { return this.post("/fso/customers", data) }
  async getFsoCustomer(id: number) { return this.get(`/fso/customers/${id}`) }
  async getFsoProducts(params?: string) { return this.get(`/fso/products${params ? "?" + params : ""}`) }
  async getFsoProduct(id: number) { return this.get(`/fso/products/${id}`) }
  async searchFsoProducts(params?: string) { return this.get(`/fso/products/search${params ? "?" + params : ""}`) }
  async getFsoCart() { return this.get("/fso/cart") }
  async addFsoCartItem(data: { productId: number; quantity?: number }) { return this.post("/fso/cart", data) }
  async updateFsoCartItem(itemId: number, data: { quantity: number }) { return this.put(`/fso/cart/${itemId}`, data) }
  async removeFsoCartItem(itemId: number) { return this.delete(`/fso/cart/${itemId}`) }
  async clearFsoCart() { return this.delete("/fso/cart") }
  async getFsoVisitStats() { return this.get("/fso/visits/stats") }
  async getFsoVisits(params?: string) { return this.get(`/fso/visits${params ? "?" + params : ""}`) }
  async getFsoVisit(id: number) { return this.get(`/fso/visits/${id}`) }
  async createFsoVisit(data: Record<string, unknown>) { return this.post("/fso/visits", data) }
  async updateFsoVisit(id: number, data: Record<string, unknown>) { return this.put(`/fso/visits/${id}`, data) }
  async deleteFsoVisit(id: number) { return this.delete(`/fso/visits/${id}`) }
  async getFsoCommissions() { return this.get("/fso/commissions/dashboard") }
  async getFsoCommissionHistory(params?: string) { return this.get(`/fso/commissions/history${params ? "?" + params : ""}`) }
  async getFsoPerformance() { return this.get("/fso/commissions/performance") }

  // ======================== CUSTOMER ========================
  async getCustomerProfile() { return this.get("/customer/profile") }
  async updateCustomerProfile(data: Record<string, unknown>) { return this.put("/customer/profile", data) }
  async getMyOrders(params?: string) { return this.get(`/customer/orders${params ? "?" + params : ""}`) }
  async getMyOrder(id: number) { return this.get(`/customer/orders/${id}`) }
  async createMyOrder(data: Record<string, unknown>) { return this.post("/customer/orders", data) }
  async cancelMyOrder(id: number, data?: { reason?: string }) { return this.put(`/customer/orders/${id}/cancel`, data) }
  async getMyWishlist() { return this.get("/customer/wishlist") }
  async addMyWishlist(productId: number) { return this.post("/customer/wishlist", { productId }) }
  async removeMyWishlist(productId: number) { return this.delete(`/customer/wishlist/${productId}`) }
  async getMyAddresses() { return this.get("/customer/addresses") }
  async addMyAddress(data: Record<string, unknown>) { return this.post("/customer/addresses", data) }
  async updateMyAddress(addressId: number, data: Record<string, unknown>) { return this.put(`/customer/addresses/${addressId}`, data) }
  async deleteMyAddress(addressId: number) { return this.delete(`/customer/addresses/${addressId}`) }
  async getMyNotifications(params?: string) { return this.get(`/notifications${params ? "?" + params : ""}`) }
  async markNotificationRead(id: number) { return this.put(`/notifications/${id}/read`) }

  // ======================== RETURNS ========================
  async createReturnRequest(data: Record<string, unknown>) { return this.post("/customer/returns", data) }
  async getMyReturns(params?: string) { return this.get(`/customer/returns${params ? "?" + params : ""}`) }
  async getMyReturn(id: number) { return this.get(`/customer/returns/${id}`) }
  async cancelMyReturn(id: number) { return this.put(`/customer/returns/${id}/cancel`) }
  async getAdminReturns(params?: string) { return this.get(`/returns${params ? "?" + params : ""}`) }
  async getAdminReturn(id: number) { return this.get(`/returns/${id}`) }
  async approveReturn(id: number, data?: Record<string, unknown>) { return this.put(`/returns/${id}/approve`, data) }
  async rejectReturn(id: number, data: { rejectionReason: string }) { return this.put(`/returns/${id}/reject`, data) }
  async receiveReturn(id: number, data?: Record<string, unknown>) { return this.put(`/returns/${id}/receive`, data) }
  async processRefund(id: number, data?: Record<string, unknown>) { return this.put(`/returns/${id}/process-refund`, data) }
  async completeReturn(id: number) { return this.put(`/returns/${id}/complete`) }

  // ======================== TRACKING ========================
  async trackOrder(trackingNumber: string) { return this.get(`/tracking/track/${trackingNumber}`) }
  async getTrackingStats() { return this.get("/tracking/stats") }
  async getOrderTracking(orderId: number) { return this.get(`/tracking/customer/orders/${orderId}`) }
  async getTrackingEvents(params?: string) { return this.get(`/tracking${params ? "?" + params : ""}`) }
  async createTrackingEvent(data: Record<string, unknown>) { return this.post("/tracking", data) }

  // ======================== NOTIFICATIONS ========================
  async getNotifications(params?: string) { return this.get(`/notifications${params ? "?" + params : ""}`) }
  async getUnreadCount() { return this.get("/notifications/unread-count") }
  async markAllRead() { return this.put("/notifications/read-all") }
  async markNotificationAsRead(id: number) { return this.put(`/notifications/${id}/read`) }
  async deleteNotification(id: number) { return this.delete(`/notifications/${id}`) }

  // ======================== REVIEWS ========================
  async getProductReviews(productId: number, params?: string) { return this.get(`/reviews/product/${productId}${params ? "?" + params : ""}`) }
  async getMyReviews(params?: string) { return this.get(`/reviews/my${params ? "?" + params : ""}`) }
  async createReview(data: Record<string, unknown>) { return this.post("/reviews", data) }

  // ======================== REPORTS ========================
  async getSalesByProduct(params?: string) { return this.get(`/reports/sales/by-product${params ? "?" + params : ""}`) }
  async getSalesByCompany(params?: string) { return this.get(`/reports/sales/by-company${params ? "?" + params : ""}`) }
  async getSalesByOfficer(params?: string) { return this.get(`/reports/sales/by-officer${params ? "?" + params : ""}`) }
  async getRevenueByMonth(params?: string) { return this.get(`/reports/revenue/by-month${params ? "?" + params : ""}`) }
  async getProfitAnalysis(params?: string) { return this.get(`/reports/profit${params ? "?" + params : ""}`) }
  async getReportDashboard() { return this.get("/reports/dashboard") }
  async getAIDashboard() { return this.get("/reports/dashboard/ai") }
  async exportReport(type: string, format?: string) { return this.get(`/reports/export?type=${type}&format=${format || "json"}`) }

  // ======================== WALLET ========================
  async getWallet() { return this.get("/wallet") }
  async getWalletTransactions(params?: string) { return this.get(`/wallet/transactions${params ? "?" + params : ""}`) }
  async getWalletSummary() { return this.get("/wallet/summary") }
  async requestWithdrawal(data: Record<string, unknown>) { return this.post("/wallet/withdraw", data) }
  async getMyWithdrawals(params?: string) { return this.get(`/wallet/withdrawals${params ? "?" + params : ""}`) }

  // ======================== LEADS ========================
  async getLeadStats() { return this.get("/leads/stats") }
  async getLeadFunnel() { return this.get("/leads/funnel") }
  async getMyLeads(params?: string) { return this.get(`/leads/my${params ? "?" + params : ""}`) }
  async getAllLeads(params?: string) { return this.get(`/leads${params ? "?" + params : ""}`) }
  async getLead(id: number) { return this.get(`/leads/${id}`) }
  async createLead(data: Record<string, unknown>) { return this.post("/leads", data) }
  async updateLead(id: number, data: Record<string, unknown>) { return this.put(`/leads/${id}`, data) }
  async convertLead(id: number, data?: Record<string, unknown>) { return this.post(`/leads/${id}/convert`, data) }
  async addLeadNote(id: number, data: { content: string }) { return this.post(`/leads/${id}/notes`, data) }
  async distributeLeads(data: Record<string, unknown>) { return this.post("/leads/distribute", data) }

  // ======================== CAMPAIGNS ========================
  async getMyCampaigns(params?: string) { return this.get(`/campaigns/my${params ? "?" + params : ""}`) }
  async getCampaigns(params?: string) { return this.get(`/campaigns${params ? "?" + params : ""}`) }
  async getCampaignOverview() { return this.get("/campaigns/stats/overview") }
  async createCampaign(data: Record<string, unknown>) { return this.post("/campaigns", data) }
  async getCampaign(id: number) { return this.get(`/campaigns/${id}`) }
  async getCampaignStats(id: number) { return this.get(`/campaigns/${id}/stats`) }

  // ======================== GAMIFICATION ========================
  async getLeaderboard(params?: string) { return this.get(`/gamification/leaderboard${params ? "?" + params : ""}`) }
  async getMyRank() { return this.get("/gamification/leaderboard/me") }
  async getMyAchievements() { return this.get("/gamification/achievements") }
  async getMyStreak() { return this.get("/gamification/streak") }
  async getMyLevel() { return this.get("/gamification/level") }
  async getAllBadges() { return this.get("/gamification/badges") }
  async getMyMissions() { return this.get("/gamification/missions/my") }
  async joinMission(id: number) { return this.post(`/gamification/missions/${id}/join`) }

  // ======================== INCENTIVES ========================
  async getIncentiveEligibility() { return this.get("/incentives/eligibility") }
  async claimIncentive(ruleId: number) { return this.post(`/incentives/claim/${ruleId}`) }
  async getMyIncentives(params?: string) { return this.get(`/incentives/my${params ? "?" + params : ""}`) }

  // ======================== CHATS ========================
  async getChats(params?: string) { return this.get(`/chats${params ? "?" + params : ""}`) }
  async getChatUnreadCount() { return this.get("/chats/unread-count") }
  async getChat(id: number) { return this.get(`/chats/${id}`) }
  async sendMessage(chatId: number, data: { content: string; type?: string }) { return this.post(`/chats/${chatId}/messages`, data) }
  async createDirectChat(participantId: string) { return this.post("/chats/direct", { participantId }) }
  async createSupportChat(data: { subject?: string; initialMessage?: string; relatedOrderId?: string }) { return this.post("/chats/support", data) }
  async markChatRead(chatId: number) { return this.put(`/chats/${chatId}/read`) }
  async closeChat(chatId: number) { return this.put(`/chats/${chatId}/close`) }
  async reopenChat(chatId: number) { return this.put(`/chats/${chatId}/reopen`) }
  async searchChatMessages(chatId: number, q: string) { return this.get(`/chats/${chatId}/search?q=${encodeURIComponent(q)}`) }

  // ======================== CATEGORIES ========================
  async getCategoryTree() { return this.get("/categories/tree") }
  async getCategories(params?: string) { return this.get(`/categories${params ? "?" + params : ""}`) }

  // ======================== CMS ========================
  async getCmsPages(params?: string) { return this.get(`/cms${params ? "?" + params : ""}`) }

  // ======================== PUBLIC (no auth) ========================
  async getPublicProducts(params?: string) { return this.get(`/public/products${params ? "?" + params : ""}`) }
  async getPublicProduct(id: number) { return this.get(`/public/products/${id}`) }
  async getPublicCategories() { return this.get("/public/categories") }
  async searchPublicProducts(q: string, params?: string) { return this.get(`/public/products/search?q=${encodeURIComponent(q)}${params ? "&" + params : ""}`) }

  // ======================== UPLOADS ========================
  async uploadAvatar(file: File) {
    const formData = new FormData()
    formData.append("avatar", file)
    const token = this.getToken()
    const res = await fetch(`${this.baseUrl}/upload/avatar`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
      credentials: "include",
    })
    return res.json()
  }
}

export const api = new ApiClient(API_BASE)
