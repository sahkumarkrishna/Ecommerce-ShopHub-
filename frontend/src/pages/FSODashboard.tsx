import { useState, useEffect, useCallback } from "react";
import StatCard from "@/components/dashboard/StatCard";
import DataTable, { type Column } from "@/components/dashboard/DataTable";
import StatusBadge, {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/components/dashboard/StatusBadge";
import Modal from "@/components/dashboard/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import {
  ShoppingCart, Users, MapPin, CreditCard, Package, Target,
  TrendingUp, Plus, Eye, Pencil, Trash2, Clock, CheckCircle,
  Search, RefreshCw, ArrowRight, Star, MessageSquare,
} from "lucide-react";

type TabKey =
  | "overview"
  | "orders"
  | "customers"
  | "visits"
  | "products"
  | "commissions"
  | "leads"
  | "profile";

interface OverviewStats {
  totalOrders: number;
  totalCustomers: number;
  totalVisits: number;
  totalCommission: number;
  pendingOrders: number;
  completedVisits: number;
  leadsConverted: number;
}

interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  items: OrderItem[];
  total: number;
  status: string;
  shippingAddress: string;
  paymentMethod: string;
  createdAt: string;
  updatedAt: string;
}

interface Address {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

interface CustomerNote {
  id: string;
  content: string;
  createdAt: string;
}

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  totalSpent: number;
  orderCount: number;
  addresses: Address[];
  notes: CustomerNote[];
  createdAt: string;
}

interface Visit {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  location: string;
  visitType: string;
  outcome: string;
  notes: string;
  orderAmount: number;
  createdAt: string;
}

interface VisitStats {
  todayVisits: number;
  totalVisits: number;
  successfulToday: number;
  totalRevenue: number;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string;
  owner: string;
  description: string;
}

interface CommissionRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  status: string;
  date: string;
}

interface CommissionSummary {
  totalEarned: number;
  pendingPayout: number;
  paidOut: number;
  thisMonth: number;
}

interface PerformanceMetrics {
  totalSales: number;
  avgOrderValue: number;
  conversionRate: number;
  customerRetention: number;
  topProducts: { name: string; count: number }[];
}

interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  source: string;
  status: string;
  score: number;
  estimatedValue: number;
  notes: string;
  followUpDate: string;
  createdAt: string;
}

interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  role: string;
  joinDate: string;
}

interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
}

const ORDER_STATUSES = [
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "packed", label: "Packed" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
];

const VISIT_TYPES = [
  { value: "initial", label: "Initial Visit" },
  { value: "follow_up", label: "Follow-up" },
  { value: "delivery", label: "Delivery" },
  { value: "support", label: "Support" },
  { value: "presentation", label: "Presentation" },
];

const VISIT_OUTCOMES = [
  { value: "successful", label: "Successful" },
  { value: "pending", label: "Pending" },
  { value: "rescheduled", label: "Rescheduled" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_answer", label: "No Answer" },
];

const LEAD_STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal_sent", label: "Proposal Sent" },
  { value: "negotiation", label: "Negotiation" },
  { value: "converted", label: "Converted" },
  { value: "lost", label: "Lost" },
];

const LEAD_SOURCES = [
  { value: "referral", label: "Referral" },
  { value: "website", label: "Website" },
  { value: "cold_call", label: "Cold Call" },
  { value: "social_media", label: "Social Media" },
  { value: "event", label: "Event" },
  { value: "other", label: "Other" },
];

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "credit", label: "Credit" },
];

const mockOverviewStats: OverviewStats = {
  totalOrders: 156,
  totalCustomers: 89,
  totalVisits: 342,
  totalCommission: 12450.75,
  pendingOrders: 23,
  completedVisits: 298,
  leadsConverted: 45,
};

const mockOrders: Order[] = [
  {
    id: "1", orderNumber: "ORD-2026-001", customerId: "c1", customerName: "Acme Corp",
    items: [
      { productId: "p1", productName: "Widget A", quantity: 10, price: 25 },
      { productId: "p2", productName: "Gadget B", quantity: 5, price: 45 },
    ],
    total: 475, status: "confirmed", shippingAddress: "123 Main St, New York, NY 10001",
    paymentMethod: "card", createdAt: "2026-07-20T10:00:00Z", updatedAt: "2026-07-20T10:00:00Z",
  },
  {
    id: "2", orderNumber: "ORD-2026-002", customerId: "c2", customerName: "Tech Solutions Inc",
    items: [{ productId: "p3", productName: "Premium Kit", quantity: 2, price: 150 }],
    total: 300, status: "processing", shippingAddress: "456 Oak Ave, Los Angeles, CA 90001",
    paymentMethod: "bank_transfer", createdAt: "2026-07-19T14:30:00Z", updatedAt: "2026-07-19T14:30:00Z",
  },
  {
    id: "3", orderNumber: "ORD-2026-003", customerId: "c3", customerName: "Global Industries",
    items: [{ productId: "p1", productName: "Widget A", quantity: 20, price: 25 }],
    total: 500, status: "delivered", shippingAddress: "789 Pine Rd, Chicago, IL 60601",
    paymentMethod: "cash", createdAt: "2026-07-18T09:15:00Z", updatedAt: "2026-07-21T16:00:00Z",
  },
];

const mockCustomers: Customer[] = [
  {
    id: "c1", name: "Acme Corp", phone: "+1-555-0101", email: "info@acmecorp.com",
    company: "Acme Corporation", totalSpent: 5250, orderCount: 12,
    addresses: [{ id: "a1", label: "HQ", street: "123 Main St", city: "New York", state: "NY", zipCode: "10001" }],
    notes: [{ id: "n1", content: "Prefers morning deliveries", createdAt: "2026-07-15T10:00:00Z" }],
    createdAt: "2026-01-15T00:00:00Z",
  },
  {
    id: "c2", name: "Tech Solutions Inc", phone: "+1-555-0102", email: "contact@techsolutions.com",
    company: "Tech Solutions Inc", totalSpent: 3800, orderCount: 8,
    addresses: [{ id: "a2", label: "Office", street: "456 Oak Ave", city: "Los Angeles", state: "CA", zipCode: "90001" }],
    notes: [],
    createdAt: "2026-02-20T00:00:00Z",
  },
  {
    id: "c3", name: "Global Industries", phone: "+1-555-0103", email: "orders@globalind.com",
    company: "Global Industries LLC", totalSpent: 8900, orderCount: 22,
    addresses: [{ id: "a3", label: "Warehouse", street: "789 Pine Rd", city: "Chicago", state: "IL", zipCode: "60601" }],
    notes: [{ id: "n2", content: "Bulk order customer - give priority", createdAt: "2026-03-10T00:00:00Z" }],
    createdAt: "2025-11-01T00:00:00Z",
  },
];

const mockVisits: Visit[] = [
  {
    id: "v1", customerId: "c1", customerName: "Acme Corp", customerPhone: "+1-555-0101",
    location: "123 Main St, New York, NY", visitType: "follow_up", outcome: "successful",
    notes: "Discussed new product line, interested in bulk pricing", orderAmount: 2500,
    createdAt: "2026-07-22T09:00:00Z",
  },
  {
    id: "v2", customerId: "c2", customerName: "Tech Solutions Inc", customerPhone: "+1-555-0102",
    location: "456 Oak Ave, Los Angeles, CA", visitType: "initial", outcome: "successful",
    notes: "First meeting, showed product catalog", orderAmount: 0, createdAt: "2026-07-22T14:00:00Z",
  },
  {
    id: "v3", customerId: "c3", customerName: "Global Industries", customerPhone: "+1-555-0103",
    location: "789 Pine Rd, Chicago, IL", visitType: "delivery", outcome: "pending",
    notes: "Delivery scheduled for tomorrow", orderAmount: 1200, createdAt: "2026-07-21T11:00:00Z",
  },
];

const mockVisitStats: VisitStats = {
  todayVisits: 3, totalVisits: 342, successfulToday: 2, totalRevenue: 45200,
};

const mockProducts: Product[] = [
  { id: "p1", name: "Widget A", sku: "WGT-001", price: 25, stock: 500, category: "Widgets", owner: "Admin", description: "Standard widget for general use" },
  { id: "p2", name: "Gadget B", sku: "GDG-002", price: 45, stock: 200, category: "Gadgets", owner: "Admin", description: "Advanced gadget with premium features" },
  { id: "p3", name: "Premium Kit", sku: "PKG-003", price: 150, stock: 75, category: "Kits", owner: "Admin", description: "Complete premium kit with accessories" },
  { id: "p4", name: "Starter Pack", sku: "PKG-004", price: 89, stock: 120, category: "Kits", owner: "Admin", description: "Perfect starter pack for new customers" },
  { id: "p5", name: "Pro Accessory", sku: "ACC-005", price: 35, stock: 300, category: "Accessories", owner: "Admin", description: "Professional-grade accessory" },
];

const mockCommissions: CommissionRecord[] = [
  { id: "cm1", orderId: "1", orderNumber: "ORD-2026-001", customerName: "Acme Corp", amount: 475, commissionRate: 5, commissionAmount: 23.75, status: "pending", date: "2026-07-20" },
  { id: "cm2", orderId: "2", orderNumber: "ORD-2026-002", customerName: "Tech Solutions Inc", amount: 300, commissionRate: 5, commissionAmount: 15, status: "approved", date: "2026-07-19" },
  { id: "cm3", orderId: "3", orderNumber: "ORD-2026-003", customerName: "Global Industries", amount: 500, commissionRate: 5, commissionAmount: 25, status: "paid", date: "2026-07-18" },
];

const mockCommissionSummary: CommissionSummary = {
  totalEarned: 12450.75, pendingPayout: 1250.5, paidOut: 11200.25, thisMonth: 1850.0,
};

const mockPerformance: PerformanceMetrics = {
  totalSales: 45200, avgOrderValue: 289.74, conversionRate: 32.5, customerRetention: 78.3,
  topProducts: [
    { name: "Widget A", count: 156 },
    { name: "Premium Kit", count: 89 },
    { name: "Gadget B", count: 67 },
  ],
};

const mockLeads: Lead[] = [
  { id: "l1", name: "Sarah Johnson", phone: "+1-555-0201", email: "sarah@startup.io", company: "Startup IO", source: "website", status: "new", score: 85, estimatedValue: 5000, notes: "Interested in enterprise plan", followUpDate: "2026-07-25", createdAt: "2026-07-18" },
  { id: "l2", name: "Mike Chen", phone: "+1-555-0202", email: "mike@bigcorp.com", company: "Big Corp", source: "referral", status: "contacted", score: 72, estimatedValue: 12000, notes: "Referred by Acme Corp", followUpDate: "2026-07-24", createdAt: "2026-07-15" },
  { id: "l3", name: "Lisa Park", phone: "+1-555-0203", email: "lisa@retailshop.com", company: "Retail Shop", source: "cold_call", status: "qualified", score: 65, estimatedValue: 3500, notes: "Needs bulk pricing info", followUpDate: "2026-07-26", createdAt: "2026-07-10" },
  { id: "l4", name: "James Wilson", phone: "+1-555-0204", email: "james@buildco.com", company: "BuildCo", source: "event", status: "proposal_sent", score: 90, estimatedValue: 25000, notes: "Met at trade show, very interested", followUpDate: "2026-07-23", createdAt: "2026-07-05" },
  { id: "l5", name: "Anna Lee", phone: "+1-555-0205", email: "anna@designlab.com", company: "Design Lab", source: "social_media", status: "negotiation", score: 78, estimatedValue: 8000, notes: "Negotiating terms", followUpDate: "2026-07-22", createdAt: "2026-07-01" },
];

const mockProfile: Profile = {
  id: "fso1", name: "John Smith", email: "john.smith@company.com",
  phone: "+1-555-0300", avatar: "", role: "Field Sales Officer", joinDate: "2025-06-15",
};

export default function FSODashboard() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(false);

  const [overviewStats, setOverviewStats] = useState<OverviewStats>(mockOverviewStats);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [visitStats, setVisitStats] = useState<VisitStats>(mockVisitStats);
  const [products, setProducts] = useState<Product[]>([]);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [commissionSummary, setCommissionSummary] = useState<CommissionSummary>(mockCommissionSummary);
  const [performance, setPerformance] = useState<PerformanceMetrics>(mockPerformance);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [profile, setProfile] = useState<Profile>(mockProfile);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<string>("");
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const [orderSearch, setOrderSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [visitSearch, setVisitSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [leadSearch, setLeadSearch] = useState("");

  const [newOrder, setNewOrder] = useState({
    customerId: "",
    items: [{ productId: "", productName: "", quantity: 1, price: 0 }] as CartItem[],
    shippingAddress: "",
    paymentMethod: "cash",
  });

  const [newCustomer, setNewCustomer] = useState({ name: "", phone: "", email: "", company: "" });

  const [newVisit, setNewVisit] = useState({
    customerName: "", customerPhone: "", location: "", visitType: "initial",
    outcome: "pending", notes: "", orderAmount: 0,
  });

  const [newLead, setNewLead] = useState({
    name: "", phone: "", email: "", company: "", source: "referral",
    estimatedValue: 0, notes: "", followUpDate: "",
  });

  const [leadUpdate, setLeadUpdate] = useState({
    status: "", notes: "", followUpDate: "", estimatedValue: 0,
  });

  const [addressForm, setAddressForm] = useState({
    label: "", street: "", city: "", state: "", zipCode: "",
  });

  const [noteForm, setNoteForm] = useState("");

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "overview", label: "Overview", icon: <TrendingUp className="h-4 w-4" /> },
    { key: "orders", label: "My Orders", icon: <ShoppingCart className="h-4 w-4" /> },
    { key: "customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
    { key: "visits", label: "Visits", icon: <MapPin className="h-4 w-4" /> },
    { key: "products", label: "Products", icon: <Package className="h-4 w-4" /> },
    { key: "commissions", label: "Commissions", icon: <CreditCard className="h-4 w-4" /> },
    { key: "leads", label: "Leads", icon: <Target className="h-4 w-4" /> },
    { key: "profile", label: "Profile", icon: <Star className="h-4 w-4" /> },
  ];

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, customersRes, statsRes] = await Promise.all([
        api.getFsoOrders(), api.getFsoCustomers(), api.getFsoVisitStats(),
      ]);
      const oData = (ordersRes as any)?.data || ordersRes;
      const cData = (customersRes as any)?.data || customersRes;
      const sData = (statsRes as any)?.data || statsRes;
      if (Array.isArray(oData) && oData.length) setOrders(oData);
      if (Array.isArray(cData) && cData.length) setCustomers(cData);
      if (sData) {
        setOverviewStats({
          totalOrders: sData.totalOrders ?? (Array.isArray(oData) ? oData.length : 0),
          totalCustomers: sData.totalCustomers ?? (Array.isArray(cData) ? cData.length : 0),
          totalVisits: sData.totalVisits ?? 0,
          totalCommission: sData.totalCommission ?? 0,
          pendingOrders: sData.pendingOrders ?? 0,
          completedVisits: sData.completedVisits ?? 0,
          leadsConverted: sData.leadsConverted ?? 0,
        });
      }
    } catch {
      setOverviewStats(mockOverviewStats);
      if (!orders.length) setOrders(mockOrders);
      if (!customers.length) setCustomers(mockCustomers);
    } finally {
      setLoading(false);
    }
  }, [orders.length, customers.length]);

  const loadOrders = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const res = await api.getFsoOrders(params);
      const data = (res as any)?.data || res;
      setOrders(Array.isArray(data) && data.length ? data : mockOrders);
    } catch {
      setOrders(mockOrders);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const res = await api.getFsoCustomers(params);
      const data = (res as any)?.data || res;
      setCustomers(Array.isArray(data) && data.length ? data : mockCustomers);
    } catch {
      setCustomers(mockCustomers);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadVisits = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const [visitsRes, statsRes] = await Promise.all([
        api.getFsoVisits(params), api.getFsoVisitStats(),
      ]);
      const vData = (visitsRes as any)?.data || visitsRes;
      const sData = (statsRes as any)?.data || statsRes;
      setVisits(Array.isArray(vData) && vData.length ? vData : mockVisits);
      if (sData) setVisitStats(sData);
    } catch {
      setVisits(mockVisits);
      setVisitStats(mockVisitStats);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const res = await api.getFsoProducts(params);
      const data = (res as any)?.data || res;
      setProducts(Array.isArray(data) && data.length ? data : mockProducts);
    } catch {
      setProducts(mockProducts);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCommissions = useCallback(async () => {
    setLoading(true);
    try {
      const [commRes, histRes, perfRes] = await Promise.all([
        api.getFsoCommissions(), api.getFsoCommissionHistory(), api.getFsoPerformance(),
      ]);
      const cData = (commRes as any)?.data || commRes;
      const hData = (histRes as any)?.data || histRes;
      const pData = (perfRes as any)?.data || perfRes;
      if (cData?.totalEarned !== undefined) setCommissionSummary(cData);
      if (Array.isArray(hData) && hData.length) setCommissions(hData);
      if (pData?.totalSales !== undefined) setPerformance(pData);
    } catch {
      setCommissionSummary(mockCommissionSummary);
      setCommissions(mockCommissions);
      setPerformance(mockPerformance);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLeads = useCallback(async (params: any = {}) => {
    setLoading(true);
    try {
      const res = await api.getMyLeads(params);
      const data = (res as any)?.data || res;
      setLeads(Array.isArray(data) && data.length ? data : mockLeads);
    } catch {
      setLeads(mockLeads);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getFsoProfile();
      const data = (res as any)?.data || res;
      if (data?.name) setProfile(data);
    } catch {
      setProfile(mockProfile);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    switch (activeTab) {
      case "overview": loadOverview(); break;
      case "orders": loadOrders({ search: orderSearch }); break;
      case "customers": loadCustomers({ search: customerSearch }); break;
      case "visits": loadVisits({ search: visitSearch }); break;
      case "products": loadProducts({ search: productSearch }); break;
      case "commissions": loadCommissions(); break;
      case "leads": loadLeads({ search: leadSearch }); break;
      case "profile": loadProfile(); break;
    }
  }, [activeTab]);

  const openModal = (type: string, item?: any) => {
    setModalType(type);
    setSelectedItem(item || null);
    if (item) {
      if (type === "updateStatus") setLeadUpdate({ status: item.status, notes: item.notes || "", followUpDate: item.followUpDate || "", estimatedValue: item.estimatedValue || 0 });
      if (type === "editVisit") setNewVisit({ customerName: item.customerName, customerPhone: item.customerPhone, location: item.location, visitType: item.visitType, outcome: item.outcome, notes: item.notes, orderAmount: item.orderAmount });
      if (type === "editCustomer") setNewCustomer({ name: item.name, phone: item.phone, email: item.email, company: item.company });
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalType("");
    setSelectedItem(null);
    setNewOrder({ customerId: "", items: [{ productId: "", productName: "", quantity: 1, price: 0 }], shippingAddress: "", paymentMethod: "cash" });
    setNewCustomer({ name: "", phone: "", email: "", company: "" });
    setNewVisit({ customerName: "", customerPhone: "", location: "", visitType: "initial", outcome: "pending", notes: "", orderAmount: 0 });
    setNewLead({ name: "", phone: "", email: "", company: "", source: "referral", estimatedValue: 0, notes: "", followUpDate: "" });
    setLeadUpdate({ status: "", notes: "", followUpDate: "", estimatedValue: 0 });
    setAddressForm({ label: "", street: "", city: "", state: "", zipCode: "" });
    setNoteForm("");
  };

  const handleCreateOrder = async () => {
    try {
      await api.createFsoOrder(newOrder);
      toast("New order has been placed successfully.", { title: "Order created", variant: "success" });
      closeModal();
      loadOrders({ search: orderSearch });
    } catch {
      toast("Failed to create order.", "error");
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      await api.updateFsoOrderStatus(Number(orderId), { status });
      toast("Order status changed to " + status + ".", { title: "Status updated", variant: "success" });
      closeModal();
      loadOrders({ search: orderSearch });
    } catch {
      toast("Failed to update status.", "error");
    }
  };

  const handleCreateCustomer = async () => {
    try {
      await api.createFsoCustomer(newCustomer);
      toast("New customer added successfully.", { title: "Customer created", variant: "success" });
      closeModal();
      loadCustomers({ search: customerSearch });
    } catch {
      toast("Failed to create customer.", "error");
    }
  };

  const handleUpdateCustomer = async (customerId: string) => {
    try {
      await api.put(`/fso/customers/${customerId}`, newCustomer);
      toast("Customer details updated.", { title: "Customer updated", variant: "success" });
      closeModal();
      loadCustomers({ search: customerSearch });
    } catch {
      toast("Failed to update customer.", "error");
    }
  };

  const handleAddAddress = async (customerId: string) => {
    try {
      await api.post(`/fso/customers/${customerId}/addresses`, addressForm);
      toast("New address has been saved.", { title: "Address added", variant: "success" });
      closeModal();
      loadCustomers({ search: customerSearch });
    } catch {
      toast("Failed to add address.", "error");
    }
  };

  const handleAddCustomerNote = async (customerId: string) => {
    try {
      await api.post(`/fso/customers/${customerId}/notes`, { content: noteForm });
      toast("Note has been saved.", { title: "Note added", variant: "success" });
      closeModal();
      loadCustomers({ search: customerSearch });
    } catch {
      toast("Failed to add note.", "error");
    }
  };

  const handleCreateVisit = async () => {
    try {
      await api.createFsoVisit(newVisit);
      toast("Visit logged successfully.", { title: "Visit created", variant: "success" });
      closeModal();
      loadVisits({ search: visitSearch });
    } catch {
      toast("Failed to create visit.", "error");
    }
  };

  const handleUpdateVisit = async (visitId: string) => {
    try {
      await api.updateFsoVisit(Number(visitId), newVisit);
      toast("Visit details updated.", { title: "Visit updated", variant: "success" });
      closeModal();
      loadVisits({ search: visitSearch });
    } catch {
      toast("Failed to update visit.", "error");
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    try {
      await api.deleteFsoVisit(Number(visitId));
      toast("Visit has been removed.", { title: "Visit deleted", variant: "success" });
      loadVisits({ search: visitSearch });
    } catch {
      toast("Failed to delete visit.", "error");
    }
  };

  const handleCreateLead = async () => {
    try {
      await api.createLead(newLead);
      toast("New lead added.", { title: "Lead created", variant: "success" });
      closeModal();
      loadLeads({ search: leadSearch });
    } catch {
      toast("Failed to create lead.", "error");
    }
  };

  const handleUpdateLead = async (leadId: string) => {
    try {
      await api.updateLead(Number(leadId), leadUpdate);
      toast("Lead status updated.", { title: "Lead updated", variant: "success" });
      closeModal();
      loadLeads({ search: leadSearch });
    } catch {
      toast("Failed to update lead.", "error");
    }
  };

  const handleConvertLead = async (leadId: string) => {
    try {
      await api.convertLead(Number(leadId));
      toast("Lead has been converted to a customer.", { title: "Lead converted", variant: "success" });
      closeModal();
      loadLeads({ search: leadSearch });
    } catch {
      toast("Failed to convert lead.", "error");
    }
  };

  const handleAddLeadNote = async (leadId: string) => {
    try {
      await api.addLeadNote(Number(leadId), { content: noteForm });
      toast("Lead note saved.", { title: "Note added", variant: "success" });
      closeModal();
      loadLeads({ search: leadSearch });
    } catch {
      toast("Failed to add note.", "error");
    }
  };

  const handleSaveProfile = async () => {
    try {
      await api.updateFsoProfile(profile as unknown as Record<string, unknown>);
      toast("Profile updated successfully.", { title: "Profile saved", variant: "success" });
    } catch {
      toast("Failed to update profile.", "error");
    }
  };

  const addToCart = (product: Product) => {
    const existing = newOrder.items.find((i) => i.productId === product.id);
    if (existing) {
      setNewOrder({
        ...newOrder,
        items: newOrder.items.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        ),
      });
    } else {
      setNewOrder({
        ...newOrder,
        items: [...newOrder.items, { productId: product.id, productName: product.name, quantity: 1, price: product.price }],
      });
    }
    toast(product.name + " added to order.", { title: "Added to cart", variant: "success" });
  };

  const renderLoading = () => (
    <div className="flex items-center justify-center py-20">
      <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      <span className="ml-3 text-lg text-muted-foreground">Loading...</span>
    </div>
  );

  const renderEmpty = (message: string) => (
    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
      <Package className="h-12 w-12 mb-4 opacity-50" />
      <p className="text-lg">{message}</p>
    </div>
  );

  const renderSelectField = (
    label: string,
    value: string,
    options: { value: string; label: string }[],
    onChange: (v: string) => void
  ) => (
    <div className="space-y-1">
      <label className="text-sm font-medium">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );


  const orderColumns: Column<Order>[] = [
    { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono font-medium">{r.orderNumber}</span> },
    { key: "customerName", label: "Customer", render: (r) => <span>{r.customerName}</span> },
    { key: "total", label: "Total", render: (r) => <span className="font-medium">{formatCurrency(r.total)}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "createdAt", label: "Date", render: (r) => <span className="text-sm text-muted-foreground">{formatDate(r.createdAt)}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("viewOrder", r)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("updateOrderStatus", r)}>
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const customerColumns: Column<Customer>[] = [
    { key: "name", label: "Name", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "phone", label: "Phone", render: (r) => <span className="text-sm">{r.phone}</span> },
    { key: "email", label: "Email", render: (r) => <span className="text-sm">{r.email}</span> },
    { key: "company", label: "Company", render: (r) => <span>{r.company}</span> },
    { key: "totalSpent", label: "Total Spent", render: (r) => <span className="font-medium">{formatCurrency(r.totalSpent)}</span> },
    { key: "orderCount", label: "Orders", render: (r) => <span>{r.orderCount}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("viewCustomer", r)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("editCustomer", r)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("addAddress", r)}>
            <MapPin className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("addNote", r)}>
            <MessageSquare className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const visitColumns: Column<Visit>[] = [
    { key: "customerName", label: "Customer", render: (r) => <span className="font-medium">{r.customerName}</span> },
    { key: "location", label: "Location", render: (r) => <span className="text-sm">{r.location}</span> },
    { key: "visitType", label: "Type", render: (r) => <StatusBadge status={r.visitType} /> },
    { key: "outcome", label: "Outcome", render: (r) => <StatusBadge status={r.outcome} /> },
    { key: "orderAmount", label: "Amount", render: (r) => <span className="font-medium">{formatCurrency(r.orderAmount)}</span> },
    { key: "createdAt", label: "Date", render: (r) => <span className="text-sm text-muted-foreground">{formatDate(r.createdAt)}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("viewVisit", r)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("editVisit", r)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteVisit(r.id)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const productColumns: Column<Product>[] = [
    { key: "name", label: "Name", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-sm">{r.sku}</span> },
    { key: "price", label: "Price", render: (r) => <span className="font-medium">{formatCurrency(r.price)}</span> },
    { key: "stock", label: "Stock", render: (r) => <span className={r.stock < 100 ? "text-orange-600 font-medium" : ""}>{r.stock}</span> },
    { key: "category", label: "Category", render: (r) => <StatusBadge status={r.category} /> },
    { key: "owner", label: "Owner", render: (r) => <span>{r.owner}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("viewProduct", r)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => addToCart(r)}>
            <ShoppingCart className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const commissionColumns: Column<CommissionRecord>[] = [
    { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono font-medium">{r.orderNumber}</span> },
    { key: "customerName", label: "Customer", render: (r) => <span>{r.customerName}</span> },
    { key: "amount", label: "Amount", render: (r) => <span className="font-medium">{formatCurrency(r.amount)}</span> },
    { key: "commissionAmount", label: "Commission", render: (r) => <span className="font-medium text-green-600">{formatCurrency(r.commissionAmount)}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "date", label: "Date", render: (r) => <span className="text-sm text-muted-foreground">{r.date}</span> },
  ];

  const leadColumns: Column<Lead>[] = [
    { key: "name", label: "Name", render: (r) => <span className="font-medium">{r.name}</span> },
    { key: "phone", label: "Phone", render: (r) => <span className="text-sm">{r.phone}</span> },
    { key: "company", label: "Company", render: (r) => <span>{r.company}</span> },
    { key: "source", label: "Source", render: (r) => <StatusBadge status={r.source} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "score",
      label: "Score",
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-primary" style={{ width: Math.min(r.score, 100) + "%" }} />
          </div>
          <span className="text-sm font-medium">{r.score}</span>
        </div>
      ),
    },
    { key: "estimatedValue", label: "Value", render: (r) => <span className="font-medium">{formatCurrency(r.estimatedValue)}</span> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("viewLead", r)}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("updateLeadStatus", r)}>
            <Pencil className="h-4 w-4" />
          </Button>
          {r.status !== "converted" && (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("convertLead", r)}>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openModal("addLeadNote", r)}>
            <MessageSquare className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Orders" value={overviewStats.totalOrders.toString()} change="+12%" changeType="positive" icon={ShoppingCart} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Total Customers" value={overviewStats.totalCustomers.toString()} change="+8%" changeType="positive" icon={Users} iconBg="bg-green-100 text-green-600" />
        <StatCard title="Total Visits" value={overviewStats.totalVisits.toString()} change="+15%" changeType="positive" icon={MapPin} iconBg="bg-purple-100 text-purple-600" />
        <StatCard title="Total Commission" value={formatCurrency(overviewStats.totalCommission)} change="+22%" changeType="positive" icon={CreditCard} iconBg="bg-amber-100 text-amber-600" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Pending Orders" value={overviewStats.pendingOrders.toString()} change="Needs attention" changeType="neutral" icon={Clock} iconBg="bg-orange-100 text-orange-600" />
        <StatCard title="Completed Visits" value={overviewStats.completedVisits.toString()} change="+5 today" changeType="positive" icon={CheckCircle} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Leads Converted" value={overviewStats.leadsConverted.toString()} change="+3 this week" changeType="positive" icon={Target} iconBg="bg-rose-100 text-rose-600" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Today's Visits</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("visits")}>
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {visits.length === 0 ? (
              renderEmpty("No visits today")
            ) : (
              <div className="space-y-3">
                {visits.slice(0, 5).map((v) => (
                  <div key={v.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                        <MapPin className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{v.customerName}</p>
                        <p className="text-xs text-muted-foreground">{v.location}</p>
                      </div>
                    </div>
                    <StatusBadge status={v.outcome} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Orders</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setActiveTab("orders")}>
              View All <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              renderEmpty("No recent orders")
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                        <ShoppingCart className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{o.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">{o.customerName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatCurrency(o.total)}</p>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderOrders = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">My Orders</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search orders..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadOrders({ search: orderSearch })}
              className="pl-9 w-64"
            />
          </div>
          <Button onClick={() => openModal("createOrder")}>
            <Plus className="mr-1 h-4 w-4" /> New Order
          </Button>
        </div>
      </div>
      {loading ? renderLoading() : orders.length === 0 ? renderEmpty("No orders found") : (
        <DataTable columns={orderColumns} data={orders} />
      )}
    </div>
  );

  const renderCustomers = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">My Customers</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search customers..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadCustomers({ search: customerSearch })}
              className="pl-9 w-64"
            />
          </div>
          <Button onClick={() => openModal("createCustomer")}>
            <Plus className="mr-1 h-4 w-4" /> New Customer
          </Button>
        </div>
      </div>
      {loading ? renderLoading() : customers.length === 0 ? renderEmpty("No customers found") : (
        <DataTable columns={customerColumns} data={customers} />
      )}
    </div>
  );

  const renderVisits = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Today's Visits" value={visitStats.todayVisits.toString()} change="today" changeType="neutral" icon={MapPin} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Total Visits" value={visitStats.totalVisits.toString()} change="+12%" changeType="positive" icon={Clock} iconBg="bg-purple-100 text-purple-600" />
        <StatCard title="Successful Today" value={visitStats.successfulToday.toString()} change="great work!" changeType="positive" icon={CheckCircle} iconBg="bg-green-100 text-green-600" />
        <StatCard title="Total Revenue" value={formatCurrency(visitStats.totalRevenue)} change="+18%" changeType="positive" icon={TrendingUp} iconBg="bg-amber-100 text-amber-600" />
      </div>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Visit Log</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search visits..."
              value={visitSearch}
              onChange={(e) => setVisitSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadVisits({ search: visitSearch })}
              className="pl-9 w-64"
            />
          </div>
          <Button onClick={() => openModal("createVisit")}>
            <Plus className="mr-1 h-4 w-4" /> Log Visit
          </Button>
        </div>
      </div>
      {loading ? renderLoading() : visits.length === 0 ? renderEmpty("No visits found") : (
        <DataTable columns={visitColumns} data={visits} />
      )}
    </div>
  );

  const renderProducts = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Product Catalog</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadProducts({ search: productSearch })}
            className="pl-9 w-64"
          />
        </div>
      </div>
      {loading ? renderLoading() : products.length === 0 ? renderEmpty("No products found") : (
        <DataTable columns={productColumns} data={products} />
      )}
    </div>
  );

  const renderCommissions = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Earned" value={formatCurrency(commissionSummary.totalEarned)} change="all time" changeType="positive" icon={CreditCard} iconBg="bg-green-100 text-green-600" />
        <StatCard title="Pending Payout" value={formatCurrency(commissionSummary.pendingPayout)} change="awaiting" changeType="neutral" icon={Clock} iconBg="bg-orange-100 text-orange-600" />
        <StatCard title="Paid Out" value={formatCurrency(commissionSummary.paidOut)} change="completed" changeType="positive" icon={CheckCircle} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="This Month" value={formatCurrency(commissionSummary.thisMonth)} change="+15%" changeType="positive" icon={TrendingUp} iconBg="bg-purple-100 text-purple-600" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Commission History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? renderLoading() : commissions.length === 0 ? renderEmpty("No commission records") : (
              <DataTable columns={commissionColumns} data={commissions} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Performance Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Sales</span>
              <span className="font-medium">{formatCurrency(performance.totalSales)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Avg Order Value</span>
              <span className="font-medium">{formatCurrency(performance.avgOrderValue)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Conversion Rate</span>
              <span className="font-medium">{performance.conversionRate}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Customer Retention</span>
              <span className="font-medium">{performance.customerRetention}%</span>
            </div>
            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-2">Top Products</p>
              {performance.topProducts.map((p, i) => (
                <div key={i} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-2">
                    <Star className="h-3 w-3 text-amber-500" />
                    <span className="text-sm">{p.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{p.count} sold</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderLeads = () => {
    const totalLeads = leads.length;
    const convertedLeads = leads.filter((l) => l.status === "converted").length;
    const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : "0";
    const avgScore = totalLeads > 0 ? Math.round(leads.reduce((sum, l) => sum + l.score, 0) / totalLeads) : 0;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Leads" value={totalLeads.toString()} change="active pipeline" changeType="neutral" icon={Target} iconBg="bg-blue-100 text-blue-600" />
          <StatCard title="Conversion Rate" value={conversionRate + "%"} change="+2.3%" changeType="positive" icon={TrendingUp} iconBg="bg-green-100 text-green-600" />
          <StatCard title="Avg Score" value={avgScore.toString()} change="/100" changeType="neutral" icon={Star} iconBg="bg-amber-100 text-amber-600" />
        </div>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">My Leads</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search leads..."
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadLeads({ search: leadSearch })}
                className="pl-9 w-64"
              />
            </div>
            <Button onClick={() => openModal("createLead")}>
              <Plus className="mr-1 h-4 w-4" /> New Lead
            </Button>
          </div>
        </div>
        {loading ? renderLoading() : leads.length === 0 ? renderEmpty("No leads found") : (
          <DataTable columns={leadColumns} data={leads} />
        )}
      </div>
    );
  };

  const renderProfile = () => (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-2xl font-bold">My Profile</h2>
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6 mb-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
              {profile.name.split(" ").map((n) => n[0]).join("")}
            </div>
            <div>
              <h3 className="text-xl font-semibold">{profile.name}</h3>
              <p className="text-muted-foreground">{profile.role}</p>
              <p className="text-sm text-muted-foreground">Joined {formatDate(profile.joinDate)}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Full Name</label>
              <Input
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Phone</label>
              <Input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <Button onClick={handleSaveProfile} className="mt-4">
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderTabContent = () => {
    if (loading && activeTab !== "overview") return renderLoading();
    switch (activeTab) {
      case "overview": return renderOverview();
      case "orders": return renderOrders();
      case "customers": return renderCustomers();
      case "visits": return renderVisits();
      case "products": return renderProducts();
      case "commissions": return renderCommissions();
      case "leads": return renderLeads();
      case "profile": return renderProfile();
      default: return null;
    }
  };

  const renderModalContent = () => {
    switch (modalType) {
      case "viewOrder":
        return selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-muted-foreground">Order #</p><p className="font-medium font-mono">{selectedItem.orderNumber}</p></div>
              <div><p className="text-sm text-muted-foreground">Status</p><StatusBadge status={selectedItem.status} /></div>
              <div><p className="text-sm text-muted-foreground">Customer</p><p className="font-medium">{selectedItem.customerName}</p></div>
              <div><p className="text-sm text-muted-foreground">Total</p><p className="font-medium">{formatCurrency(selectedItem.total)}</p></div>
              <div><p className="text-sm text-muted-foreground">Payment</p><p className="font-medium capitalize">{selectedItem.paymentMethod?.replace("_", " ")}</p></div>
              <div><p className="text-sm text-muted-foreground">Date</p><p className="font-medium">{formatDateTime(selectedItem.createdAt)}</p></div>
            </div>
            <div><p className="text-sm text-muted-foreground mb-1">Shipping Address</p><p className="text-sm">{selectedItem.shippingAddress}</p></div>
            <div>
              <p className="text-sm text-muted-foreground mb-2">Items</p>
              <div className="space-y-2">
                {selectedItem.items?.map((item: OrderItem, i: number) => (
                  <div key={i} className="flex items-center justify-between rounded border p-2">
                    <span className="text-sm">{item.productName}</span>
                    <span className="text-sm text-muted-foreground">{item.quantity} x {formatCurrency(item.price)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case "updateOrderStatus":
        return selectedItem && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Update status for {selectedItem.orderNumber}</p>
            <div className="space-y-2">
              {ORDER_STATUSES.map((s) => (
                <Button
                  key={s.value}
                  variant={selectedItem.status === s.value ? "default" : "outline"}
                  className="w-full justify-start"
                  onClick={() => handleUpdateOrderStatus(selectedItem.id, s.value)}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </div>
        );

      case "createOrder":
        return (
          <div className="space-y-4">
            {renderSelectField("Customer", newOrder.customerId, customers.map((c) => ({ value: c.id, label: c.name })), (v) => setNewOrder({ ...newOrder, customerId: v }))}
            <div className="space-y-2">
              <label className="text-sm font-medium">Items</label>
              {newOrder.items.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="Product name"
                    value={item.productName}
                    onChange={(e) => {
                      const items = [...newOrder.items];
                      items[i] = { ...items[i], productName: e.target.value };
                      setNewOrder({ ...newOrder, items });
                    }}
                    className="flex-1"
                  />
                  <Input
                    type="number"
                    placeholder="Qty"
                    value={item.quantity}
                    min={1}
                    onChange={(e) => {
                      const items = [...newOrder.items];
                      items[i] = { ...items[i], quantity: parseInt(e.target.value) || 1 };
                      setNewOrder({ ...newOrder, items });
                    }}
                    className="w-20"
                  />
                  <Input
                    type="number"
                    placeholder="Price"
                    value={item.price}
                    min={0}
                    onChange={(e) => {
                      const items = [...newOrder.items];
                      items[i] = { ...items[i], price: parseFloat(e.target.value) || 0 };
                      setNewOrder({ ...newOrder, items });
                    }}
                    className="w-24"
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setNewOrder({ ...newOrder, items: [...newOrder.items, { productId: "", productName: "", quantity: 1, price: 0 }] })}
              >
                <Plus className="mr-1 h-3 w-3" /> Add Item
              </Button>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Shipping Address</label>
              <Input
                value={newOrder.shippingAddress}
                onChange={(e) => setNewOrder({ ...newOrder, shippingAddress: e.target.value })}
                placeholder="Full shipping address"
              />
            </div>
            {renderSelectField("Payment Method", newOrder.paymentMethod, PAYMENT_METHODS, (v) => setNewOrder({ ...newOrder, paymentMethod: v }))}
            <Button onClick={handleCreateOrder} className="w-full">Create Order</Button>
          </div>
        );

      case "viewCustomer":
        return selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-muted-foreground">Name</p><p className="font-medium">{selectedItem.name}</p></div>
              <div><p className="text-sm text-muted-foreground">Phone</p><p className="font-medium">{selectedItem.phone}</p></div>
              <div><p className="text-sm text-muted-foreground">Email</p><p className="font-medium">{selectedItem.email}</p></div>
              <div><p className="text-sm text-muted-foreground">Company</p><p className="font-medium">{selectedItem.company}</p></div>
              <div><p className="text-sm text-muted-foreground">Total Spent</p><p className="font-medium">{formatCurrency(selectedItem.totalSpent)}</p></div>
              <div><p className="text-sm text-muted-foreground">Total Orders</p><p className="font-medium">{selectedItem.orderCount}</p></div>
            </div>
            {selectedItem.addresses?.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Addresses</p>
                {selectedItem.addresses.map((a: Address) => (
                  <div key={a.id} className="rounded border p-3 mb-2">
                    <p className="text-sm font-medium">{a.label}</p>
                    <p className="text-xs text-muted-foreground">{a.street}, {a.city}, {a.state} {a.zipCode}</p>
                  </div>
                ))}
              </div>
            )}
            {selectedItem.notes?.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Notes</p>
                {selectedItem.notes.map((n: CustomerNote) => (
                  <div key={n.id} className="rounded border p-3 mb-2">
                    <p className="text-sm">{n.content}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(n.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "createCustomer":
      case "editCustomer":
        return (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Name</label>
              <Input value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Phone</label>
              <Input value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input value={newCustomer.email} onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Company</label>
              <Input value={newCustomer.company} onChange={(e) => setNewCustomer({ ...newCustomer, company: e.target.value })} />
            </div>
            <Button
              onClick={() => modalType === "createCustomer" ? handleCreateCustomer() : handleUpdateCustomer(selectedItem.id)}
              className="w-full"
            >
              {modalType === "createCustomer" ? "Create Customer" : "Save Changes"}
            </Button>
          </div>
        );

      case "addAddress":
        return selectedItem && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Add address for {selectedItem.name}</p>
            <div className="space-y-1">
              <label className="text-sm font-medium">Label</label>
              <Input value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} placeholder="e.g. HQ, Office, Warehouse" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Street</label>
              <Input value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-sm font-medium">City</label>
                <Input value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">State</label>
                <Input value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Zip</label>
                <Input value={addressForm.zipCode} onChange={(e) => setAddressForm({ ...addressForm, zipCode: e.target.value })} />
              </div>
            </div>
            <Button onClick={() => handleAddAddress(selectedItem.id)} className="w-full">Save Address</Button>
          </div>
        );

      case "addNote":
        return selectedItem && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Add note for {selectedItem.name}</p>
            <div className="space-y-1">
              <label className="text-sm font-medium">Note</label>
              <textarea
                value={noteForm}
                onChange={(e) => setNoteForm(e.target.value)}
                rows={4}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter your note..."
              />
            </div>
            <Button onClick={() => handleAddCustomerNote(selectedItem.id)} className="w-full">Save Note</Button>
          </div>
        );

      case "viewVisit":
        return selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-muted-foreground">Customer</p><p className="font-medium">{selectedItem.customerName}</p></div>
              <div><p className="text-sm text-muted-foreground">Phone</p><p className="font-medium">{selectedItem.customerPhone}</p></div>
              <div><p className="text-sm text-muted-foreground">Location</p><p className="font-medium">{selectedItem.location}</p></div>
              <div><p className="text-sm text-muted-foreground">Type</p><StatusBadge status={selectedItem.visitType} /></div>
              <div><p className="text-sm text-muted-foreground">Outcome</p><StatusBadge status={selectedItem.outcome} /></div>
              <div><p className="text-sm text-muted-foreground">Amount</p><p className="font-medium">{formatCurrency(selectedItem.orderAmount)}</p></div>
              <div><p className="text-sm text-muted-foreground">Date</p><p className="font-medium">{formatDateTime(selectedItem.createdAt)}</p></div>
            </div>
            <div><p className="text-sm text-muted-foreground mb-1">Notes</p><p className="text-sm">{selectedItem.notes || "No notes"}</p></div>
          </div>
        );

      case "createVisit":
      case "editVisit":
        return (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Customer Name</label>
              <Input value={newVisit.customerName} onChange={(e) => setNewVisit({ ...newVisit, customerName: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Customer Phone</label>
              <Input value={newVisit.customerPhone} onChange={(e) => setNewVisit({ ...newVisit, customerPhone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Location</label>
              <Input value={newVisit.location} onChange={(e) => setNewVisit({ ...newVisit, location: e.target.value })} />
            </div>
            {renderSelectField("Visit Type", newVisit.visitType, VISIT_TYPES, (v) => setNewVisit({ ...newVisit, visitType: v }))}
            {renderSelectField("Outcome", newVisit.outcome, VISIT_OUTCOMES, (v) => setNewVisit({ ...newVisit, outcome: v }))}
            <div className="space-y-1">
              <label className="text-sm font-medium">Order Amount</label>
              <Input type="number" value={newVisit.orderAmount} min={0} onChange={(e) => setNewVisit({ ...newVisit, orderAmount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Notes</label>
              <textarea
                value={newVisit.notes}
                onChange={(e) => setNewVisit({ ...newVisit, notes: e.target.value })}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Button
              onClick={() => modalType === "createVisit" ? handleCreateVisit() : handleUpdateVisit(selectedItem.id)}
              className="w-full"
            >
              {modalType === "createVisit" ? "Log Visit" : "Save Changes"}
            </Button>
          </div>
        );

      case "viewProduct":
        return selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-muted-foreground">Name</p><p className="font-medium">{selectedItem.name}</p></div>
              <div><p className="text-sm text-muted-foreground">SKU</p><p className="font-medium font-mono">{selectedItem.sku}</p></div>
              <div><p className="text-sm text-muted-foreground">Price</p><p className="font-medium">{formatCurrency(selectedItem.price)}</p></div>
              <div><p className="text-sm text-muted-foreground">Stock</p><p className="font-medium">{selectedItem.stock} units</p></div>
              <div><p className="text-sm text-muted-foreground">Category</p><StatusBadge status={selectedItem.category} /></div>
              <div><p className="text-sm text-muted-foreground">Owner</p><p className="font-medium">{selectedItem.owner}</p></div>
            </div>
            <div><p className="text-sm text-muted-foreground mb-1">Description</p><p className="text-sm">{selectedItem.description}</p></div>
            <Button onClick={() => { addToCart(selectedItem); closeModal(); }} className="w-full">
              <ShoppingCart className="mr-2 h-4 w-4" /> Add to Cart
            </Button>
          </div>
        );

      case "viewLead":
        return selectedItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-sm text-muted-foreground">Name</p><p className="font-medium">{selectedItem.name}</p></div>
              <div><p className="text-sm text-muted-foreground">Phone</p><p className="font-medium">{selectedItem.phone}</p></div>
              <div><p className="text-sm text-muted-foreground">Email</p><p className="font-medium">{selectedItem.email}</p></div>
              <div><p className="text-sm text-muted-foreground">Company</p><p className="font-medium">{selectedItem.company}</p></div>
              <div><p className="text-sm text-muted-foreground">Source</p><StatusBadge status={selectedItem.source} /></div>
              <div><p className="text-sm text-muted-foreground">Status</p><StatusBadge status={selectedItem.status} /></div>
              <div><p className="text-sm text-muted-foreground">Score</p><p className="font-medium">{selectedItem.score}/100</p></div>
              <div><p className="text-sm text-muted-foreground">Est. Value</p><p className="font-medium">{formatCurrency(selectedItem.estimatedValue)}</p></div>
              <div><p className="text-sm text-muted-foreground">Follow-up</p><p className="font-medium">{selectedItem.followUpDate || "Not set"}</p></div>
            </div>
            <div><p className="text-sm text-muted-foreground mb-1">Notes</p><p className="text-sm">{selectedItem.notes || "No notes"}</p></div>
          </div>
        );

      case "updateLeadStatus":
        return selectedItem && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Update lead: {selectedItem.name}</p>
            {renderSelectField("Status", leadUpdate.status, LEAD_STATUSES, (v) => setLeadUpdate({ ...leadUpdate, status: v }))}
            <div className="space-y-1">
              <label className="text-sm font-medium">Follow-up Date</label>
              <Input type="date" value={leadUpdate.followUpDate} onChange={(e) => setLeadUpdate({ ...leadUpdate, followUpDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Estimated Value</label>
              <Input type="number" value={leadUpdate.estimatedValue} min={0} onChange={(e) => setLeadUpdate({ ...leadUpdate, estimatedValue: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Notes</label>
              <textarea
                value={leadUpdate.notes}
                onChange={(e) => setLeadUpdate({ ...leadUpdate, notes: e.target.value })}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Button onClick={() => handleUpdateLead(selectedItem.id)} className="w-full">Save Changes</Button>
          </div>
        );

      case "convertLead":
        return selectedItem && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <ArrowRight className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="font-medium">Convert "{selectedItem.name}" to Customer?</p>
              <p className="text-sm text-muted-foreground mt-1">This will create a new customer record from this lead.</p>
            </div>
            <Button onClick={() => handleConvertLead(selectedItem.id)} className="w-full bg-green-600 hover:bg-green-700">
              Convert to Customer
            </Button>
          </div>
        );

      case "createLead":
        return (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium">Name</label>
              <Input value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Phone</label>
              <Input value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Company</label>
              <Input value={newLead.company} onChange={(e) => setNewLead({ ...newLead, company: e.target.value })} />
            </div>
            {renderSelectField("Source", newLead.source, LEAD_SOURCES, (v) => setNewLead({ ...newLead, source: v }))}
            <div className="space-y-1">
              <label className="text-sm font-medium">Estimated Value</label>
              <Input type="number" value={newLead.estimatedValue} min={0} onChange={(e) => setNewLead({ ...newLead, estimatedValue: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Follow-up Date</label>
              <Input type="date" value={newLead.followUpDate} onChange={(e) => setNewLead({ ...newLead, followUpDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Notes</label>
              <textarea
                value={newLead.notes}
                onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <Button onClick={handleCreateLead} className="w-full">Create Lead</Button>
          </div>
        );

      case "addLeadNote":
        return selectedItem && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Add note for {selectedItem.name}</p>
            <div className="space-y-1">
              <label className="text-sm font-medium">Note</label>
              <textarea
                value={noteForm}
                onChange={(e) => setNoteForm(e.target.value)}
                rows={4}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Enter your note..."
              />
            </div>
            <Button onClick={() => handleAddLeadNote(selectedItem.id)} className="w-full">Save Note</Button>
          </div>
        );

      default:
        return null;
    }
  };

  const getModalTitle = () => {
    const titles: Record<string, string> = {
      viewOrder: "Order Details",
      updateOrderStatus: "Update Order Status",
      createOrder: "Create New Order",
      viewCustomer: "Customer Details",
      createCustomer: "New Customer",
      editCustomer: "Edit Customer",
      addAddress: "Add Address",
      addNote: "Add Note",
      viewVisit: "Visit Details",
      createVisit: "Log New Visit",
      editVisit: "Edit Visit",
      viewProduct: "Product Details",
      viewLead: "Lead Details",
      updateLeadStatus: "Update Lead Status",
      convertLead: "Convert Lead",
      createLead: "New Lead",
      addLeadNote: "Add Lead Note",
    };
    return titles[modalType] || "Details";
  };

  return (
      <>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Field Sales Dashboard</h1>
          <p className="text-muted-foreground">Manage your orders, customers, visits, and more.</p>
        </div>

        <div className="flex space-x-1 rounded-lg bg-muted p-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {renderTabContent()}
      </div>

      <Modal open={modalOpen} onClose={closeModal} title={getModalTitle()}>
        {renderModalContent()}
      </Modal>
      </>
  );
}
