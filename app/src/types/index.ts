// Tipos para MiniMarket Cris

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  priceUSD: number;
  cost: number;
  costUSD: number;
  stock: number;
  minStock: number;
  category: string;
  barcode: string;
  expiryDate?: string;
  supplier: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  priceUSD: number;
  subtotal: number;
  subtotalUSD: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  controlNumber: string;
  date: string;
  customerName: string;
  customerRIF: string;
  items: SaleItem[];
  subtotal: number;
  subtotalUSD: number;
  taxAmount: number;
  taxAmountUSD: number;
  total: number;
  totalUSD: number;
  currency: 'VES' | 'USD';
  exchangeRate: number;
  paymentMethod: 'cash' | 'transfer' | 'card' | 'mixed';
  status: 'completed' | 'pending' | 'cancelled';
  createdAt: string;
}

export interface Purchase {
  id: string;
  invoiceNumber: string;
  date: string;
  supplierName: string;
  supplierRIF: string;
  items: {
    productId: string;
    productName: string;
    quantity: number;
    cost: number;
    costUSD: number;
    subtotal: number;
    subtotalUSD: number;
  }[];
  subtotal: number;
  subtotalUSD: number;
  taxAmount: number;
  taxAmountUSD: number;
  total: number;
  totalUSD: number;
  exchangeRate: number;
  createdAt: string;
}

export interface ExchangeRate {
  rate: number;
  date: string;
  source: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface DashboardMetrics {
  totalSales: number;
  totalSalesUSD: number;
  totalPurchases: number;
  totalPurchasesUSD: number;
  profit: number;
  profitUSD: number;
  lowStockProducts: number;
  expiringProducts: number;
  todaySales: number;
  todaySalesUSD: number;
}

export type View = 'dashboard' | 'inventory' | 'sales' | 'purchases' | 'reports' | 'settings';
