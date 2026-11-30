import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getProducts, getClients, getSales, getSaleItems, getFinancials } from '../src/services/api';

const MetricCard: React.FC<{ label: string; value: string; icon: string; color: string; onClick?: () => void }> = ({ label, value, icon, color, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow ${onClick ? 'cursor-pointer' : ''}`}
  >
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center text-white`}>
        <i className={`fas ${icon} text-lg`}></i>
      </div>
    </div>
    <p className="text-2xl font-bold text-slate-800">{value}</p>
    <p className="text-sm text-slate-500 mt-1">{label}</p>
  </div>
);

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [customersCount, setCustomersCount] = useState<number>(0);
  const [orders, setOrders] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [productRows, clientRows, salesRows, financialRows] = await Promise.all([
          getProducts(500),
          getClients(500),
          getSales(20),
          getFinancials(500),
        ]);

        const normalizedProducts = (productRows as any[]).map(p => ({
          ...p,
          id: Number(p.id),
          name: String(p.name ?? ''),
          category: String(p.category ?? 'Outros'),
          salePrice: Number(p.sale_price ?? p.price ?? 0),
          stock: Number(p.stock ?? 0),
          image: p.image ?? undefined,
        }));

        const normalizedTransactions = (financialRows as any[]).map(t => ({
          ...t,
          id: Number(t.id),
          amount: Number(t.amount ?? 0),
          description: String(t.description ?? ''),
          type: t.type === 'revenue' ? 'receita' : 'despesa',
          category: String(t.category ?? 'Outros'),
          date: String(t.record_date ?? '').substring(0, 10),
        }));

        const normalizedOrders = await Promise.all((salesRows as any[]).map(async sale => {
          const itemRows = await getSaleItems(Number(sale.id));
          return {
            id: Number(sale.id),
            customerName: String(sale.client_name ?? 'Cliente'),
            items: (itemRows as any[]).map(item => ({
              quantity: Number(item.quantity ?? 0),
              productName: String(item.product_name ?? ''),
            })),
            total: Number(sale.total ?? 0),
            paymentMethod: String(sale.payment_method ?? 'pix'),
          };
        }));

        setProducts(normalizedProducts);
        setCustomersCount((clientRows as any[]).length);
        setOrders(normalizedOrders);
        setTransactions(normalizedTransactions);
      } catch (error) {
        console.error('Erro ao carregar dashboard:', error);
      }
    };

    loadDashboard();
  }, []);

  const totalRevenue = transactions.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'despesa').reduce((s, t) => s + t.amount, 0);
  const profit = totalRevenue - totalExpenses;
  const margin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
  const totalStock = products.reduce((s, p) => s + p.stock, 0);

  const metrics = [
    { label: 'Faturamento KD', value: `R$ ${totalRevenue.toFixed(2)}`, icon: 'fa-dollar-sign', color: 'bg-pink-500', onClick: () => navigate('/relatorios') },
    { label: 'Clientes Fiéis', value: String(customersCount), icon: 'fa-heart', color: 'bg-purple-500', onClick: () => navigate('/clientes') },
    { label: 'Vendas Realizadas', value: String(orders.length), icon: 'fa-shopping-bag', color: 'bg-emerald-500', onClick: () => navigate('/vendas') },
    { label: 'Estoque Total', value: `${totalStock} itens`, icon: 'fa-box', color: 'bg-orange-500', onClick: () => navigate('/produtos') },
  ];

  const chartData = (() => {
    if (transactions.length === 0) {
      return [
        { name: 'Jan', revenue: 0, expenses: 0 },
        { name: 'Fev', revenue: 0, expenses: 0 },
        { name: 'Mar', revenue: 0, expenses: 0 },
        { name: 'Abr', revenue: 0, expenses: 0 },
        { name: 'Mai', revenue: 0, expenses: 0 },
        { name: 'Jun', revenue: 0, expenses: 0 },
        { name: 'Jul', revenue: 0, expenses: 0 },
      ];
    }
    const map: Record<string, { name: string; revenue: number; expenses: number }> = {};
    transactions.forEach(t => {
      const key = t.date.slice(0, 7);
      const label = new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' });
      if (!map[key]) map[key] = { name: label, revenue: 0, expenses: 0 };
      if (t.type === 'receita') map[key].revenue += t.amount;
      else map[key].expenses += t.amount;
    });
    return Object.values(map).slice(-7);
  })();

  const recentOrders = orders.slice(0, 5);
  const featuredProducts = products.slice(0, 5);
  const paymentLabel: Record<string, string> = { pix: 'PIX', semanal: 'Semanal', mensal: 'Mensal' };

  return (
    <div className="space-y-8 w-full min-w-0">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Painel</h1>
        <p className="text-slate-500 mt-1">Visão geral da KD Cosméticos</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 2xl:gap-8">
        {metrics.map((m, i) => (
          <MetricCard key={i} {...m} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 2xl:gap-8">
        <div className="xl:col-span-2 min-w-0 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Receita vs Despesas</h2>
              <p className="text-sm text-slate-500">Movimentação real</p>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-pink-500 inline-block"></span> Receita</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-slate-300 inline-block"></span> Despesas</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#db2777" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#db2777" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
              <Area type="monotone" dataKey="revenue" stroke="#db2777" strokeWidth={2.5} fill="url(#colorRevenue)" name="Receita" />
              <Area type="monotone" dataKey="expenses" stroke="#94a3b8" strokeWidth={2} fill="transparent" strokeDasharray="5 5" name="Despesas" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between min-w-0">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Resumo Financeiro</h2>
          <div className="space-y-5 flex-1">
            <div>
              <p className="text-sm text-slate-500">Receita Total</p>
              <p className="text-2xl font-bold text-slate-800">R$ {totalRevenue.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Despesas Total</p>
              <p className="text-2xl font-bold text-red-500">R$ {totalExpenses.toFixed(2)}</p>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <p className="text-sm text-slate-500">Lucro Líquido</p>
              <p className="text-2xl font-bold text-emerald-600">R$ {profit.toFixed(2)}</p>
            </div>
          </div>
          <div className="mt-4 bg-slate-50 rounded-xl p-3 text-center">
            <p className="text-sm text-slate-600 font-semibold">
              <i className="fas fa-chart-line mr-1"></i>
              Margem: {margin.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 2xl:gap-8">
        {/* Recent Orders */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800">Últimos Pedidos</h2>
            <button
              onClick={() => navigate('/relatorios')}
              className="text-sm text-pink-600 font-medium hover:underline"
            >
              Ver todos
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <i className="fas fa-receipt text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Nenhum pedido registrado</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map(order => (
                <div
                  key={order.id}
                  onClick={() => navigate('/relatorios')}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center text-pink-600">
                      <i className="fas fa-shopping-bag"></i>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{order.customerName}</p>
                      <p className="text-xs text-slate-500">{order.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">R$ {order.total.toFixed(2)}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                      {paymentLabel[order.paymentMethod] || order.paymentMethod}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Featured Products */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800">Produtos em Destaque</h2>
            <button
              onClick={() => navigate('/produtos')}
              className="text-sm text-pink-600 font-medium hover:underline"
            >
              Ver catálogo
            </button>
          </div>
          {featuredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-400">
              <i className="fas fa-box-open text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Nenhum produto cadastrado</p>
              <button
                onClick={() => navigate('/produtos')}
                className="mt-3 px-4 py-2 bg-pink-600 text-white rounded-lg text-xs font-semibold hover:bg-pink-700 transition-colors"
              >
                Cadastrar Produto
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {featuredProducts.map(product => (
                <div
                  key={product.id}
                  onClick={() => navigate('/produtos')}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center">
                        <i className="fas fa-box"></i>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.category} · Estoque: {product.stock}</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-slate-800">R$ {product.salePrice.toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;


