import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  TrendingUp, 
  Package, 
  AlertTriangle, 
  Calendar,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { useStore } from '@/hooks/useStore';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Badge } from '@/components/ui/badge';

export function Dashboard() {
  const { 
    getMetrics, 
    getLowStockProducts, 
    getExpiringProducts, 
    getTodaySales,
    formatVES, 
    formatUSD,
    exchangeRate,
    sales,
    products
  } = useStore();

  const [metrics, setMetrics] = useState(getMetrics());
  const [weeklyData, setWeeklyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);

  useEffect(() => {
    setMetrics(getMetrics());
    
    // Generate weekly sales data
    const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const today = new Date();
    const weekData = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const daySales = sales.filter(s => 
        s.date.startsWith(dateStr) && s.status === 'completed'
      );
      const total = daySales.reduce((sum, s) => sum + s.total, 0);
      weekData.push({
        day: days[date.getDay()],
        ventas: total,
        ventasUSD: total / exchangeRate.rate
      });
    }
    setWeeklyData(weekData);

    // Category distribution
    const categories: Record<string, number> = {};
    products.forEach(p => {
      categories[p.category] = (categories[p.category] || 0) + p.stock;
    });
    setCategoryData(Object.entries(categories).map(([name, value]) => ({ name, value })));
  }, [sales, products, exchangeRate]);

  const lowStock = getLowStockProducts();
  const expiring = getExpiringProducts();
  const todaySales = getTodaySales();

  const COLORS = ['#f97316', '#fbbf24', '#f59e0b', '#d97706', '#b45309'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Dashboard</h2>
          <p className="text-gray-600">Resumen de tu negocio hoy</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="w-4 h-4 text-orange-500" />
          <span className="text-gray-600">
            {new Date().toLocaleDateString('es-VE', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </span>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Ventas Hoy
            </CardTitle>
            <ShoppingCart className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatVES(metrics.todaySales)}</div>
            <div className="text-sm text-gray-500">{formatUSD(metrics.todaySalesUSD)}</div>
            <div className="flex items-center mt-2 text-xs text-green-600">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              <span>{todaySales.length} transacciones</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Ganancia Neta
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatVES(metrics.profit)}
            </div>
            <div className="text-sm text-gray-500">{formatUSD(metrics.profitUSD)}</div>
            <div className="flex items-center mt-2 text-xs text-gray-500">
              <span>Margen estimado</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Stock Bajo
            </CardTitle>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {metrics.lowStockProducts}
            </div>
            <div className="text-sm text-gray-500">productos</div>
            <div className="flex items-center mt-2 text-xs text-amber-600">
              <ArrowDownRight className="w-3 h-3 mr-1" />
              <span>Requieren atención</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Por Vencer
            </CardTitle>
            <Package className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {metrics.expiringProducts}
            </div>
            <div className="text-sm text-gray-500">productos</div>
            <div className="flex items-center mt-2 text-xs text-red-600">
              <ArrowDownRight className="w-3 h-3 mr-1" />
              <span>Próximos 30 días</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Sales Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-orange-500" />
              Ventas de la Semana
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip 
                  formatter={(value: number) => formatVES(value)}
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="ventas" fill="#f97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-500" />
              Distribución por Categoría
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {categoryData.map((cat, index) => (
                <div key={cat.name} className="flex items-center gap-1 text-xs">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span>{cat.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock Alert */}
        <Card className={lowStock.length > 0 ? 'border-amber-200 bg-amber-50' : ''}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Alertas de Stock Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No hay productos con stock bajo
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {lowStock.slice(0, 5).map(product => (
                  <div 
                    key={product.id} 
                    className="flex items-center justify-between p-2 bg-white rounded-lg shadow-sm"
                  >
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-gray-500">
                        Stock: {product.stock} / Mín: {product.minStock}
                      </p>
                    </div>
                    <Badge variant="destructive" className="text-xs">
                      Reordenar
                    </Badge>
                  </div>
                ))}
                {lowStock.length > 5 && (
                  <p className="text-center text-sm text-amber-600">
                    +{lowStock.length - 5} productos más
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Expiring Products */}
        <Card className={expiring.length > 0 ? 'border-red-200 bg-red-50' : ''}>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-red-500" />
              Productos por Vencer
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expiring.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No hay productos próximos a vencer
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {expiring.slice(0, 5).map(product => (
                  <div 
                    key={product.id} 
                    className="flex items-center justify-between p-2 bg-white rounded-lg shadow-sm"
                  >
                    <div>
                      <p className="font-medium text-sm">{product.name}</p>
                      <p className="text-xs text-gray-500">
                        Vence: {new Date(product.expiryDate!).toLocaleDateString('es-VE')}
                      </p>
                    </div>
                    <Badge variant="destructive" className="text-xs">
                      Urgente
                    </Badge>
                  </div>
                ))}
                {expiring.length > 5 && (
                  <p className="text-center text-sm text-red-600">
                    +{expiring.length - 5} productos más
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
