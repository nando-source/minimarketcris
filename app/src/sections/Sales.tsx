import { useState, useRef } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Search,
  Receipt,
  Printer,
  User,
  CreditCard,
  Banknote,
  ArrowRightLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useStore } from '@/hooks/useStore';
import type { SaleItem } from '@/types';

export function Sales() {
  const { 
    products, 
    sales,
    addSale, 
    formatVES, 
    formatUSD, 
    exchangeRate 
  } = useStore();
  
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerName, setCustomerName] = useState('Consumidor Final');
  const [customerRIF, setCustomerRIF] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'transfer' | 'card' | 'mixed'>('cash');
  const [currency, setCurrency] = useState<'VES' | 'USD'>('VES');
  const [showInvoice, setShowInvoice] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  const TAX_RATE = 0.16; // 16% IVA Venezuela

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.barcode.includes(searchTerm)
  );

  const addToCart = (product: typeof products[0]) => {
    const existingItem = cart.find(item => item.productId === product.id);
    
    if (existingItem) {
      setCart(cart.map(item => 
        item.productId === product.id 
          ? { 
              ...item, 
              quantity: item.quantity + 1,
              subtotal: (item.quantity + 1) * item.price,
              subtotalUSD: (item.quantity + 1) * item.priceUSD
            }
          : item
      ));
    } else {
      setCart([...cart, {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        price: product.price,
        priceUSD: product.priceUSD,
        subtotal: product.price,
        subtotalUSD: product.priceUSD
      }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.productId === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return {
          ...item,
          quantity: newQuantity,
          subtotal: newQuantity * item.price,
          subtotalUSD: newQuantity * item.priceUSD
        };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const subtotalUSD = cart.reduce((sum, item) => sum + item.subtotalUSD, 0);
  const taxAmount = subtotal * TAX_RATE;
  const taxAmountUSD = subtotalUSD * TAX_RATE;
  const total = subtotal + taxAmount;
  const totalUSD = subtotalUSD + taxAmountUSD;

  const generateInvoiceNumber = () => {
    const date = new Date();
    return `F${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${String(sales.length + 1).padStart(4, '0')}`;
  };

  const generateControlNumber = () => {
    return `00-${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}`;
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    const sale = {
      invoiceNumber: generateInvoiceNumber(),
      controlNumber: generateControlNumber(),
      date: new Date().toISOString(),
      customerName,
      customerRIF,
      items: [...cart],
      subtotal,
      subtotalUSD,
      taxAmount,
      taxAmountUSD,
      total,
      totalUSD,
      currency,
      exchangeRate: exchangeRate.rate,
      paymentMethod,
      status: 'completed' as const
    };

    addSale(sale);
    setLastSale(sale);
    setCart([]);
    setShowInvoice(true);
  };

  const handlePrint = () => {
    if (invoiceRef.current) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Factura ${lastSale?.invoiceNumber}</title>
              <style>
                body { font-family: monospace; font-size: 12px; max-width: 300px; margin: 0 auto; }
                .center { text-align: center; }
                .bold { font-weight: bold; }
                .line { border-top: 1px dashed #000; margin: 5px 0; }
                .right { text-align: right; }
                table { width: 100%; }
              </style>
            </head>
            <body>
              ${invoiceRef.current.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Ventas</h2>
          <p className="text-gray-600">Facturación y punto de venta</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-orange-600">
            Tasa BCV: Bs. {exchangeRate.rate.toFixed(2)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Selection */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Search className="w-5 h-5 text-orange-500" />
                Buscar Productos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="Escribe nombre o escanea código de barras..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mb-4"
                autoFocus
              />
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
                {filteredProducts.slice(0, 12).map(product => (
                  <Button
                    key={product.id}
                    variant="outline"
                    className="h-auto py-3 px-2 flex flex-col items-start text-left hover:bg-orange-50"
                    onClick={() => addToCart(product)}
                    disabled={product.stock === 0}
                  >
                    <span className="font-medium text-sm truncate w-full">{product.name}</span>
                    <span className="text-xs text-gray-500">{formatVES(product.price)}</span>
                    <Badge variant={product.stock > 0 ? "secondary" : "destructive"} className="text-xs mt-1">
                      Stock: {product.stock}
                    </Badge>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Cart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-orange-500" />
                Carrito
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p>El carrito está vacío</p>
                  <p className="text-sm">Agrega productos para comenzar</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Producto</TableHead>
                          <TableHead className="text-center">Cant.</TableHead>
                          <TableHead className="text-right">Precio</TableHead>
                          <TableHead className="text-right">Subtotal</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {cart.map(item => (
                          <TableRow key={item.productId}>
                            <TableCell className="font-medium">{item.productName}</TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button 
                                  variant="outline" 
                                  size="icon" 
                                  className="h-6 w-6"
                                  onClick={() => updateQuantity(item.productId, -1)}
                                >
                                  <Minus className="w-3 h-3" />
                                </Button>
                                <span className="w-8 text-center">{item.quantity}</span>
                                <Button 
                                  variant="outline" 
                                  size="icon" 
                                  className="h-6 w-6"
                                  onClick={() => updateQuantity(item.productId, 1)}
                                >
                                  <Plus className="w-3 h-3" />
                                </Button>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">{formatVES(item.price)}</TableCell>
                            <TableCell className="text-right font-medium">{formatVES(item.subtotal)}</TableCell>
                            <TableCell>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => removeFromCart(item.productId)}
                                className="text-red-500"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Checkout Panel */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Receipt className="w-5 h-5 text-orange-500" />
                Datos de la Factura
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customer">Cliente</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="customer"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rif">RIF/CI (opcional)</Label>
                <Input
                  id="rif"
                  value={customerRIF}
                  onChange={(e) => setCustomerRIF(e.target.value)}
                  placeholder="V-12345678"
                />
              </div>

              <div className="space-y-2">
                <Label>Moneda</Label>
                <RadioGroup 
                  value={currency} 
                  onValueChange={(v) => setCurrency(v as 'VES' | 'USD')}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="VES" id="ves" />
                    <Label htmlFor="ves" className="cursor-pointer">Bolívares (Bs.)</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="USD" id="usd" />
                    <Label htmlFor="usd" className="cursor-pointer">Dólares ($)</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>Método de Pago</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4" />
                        Efectivo
                      </div>
                    </SelectItem>
                    <SelectItem value="transfer">
                      <div className="flex items-center gap-2">
                        <ArrowRightLeft className="w-4 h-4" />
                        Transferencia
                      </div>
                    </SelectItem>
                    <SelectItem value="card">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4" />
                        Tarjeta
                      </div>
                    </SelectItem>
                    <SelectItem value="mixed">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4" />
                        Mixto
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Totals */}
          <Card className="bg-gradient-to-br from-orange-500 to-amber-500 text-white">
            <CardContent className="p-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span>{formatVES(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>IVA (16%):</span>
                <span>{formatVES(taxAmount)}</span>
              </div>
              <div className="border-t border-white/30 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">TOTAL:</span>
                  <span className="text-2xl font-bold">{formatVES(total)}</span>
                </div>
                <div className="text-right text-sm opacity-90">
                  {formatUSD(totalUSD)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Button 
            className="w-full h-14 text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
            onClick={handleCheckout}
            disabled={cart.length === 0}
          >
            <Receipt className="w-5 h-5 mr-2" />
            EMITIR FACTURA
          </Button>
        </div>
      </div>

      {/* Invoice Dialog */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-green-500" />
              Factura Emitida
            </DialogTitle>
          </DialogHeader>
          
          {lastSale && (
            <div className="space-y-4">
              <div ref={invoiceRef} className="bg-white p-4 border rounded-lg font-mono text-sm">
                <div className="text-center mb-4">
                  <p className="font-bold text-lg">MINIMARKET CRIS</p>
                  <p>RIF: J-XXXXXXXX-X</p>
                  <p>Dirección de la Bodega</p>
                  <p>Teléfono: 0412-XXXXXXX</p>
                </div>
                
                <div className="border-t border-b border-dashed py-2 my-2">
                  <p><strong>Factura:</strong> {lastSale.invoiceNumber}</p>
                  <p><strong>Control:</strong> {lastSale.controlNumber}</p>
                  <p><strong>Fecha:</strong> {new Date(lastSale.date).toLocaleString('es-VE')}</p>
                  <p><strong>Cliente:</strong> {lastSale.customerName}</p>
                  {lastSale.customerRIF && <p><strong>RIF:</strong> {lastSale.customerRIF}</p>}
                </div>
                
                <table className="w-full my-2">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left">Prod.</th>
                      <th className="text-center">Cant.</th>
                      <th className="text-right">Precio</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lastSale.items.map((item: SaleItem, idx: number) => (
                      <tr key={idx}>
                        <td className="text-left">{item.productName.substring(0, 15)}</td>
                        <td className="text-center">{item.quantity}</td>
                        <td className="text-right">{(item.price / 100).toFixed(2)}</td>
                        <td className="text-right">{(item.subtotal / 100).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                <div className="border-t border-dashed pt-2 mt-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatVES(lastSale.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>IVA (16%):</span>
                    <span>{formatVES(lastSale.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg border-t border-dashed pt-1 mt-1">
                    <span>TOTAL:</span>
                    <span>{formatVES(lastSale.total)}</span>
                  </div>
                  <div className="text-right text-xs">
                    {formatUSD(lastSale.totalUSD)}
                  </div>
                </div>
                
                <div className="text-center mt-4 text-xs">
                  <p>Tasa BCV: Bs. {lastSale.exchangeRate.toFixed(2)}</p>
                  <p>*** Gracias por su compra ***</p>
                  <p>Documento sin valor fiscal</p>
                  <p>LEY DE IVA ART. 11</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={handlePrint} className="flex-1">
                  <Printer className="w-4 h-4 mr-2" />
                  Imprimir
                </Button>
                <Button variant="outline" onClick={() => setShowInvoice(false)}>
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
