import { useState, useRef, useEffect } from 'react';
import { 
  MessageCircle, 
  X, 
  Send, 
  Bot, 
  User,
  TrendingUp,
  Package,
  DollarSign,
  Calendar,
  Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { useStore } from '@/hooks/useStore';

// Gemini API Configuration
const GEMINI_API_KEY = 'AIzaSyAj-nK6iC2Yb656r2mul8FoclOwiYzJvv8';
const GEMINI_MODEL = 'gemini-2.5-flash';

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    chatMessages, 
    addChatMessage, 
    clearChat,
    getMetrics,
    getTodaySales,
    getLowStockProducts,
    products,
    sales,
    exchangeRate,
    formatVES,
    formatUSD
  } = useStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [chatMessages, isOpen]);

  // Quick suggestion chips
  const suggestions = [
    { icon: TrendingUp, label: 'Ventas de hoy', query: '¿Cuáles son mis ventas de hoy?' },
    { icon: Package, label: 'Stock bajo', query: '¿Qué productos tienen stock bajo?' },
    { icon: DollarSign, label: 'Ganancias', query: '¿Cuál es mi ganancia neta?' },
    { icon: Calendar, label: 'Proyección', query: 'Proyecta mis ventas del mes' },
  ];

  const getSystemContext = () => {
    const metrics = getMetrics();
    const todaySales = getTodaySales();
    const lowStock = getLowStockProducts();
    
    // Get top selling products
    const productSales: Record<string, { name: string; quantity: number; total: number }> = {};
    sales.filter(s => s.status === 'completed').forEach(sale => {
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
      .slice(0, 5);

    return {
      metrics: {
        totalSales: formatVES(metrics.totalSales),
        totalSalesUSD: formatUSD(metrics.totalSalesUSD),
        todaySales: formatVES(metrics.todaySales),
        todaySalesUSD: formatUSD(metrics.todaySalesUSD),
        profit: formatVES(metrics.profit),
        profitUSD: formatUSD(metrics.profitUSD),
        lowStockCount: metrics.lowStockProducts,
        expiringCount: metrics.expiringProducts,
        totalTransactions: sales.filter(s => s.status === 'completed').length,
        todayTransactions: todaySales.length
      },
      topProducts,
      lowStockProducts: lowStock.slice(0, 5).map(p => ({
        name: p.name,
        stock: p.stock,
        minStock: p.minStock
      })),
      exchangeRate: {
        rate: exchangeRate.rate,
        date: exchangeRate.date
      },
      totalProducts: products.length,
      businessName: 'MiniMarket Cris',
      ownerName: 'Crisbel'
    };
  };

  const sendMessageToGemini = async (userMessage: string) => {
    const context = getSystemContext();
    
    const systemPrompt = `Eres el "Asistente Cris", un asistente virtual especializado para MiniMarket Cris, una bodega/minimarket en Venezuela.

DATOS ACTUALES DEL NEGOCIO:
- Dueña: Crisbel
- Total de productos: ${context.totalProducts}
- Tasa BCV actual: Bs. ${context.exchangeRate.rate} (fecha: ${context.exchangeRate.date})

MÉTRICAS DE VENTAS:
- Ventas totales: ${context.metrics.totalSales} (${context.metrics.totalSalesUSD})
- Ventas de hoy: ${context.metrics.todaySales} (${context.metrics.todaySalesUSD})
- Ganancia neta: ${context.metrics.profit} (${context.metrics.profitUSD})
- Total de transacciones: ${context.metrics.totalTransactions}
- Transacciones de hoy: ${context.metrics.todayTransactions}

PRODUCTOS CON STOCK BAJO (${context.metrics.lowStockCount}):
${context.lowStockProducts.map(p => `- ${p.name}: ${p.stock} unidades (mín: ${p.minStock})`).join('\n')}

TOP PRODUCTOS MÁS VENDIDOS:
${context.topProducts.map((p, i) => `${i + 1}. ${p.name}: ${p.quantity} unidades, ${formatVES(p.total)}`).join('\n')}

INSTRUCCIONES:
1. Responde siempre en español, de forma amigable y profesional
2. Dirígete a Crisbel de forma personal ("tú", "tu negocio")
3. Proporciona análisis concretos y recomendaciones accionables
4. Cuando hables de montos, siempre muestra tanto Bs. como USD
5. Si te preguntan sobre precios, sugieren márgenes razonables (20-40%)
6. Para productos con stock bajo, sugiere cantidades de reorden
7. Sé proactivo en dar consejos de administración
8. NO inventes datos que no están en el contexto
9. Mantén respuestas concisas pero informativas (máximo 3-4 párrafos)`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: systemPrompt + '\n\nPregunta del usuario: ' + userMessage }]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 800,
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error('Error en la API de Gemini');
      }

      const data = await response.json();
      return data.candidates[0]?.content?.parts[0]?.text || 'Lo siento, no pude procesar tu pregunta.';
    } catch (error) {
      console.error('Error calling Gemini:', error);
      return generateLocalResponse(userMessage, context);
    }
  };

  const generateLocalResponse = (message: string, context: any): string => {
    const lowerMsg = message.toLowerCase();
    
    if (lowerMsg.includes('venta') && lowerMsg.includes('hoy')) {
      return `📊 **Ventas de Hoy**

Hoy has vendido **${context.metrics.todaySales}** (${context.metrics.todaySalesUSD}) en **${context.metrics.todayTransactions}** transacciones.

Comparado con tus ventas totales de **${context.metrics.totalSales}**, hoy representa aproximadamente el **${((context.metrics.todaySales / (context.metrics.totalSales || 1)) * 100).toFixed(1)}%** de tu volumen total.

💡 **Consejo**: Si las ventas de hoy están por debajo de tu promedio diario, considera promociones de última hora o descuentos en productos próximos a vencer.`;
    }
    
    if (lowerMsg.includes('stock') || lowerMsg.includes('bajo') || lowerMsg.includes('inventario')) {
      if (context.lowStockProducts.length === 0) {
        return '✅ **¡Buenas noticias!** No tienes productos con stock bajo. Tu inventario está bien gestionado.';
      }
      
      return `⚠️ **Productos con Stock Bajo**

Tienes **${context.metrics.lowStockCount}** productos que necesitan atención:

${context.lowStockProducts.map((p: any) => `• **${p.name}**: ${p.stock} unidades (mín: ${p.minStock})`).join('\n')}

📝 **Recomendación**: Contacta a tus proveedores para reabastecer estos productos. Prioriza los que tienen mayor rotación.`;
    }
    
    if (lowerMsg.includes('ganancia') || lowerMsg.includes('profit') || lowerMsg.includes('margen')) {
      return `💰 **Análisis de Ganancias**

Tu ganancia neta es de **${context.metrics.profit}** (${context.metrics.profitUSD}).

Margen estimado: **${((context.metrics.profit / (context.metrics.totalSales || 1)) * 100).toFixed(1)}%**

📈 **Análisis**: ${context.metrics.profit > 0 
        ? 'Tu negocio está generando utilidades. Mantén este margen revisando regularmente tus precios.' 
        : 'Estás operando con pérdidas. Revisa tus costos y considera ajustar precios.'}

💡 **Tip**: Un margen saludable para bodegas está entre 20-35%.`;
    }
    
    if (lowerMsg.includes('proyección') || lowerMsg.includes('pronóstico') || lowerMsg.includes('futuro')) {
      const dailyAverage = context.metrics.totalSales / Math.max(sales.filter((s: any) => s.status === 'completed').length, 1);
      const monthlyProjection = dailyAverage * 30;
      
      return `📈 **Proyección de Ventas**

Basado en tu histórico:
- Promedio diario: **${formatVES(dailyAverage)}**
- Proyección mensual: **${formatVES(monthlyProjection)}** (${formatUSD(monthlyProjection / context.exchangeRate.rate)})

🎯 **Para alcanzar tu meta**:
- Si quieres aumentar 20%: necesitas **${formatVES(dailyAverage * 1.2)}** diario
- Estrategias: promociones en top productos, combos, fidelización

📊 Tu producto estrella es **${context.topProducts[0]?.name || 'N/A'}** - considera promocionarlo más.`;
    }
    
    if (lowerMsg.includes('tasa') || lowerMsg.includes('dólar') || lowerMsg.includes('bcv')) {
      return `💱 **Tasa de Cambio BCV**

Tasa actual: **Bs. ${context.exchangeRate.rate}** por USD
Última actualización: ${context.exchangeRate.date}

💡 **Recomendación**: Actualiza tus precios en Bs. si la tasa cambia significativamente (>5%). Mantén precios en USD estables para proteger tu margen.`;
    }
    
    return `¡Hola Crisbel! 👋 Soy tu Asistente Cris.

Puedo ayudarte con:
📊 Análisis de ventas y ganancias
📦 Control de inventario y stock
💰 Proyecciones financieras
💱 Información sobre la tasa BCV
📈 Recomendaciones para tu negocio

¿Qué te gustaría saber hoy?`;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    addChatMessage({ role: 'user', content: userMessage });
    setInput('');
    setIsLoading(true);

    const response = await sendMessageToGemini(userMessage);
    
    addChatMessage({ role: 'model', content: response });
    setIsLoading(false);
  };

  const handleSuggestion = (query: string) => {
    setInput(query);
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 shadow-lg z-50"
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-6 right-6 w-80 sm:w-96 h-[500px] flex flex-col shadow-2xl z-50 border-0">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-t-lg">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold">Asistente Cris</p>
                <p className="text-xs opacity-90">Powered by Gemini</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-white hover:bg-white/20"
                onClick={clearChat}
                title="Limpiar chat"
              >
                <Sparkles className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-white hover:bg-white/20"
                onClick={() => setIsOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {chatMessages.length === 0 && (
              <div className="text-center py-4">
                <p className="text-gray-500 text-sm mb-4">
                  ¡Hola Crisbel! Soy tu asistente virtual. ¿En qué puedo ayudarte hoy?
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestion(suggestion.query)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-white border rounded-full text-xs hover:bg-orange-50 hover:border-orange-300 transition-colors"
                    >
                      <suggestion.icon className="w-3 h-3 text-orange-500" />
                      {suggestion.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && (
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-orange-600" />
                  </div>
                )}
                <div
                  className={`max-w-[75%] p-3 rounded-lg text-sm ${
                    msg.role === 'user'
                      ? 'bg-orange-500 text-white'
                      : 'bg-white border shadow-sm'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-gray-600" />
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-2 justify-start">
                <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <Bot className="w-4 h-4 text-orange-600" />
                </div>
                <div className="bg-white border shadow-sm p-3 rounded-lg">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-white border-t rounded-b-lg">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Escribe tu pregunta..."
                className="flex-1"
                disabled={isLoading}
              />
              <Button 
                onClick={handleSend} 
                disabled={isLoading || !input.trim()}
                className="bg-orange-500 hover:bg-orange-600"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-400 text-center mt-2">
              Generated by Dyzav • Gemini AI
            </p>
          </div>
        </Card>
      )}
    </>
  );
}
