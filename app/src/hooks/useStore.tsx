import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Product, Sale, Purchase, ExchangeRate, ChatMessage, DashboardMetrics } from '@/types';

interface StoreContextType {
  // Auth
  isAuthenticated: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  
  // Exchange Rate
  exchangeRate: ExchangeRate;
  updateExchangeRate: (rate: number) => void;
  
  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProduct: (id: string, product: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  getLowStockProducts: () => Product[];
  getExpiringProducts: () => Product[];
  
  // Sales
  sales: Sale[];
  addSale: (sale: Omit<Sale, 'id' | 'createdAt'>) => void;
  cancelSale: (id: string) => void;
  getTodaySales: () => Sale[];
  getSalesByDateRange: (start: string, end: string) => Sale[];
  
  // Purchases
  purchases: Purchase[];
  addPurchase: (purchase: Omit<Purchase, 'id' | 'createdAt'>) => void;
  
  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChat: () => void;
  
  // Metrics
  getMetrics: () => DashboardMetrics;
  
  // Utils
  convertToUSD: (amount: number) => number;
  convertToVES: (amountUSD: number) => number;
  formatVES: (amount: number) => string;
  formatUSD: (amount: number) => string;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Tasa BCV actualizada: Bs. 378,46 por USD (5 de febrero 2026)
const DEFAULT_RATE = 378.46;

export function StoreProvider({ children }: { children: ReactNode }) {
  // Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // Exchange Rate
  const [exchangeRate, setExchangeRate] = useState<ExchangeRate>({
    rate: DEFAULT_RATE,
    date: '2026-02-05',
    source: 'BCV'
  });
  
  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Load data from localStorage on mount
  useEffect(() => {
    const savedProducts = localStorage.getItem('cris_products');
    const savedSales = localStorage.getItem('cris_sales');
    const savedPurchases = localStorage.getItem('cris_purchases');
    const savedRate = localStorage.getItem('cris_exchangeRate');
    const savedChat = localStorage.getItem('cris_chat');
    const savedAuth = localStorage.getItem('cris_auth');

    if (savedProducts) setProducts(JSON.parse(savedProducts));
    if (savedSales) setSales(JSON.parse(savedSales));
    if (savedPurchases) setPurchases(JSON.parse(savedPurchases));
    if (savedRate) setExchangeRate(JSON.parse(savedRate));
    if (savedChat) setChatMessages(JSON.parse(savedChat));
    if (savedAuth) setIsAuthenticated(JSON.parse(savedAuth));
  }, []);

  // Save to localStorage on changes
  useEffect(() => {
    localStorage.setItem('cris_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('cris_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('cris_purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('cris_exchangeRate', JSON.stringify(exchangeRate));
  }, [exchangeRate]);

  useEffect(() => {
    localStorage.setItem('cris_chat', JSON.stringify(chatMessages));
  }, [chatMessages]);

  useEffect(() => {
    localStorage.setItem('cris_auth', JSON.stringify(isAuthenticated));
  }, [isAuthenticated]);

  // Auth functions
  const login = (username: string, password: string) => {
    if (username === 'crisbel' && password === 'crisbel2026') {
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  // Exchange rate functions
  const updateExchangeRate = (rate: number) => {
    setExchangeRate({
      rate,
      date: new Date().toISOString().split('T')[0],
      source: 'BCV'
    });
  };

  // Product functions
  const addProduct = (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setProducts(prev => [...prev, newProduct]);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts(prev => prev.map(p => 
      p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
    ));
  };

  const deleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const getLowStockProducts = () => {
    return products.filter(p => p.stock <= p.minStock);
  };

  const getExpiringProducts = () => {
    const today = new Date();
    const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    return products.filter(p => {
      if (!p.expiryDate) return false;
      const expiry = new Date(p.expiryDate);
      return expiry <= thirtyDaysFromNow && expiry >= today;
    });
  };

  // Sales functions
  const addSale = (sale: Omit<Sale, 'id' | 'createdAt'>) => {
    const newSale: Sale = {
      ...sale,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    setSales(prev => [...prev, newSale]);
    
    // Update stock
    sale.items.forEach(item => {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        updateProduct(product.id, { stock: product.stock - item.quantity });
      }
    });
  };

  const cancelSale = (id: string) => {
    const sale = sales.find(s => s.id === id);
    if (sale && sale.status !== 'cancelled') {
      setSales(prev => prev.map(s => 
        s.id === id ? { ...s, status: 'cancelled' } : s
      ));
      
      // Restore stock
      sale.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          updateProduct(product.id, { stock: product.stock + item.quantity });
        }
      });
    }
  };

  const getTodaySales = () => {
    const today = new Date().toISOString().split('T')[0];
    return sales.filter(s => s.date.startsWith(today) && s.status === 'completed');
  };

  const getSalesByDateRange = (start: string, end: string) => {
    return sales.filter(s => {
      const saleDate = s.date.split('T')[0];
      return saleDate >= start && saleDate <= end && s.status === 'completed';
    });
  };

  // Purchase functions
  const addPurchase = (purchase: Omit<Purchase, 'id' | 'createdAt'>) => {
    const newPurchase: Purchase = {
      ...purchase,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    setPurchases(prev => [...prev, newPurchase]);
    
    // Update stock
    purchase.items.forEach(item => {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        updateProduct(product.id, { stock: product.stock + item.quantity });
      } else {
        // Create new product if doesn't exist
        addProduct({
          name: item.productName,
          description: '',
          price: item.cost * 1.3, // 30% margin
          priceUSD: item.costUSD * 1.3,
          cost: item.cost,
          costUSD: item.costUSD,
          stock: item.quantity,
          minStock: 10,
          category: 'General',
          barcode: '',
          supplier: purchase.supplierName
        });
      }
    });
  };

  // Chat functions
  const addChatMessage = (message: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMessage: ChatMessage = {
      ...message,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString()
    };
    setChatMessages(prev => [...prev, newMessage]);
  };

  const clearChat = () => {
    setChatMessages([]);
  };

  // Metrics
  const getMetrics = (): DashboardMetrics => {
    const todaySales = getTodaySales();
    const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
    const todayTotalUSD = todaySales.reduce((sum, s) => sum + s.totalUSD, 0);
    
    const totalSales = sales.filter(s => s.status === 'completed').reduce((sum, s) => sum + s.total, 0);
    const totalSalesUSD = sales.filter(s => s.status === 'completed').reduce((sum, s) => sum + s.totalUSD, 0);
    
    const totalPurchases = purchases.reduce((sum, p) => sum + p.total, 0);
    const totalPurchasesUSD = purchases.reduce((sum, p) => sum + p.totalUSD, 0);
    
    return {
      totalSales,
      totalSalesUSD,
      totalPurchases,
      totalPurchasesUSD,
      profit: totalSales - totalPurchases,
      profitUSD: totalSalesUSD - totalPurchasesUSD,
      lowStockProducts: getLowStockProducts().length,
      expiringProducts: getExpiringProducts().length,
      todaySales: todayTotal,
      todaySalesUSD: todayTotalUSD
    };
  };

  // Conversion functions
  const convertToUSD = (amount: number) => {
    return amount / exchangeRate.rate;
  };

  const convertToVES = (amountUSD: number) => {
    return amountUSD * exchangeRate.rate;
  };

  const formatVES = (amount: number) => {
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: 'VES',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatUSD = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  return (
    <StoreContext.Provider value={{
      isAuthenticated,
      login,
      logout,
      exchangeRate,
      updateExchangeRate,
      products,
      addProduct,
      updateProduct,
      deleteProduct,
      getLowStockProducts,
      getExpiringProducts,
      sales,
      addSale,
      cancelSale,
      getTodaySales,
      getSalesByDateRange,
      purchases,
      addPurchase,
      chatMessages,
      addChatMessage,
      clearChat,
      getMetrics,
      convertToUSD,
      convertToVES,
      formatVES,
      formatUSD
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
