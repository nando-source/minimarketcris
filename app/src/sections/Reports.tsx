import { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  TrendingUp, 
  TrendingDown,
  PieChart,
  BarChart3,
  Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useStore } from '@/hooks/useStore';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';

export function Reports() {
  const { sales, purchases, formatVES, formatUSD, exchangeRate } = useStore();
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const saleDate = s.date.split('T')[0];
      return saleDate >= startDate && saleDate <= endDate && s.status === 'completed';
    });
  }, [sales, startDate, endDate]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter(p => {
      const purchaseDate = p.date.split('T')[0];
      return purchaseDate >= startDate && purchaseDate <= endDate;
    });
  }, [purchases, startDate, endDate]);

  const salesTotal = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const salesTotalUSD = filteredSales.reduce((sum, s) => sum + s.totalUSD, 0);
  const purchasesTotal = filteredPurchases.reduce((sum, p) => sum + p.total, 0);
  const purchasesTotalUSD = filteredPurchases.reduce((sum, p) => sum + p.totalUSD, 0);
  const profit = salesTotal - purchasesTotal;
  const profitUSD = salesTotalUSD - purchasesTotalUSD;

  // Top products
  const productSales: Record<string, { name: string; quantity: number; total: number }> = {};
  filteredSales.forEach(sale => {
    sale.items.forEach(item => {
      if (!productSales[item.productId]) {
        productSales[item.productId] = {
          name: item.productName,
          quantity: 0,
          total: 0
        };
      }
      productSales[item.productId].quantity += item.quantity;
      productSales[item.productId].total += item.subtotal;
    });
  });

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  // Daily sales chart
  const dailySales = useMemo(() => {
    const days: Record<string, number> = {};
    filteredSales.forEach(sale => {
      const date = sale.date.split('T')[0];
      days[date] = (days[date] || 0) + sale.total;
    });
    return Object.entries(days)
      .map(([date, total]) => ({ date, total }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredSales]);

  const COLORS = ['#f97316', '#fbbf24', '#f59e0b', '#d97706', '#b45309', '#92400e'];

  const exportToCSV = (data: any[], filename: string) => {
    const headers = Object.keys(data[0] || {}).join(',');
    const rows = data.map(row => Object.values(row).join(','));
    const csv = [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Libros Fiscales y Reportes</h2>
          <p className="text-gray-600">Reportes para declaración ante SENIAT</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={printReport}>
            <Printer className="w-4 h-4 mr-2" />
            Imprimir
          </Button>
        </div>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="space-y-2 flex-1">
              <Label htmlFor="startDate">Desde</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2 flex-1">
              <Label htmlFor="endDate">Hasta</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <Badge variant="outline" className="mb-2 py-2 px-4">
              Tasa BCV: Bs. {exchangeRate.rate.toFixed(2)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Ventas
            </CardTitle>
            <TrendingUp className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatVES(salesTotal)}</div>
            <div className="text-sm text-gray-500">{formatUSD(salesTotalUSD)}</div>
            <div className="text-xs text-gray-400 mt-1">
              {filteredSales.length} facturas
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Compras
            </CardTitle>
            <TrendingDown className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatVES(purchasesTotal)}</div>
            <div className="text-sm text-gray-500">{formatUSD(purchasesTotalUSD)}</div>
            <div className="text-xs text-gray-400 mt-1">
              {filteredPurchases.length} compras
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              Ganancia Neta
            </CardTitle>
            <PieChart className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatVES(profit)}
            </div>
            <div className="text-sm text-gray-500">{formatUSD(profitUSD)}</div>
            <div className="text-xs text-gray-400 mt-1">
              {salesTotal > 0 ? ((profit / salesTotal) * 100).toFixed(1) : 0}% margen
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">
              IVA Generado
            </CardTitle>
            <FileText className="w-4 h-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatVES(filteredSales.reduce((sum, s) => sum + s.taxAmount, 0))}
            </div>
            <div className="text-sm text-gray-500">
              {formatUSD(filteredSales.reduce((sum, s) => sum + s.taxAmountUSD, 0))}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              Tasa 16%
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="sales">Libro de Ventas</TabsTrigger>
          <TabsTrigger value="purchases">Libro de Compras</TabsTrigger>
          <TabsTrigger value="charts">Gráficos</TabsTrigger>
          <TabsTrigger value="top">Top Productos</TabsTrigger>
        </TabsList>

        {/* Sales Book */}
        <TabsContent value="sales">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-500" />
                Libro de Ventas
              </CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(filteredSales.map(s => ({
                  Fecha: s.date,
                  Factura: s.invoiceNumber,
                  Control: s.controlNumber,
                  Cliente: s.customerName,
                  RIF: s.customerRIF,
                  Subtotal: s.subtotal,
                  IVA: s.taxAmount,
                  Total: s.total,
                  Tasa_BCV: s.exchangeRate
                })), 'libro_ventas')}
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Factura</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="text-right">IVA</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSales.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          No hay ventas en el período seleccionado
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSales.map(sale => (
                        <TableRow key={sale.id}>
                          <TableCell>{new Date(sale.date).toLocaleDateString('es-VE')}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{sale.invoiceNumber}</p>
                              <p className="text-xs text-gray-500">Ctrl: {sale.controlNumber}</p>
                            </div>
                          </TableCell>
                          <TableCell>{sale.customerName}</TableCell>
                          <TableCell className="text-right">{formatVES(sale.subtotal)}</TableCell>
                          <TableCell className="text-right">{formatVES(sale.taxAmount)}</TableCell>
                          <TableCell className="text-right font-medium">{formatVES(sale.total)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Purchases Book */}
        <TabsContent value="purchases">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-orange-500" />
                Libro de Compras
              </CardTitle>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportToCSV(filteredPurchases.map(p => ({
                  Fecha: p.date,
                  Factura: p.invoiceNumber,
                  Proveedor: p.supplierName,
                  RIF: p.supplierRIF,
                  Subtotal: p.subtotal,
                  IVA: p.taxAmount,
                  Total: p.total,
                  Tasa_BCV: p.exchangeRate
                })), 'libro_compras')}
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Factura</TableHead>
                      <TableHead>Proveedor</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                      <TableHead className="text-right">IVA</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPurchases.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                          No hay compras en el período seleccionado
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPurchases.map(purchase => (
                        <TableRow key={purchase.id}>
                          <TableCell>{new Date(purchase.date).toLocaleDateString('es-VE')}</TableCell>
                          <TableCell>{purchase.invoiceNumber}</TableCell>
                          <TableCell>{purchase.supplierName}</TableCell>
                          <TableCell className="text-right">{formatVES(purchase.subtotal)}</TableCell>
                          <TableCell className="text-right">{formatVES(purchase.taxAmount)}</TableCell>
                          <TableCell className="text-right font-medium">{formatVES(purchase.total)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Charts */}
        <TabsContent value="charts">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-orange-500" />
                  Ventas Diarias
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={dailySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit' })}
                    />
                    <YAxis />
                    <Tooltip formatter={(value: number) => formatVES(value)} />
                    <Bar dataKey="total" fill="#f97316" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-orange-500" />
                  Tendencia de Ventas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dailySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date"
                      tickFormatter={(date) => new Date(date).toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit' })}
                    />
                    <YAxis />
                    <Tooltip formatter={(value: number) => formatVES(value)} />
                    <Line type="monotone" dataKey="total" stroke="#f97316" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Top Products */}
        <TabsContent value="top">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <PieChart className="w-5 h-5 text-orange-500" />
                Productos Más Vendidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={300}>
                  <RePieChart>
                    <Pie
                      data={topProducts}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="total"
                      nameKey="name"
                      label={({ name, percent }) => `${name.substring(0, 10)}... ${(percent * 100).toFixed(0)}%`}
                    >
                      {topProducts.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatVES(value)} />
                  </RePieChart>
                </ResponsiveContainer>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-center">Cantidad</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topProducts.map((product, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          <TableCell className="text-center">{product.quantity}</TableCell>
                          <TableCell className="text-right">{formatVES(product.total)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
