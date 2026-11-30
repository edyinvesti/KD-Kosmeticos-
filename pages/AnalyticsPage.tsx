import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { getSales, getSalesPage, getSalesCount, getAllSaleItems, getProducts, getClients } from '../src/services/api';
import type { StoreOrder, StoreProduct, StoreCustomer } from '../src/services/store';

const COLORS = ['#ec4899', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const AnalyticsPage: React.FC = () => {
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [customers, setCustomers] = useState<StoreCustomer[]>([]);
  const [historyRows, setHistoryRows] = useState<any[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const [salesRows, itemRows, productRows, clientRows] = await Promise.all([
          getSales(500).catch(() => []),
          getAllSaleItems().catch(() => []),
          getProducts(500).catch(() => []),
          getClients(500).catch(() => []),
        ]);

        const mappedProducts: StoreProduct[] = (productRows as any[]).map((p) => ({
          id: String(p.id),
          name: String(p.name ?? ''),
          category: String(p.category ?? 'Outros'),
          costPrice: Number(p.cost_price ?? 0),
          salePrice: Number(p.sale_price ?? p.price ?? 0),
          stock: Number(p.stock ?? 0),
          image: p.image ?? undefined,
          description: p.description ?? undefined,
          createdAt: String(p.created_at ?? ''),
        }));

        const itemsBySale = new Map<string, StoreOrder['items']>();
        (itemRows as any[]).forEach((item) => {
          const saleId = String(item.sale_id);
          const list = itemsBySale.get(saleId) || [];
          list.push({
            productId: String(item.product_id),
            productName: String(item.product_name ?? 'Produto'),
            quantity: Number(item.quantity ?? 1),
            price: Number(item.price ?? 0),
            costPrice: Number(item.cost_price ?? 0),
          });
          itemsBySale.set(saleId, list);
        });

        const mappedOrders: StoreOrder[] = (salesRows as any[]).map((s) => {
          const saleId = String(s.id);
          const items = itemsBySale.get(saleId) || [];
          return {
            id: saleId,
            customerId: s.client_id ? String(s.client_id) : undefined,
            customerName: String(s.client_name ?? 'Cliente'),
            items,
            subtotal: Number(s.subtotal ?? s.total ?? 0),
            discount: Number(s.discount ?? 0),
            total: Number(s.total ?? 0),
            paymentMethod: (['pix', 'semanal', 'mensal'].includes(String(s.payment_method ?? '').toLowerCase()) ? String(s.payment_method).toLowerCase() : 'pix') as StoreOrder['paymentMethod'],
            date: String(s.sale_date ?? s.created_at ?? new Date().toISOString()),
          };
        });

        const mappedCustomers: StoreCustomer[] = (clientRows as any[]).map((c) => ({
          id: String(c.id),
          name: String(c.name ?? ''),
          phone: String(c.phone ?? ''),
          email: String(c.email ?? ''),
          cpf: String(c.cpf ?? ''),
          address: String(c.address ?? ''),
          notes: String(c.notes ?? ''),
          createdAt: String(c.created_at ?? ''),
        }));

        setProducts(mappedProducts);
        setOrders(mappedOrders);
        setCustomers(mappedCustomers);
      } catch (error) {
        console.error('Erro ao carregar análises do banco:', error);
      }
    };

    loadAnalytics();
  }, []);

  useEffect(() => {
    const loadHistoryPage = async () => {
      try {
        const offset = (historyPage - 1) * PAGE_SIZE;
        const [rows, total] = await Promise.all([
          getSalesPage(PAGE_SIZE, offset).catch(() => []),
          getSalesCount().catch(() => 0),
        ]);
        setHistoryRows(rows as any[]);
        setHistoryTotal(total);
      } catch (error) {
        console.error('Erro ao carregar histórico paginado:', error);
      }
    };

    loadHistoryPage();
  }, [historyPage]);

  const totalHistoryPages = Math.max(1, Math.ceil(historyTotal / PAGE_SIZE));

  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const parseOrderDate = (raw: string) => {
    const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T');
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  };

  const periodOrders = orders.filter(o => parseOrderDate(o.date) >= cutoff);
  const totalSales = periodOrders.length;
  const totalRevenue = periodOrders.reduce((s, o) => s + o.total, 0);
  const ticketMedio = totalSales > 0 ? totalRevenue / totalSales : 0;

  const salesData = (() => {
    const map: Record<string, { name: string; vendas: number; receita: number }> = {};
    periodOrders.forEach(o => {
      const day = parseOrderDate(o.date).toISOString().split('T')[0];
      const label = new Date(day + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      if (!map[day]) map[day] = { name: label, vendas: 0, receita: 0 };
      map[day].vendas += 1;
      map[day].receita += o.total;
    });
    return Object.values(map);
  })();

  const categoryData = (() => {
    const map: Record<string, number> = {};
    periodOrders.forEach(o => {
      o.items.forEach(item => {
        const prod = products.find(p => p.id === item.productId);
        const cat = prod?.category || 'Outros';
        map[cat] = (map[cat] || 0) + item.quantity;
      });
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  })();

  const topProducts = (() => {
    const map: Record<string, { name: string; vendas: number; receita: number }> = {};
    periodOrders.forEach(o => {
      o.items.forEach(item => {
        if (!map[item.productName]) map[item.productName] = { name: item.productName, vendas: 0, receita: 0 };
        map[item.productName].vendas += item.quantity;
        map[item.productName].receita += item.price * item.quantity;
      });
    });
    return Object.values(map).sort((a, b) => b.vendas - a.vendas).slice(0, 5);
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Análises</h1>
          <p className="text-slate-500 mt-1">Insights e métricas do negócio</p>
        </div>
        <div className="flex gap-2">
          {([
            { key: '7d', label: '7 dias' },
            { key: '30d', label: '30 dias' },
            { key: '90d', label: '90 dias' },
          ] as const).map(p => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                period === p.key
                  ? 'bg-pink-600 text-white border-pink-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600">
              <i className="fas fa-shopping-bag"></i>
            </div>
            <span className="text-sm text-slate-500">Total de Vendas</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{totalSales}</p>
          <p className="text-xs text-slate-400 mt-1">no período</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <i className="fas fa-dollar-sign"></i>
            </div>
            <span className="text-sm text-slate-500">Receita Total</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">R$ {totalRevenue.toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">no período</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600">
              <i className="fas fa-users"></i>
            </div>
            <span className="text-sm text-slate-500">Clientes Cadastrados</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{customers.length}</p>
          <p className="text-xs text-slate-400 mt-1">base total</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <i className="fas fa-receipt"></i>
            </div>
            <span className="text-sm text-slate-500">Ticket Médio</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">R$ {ticketMedio.toFixed(2)}</p>
          <p className="text-xs text-slate-400 mt-1">por venda</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Tendência de Vendas</h2>
          <p className="text-sm text-slate-500 mb-4">Evolução diária</p>
          {salesData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-chart-line text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Sem dados de vendas</p>
              <p className="text-xs mt-1">Registre vendas para ver a tendência</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Area type="monotone" dataKey="vendas" stroke="#ec4899" strokeWidth={2.5} fill="url(#colorVendas)" name="Vendas" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-1">Receita por Período</h2>
          <p className="text-sm text-slate-500 mb-4">Faturamento diário</p>
          {salesData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-chart-area text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Sem dados de receita</p>
              <p className="text-xs mt-1">Registre vendas para ver o faturamento</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="receita" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Receita (R$)" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Vendas por Categoria</h2>
          {categoryData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-chart-pie text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Sem dados</p>
            </div>
          ) : (
            <div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={50}>
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {categoryData.map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                      <span className="text-slate-600">{c.name}</span>
                    </div>
                    <span className="font-bold text-slate-800">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Produtos Mais Vendidos</h2>
          {topProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-trophy text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Nenhum produto vendido ainda</p>
              <p className="text-xs mt-1">O ranking aparece conforme vendas forem registradas</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topProducts.map((p, i) => (
                <div key={p.name} className="flex items-center gap-4 p-3 rounded-xl bg-slate-50">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    i === 0 ? 'bg-yellow-100 text-yellow-700' :
                    i === 1 ? 'bg-slate-200 text-slate-600' :
                    i === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {i + 1}º
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.vendas} vendas</p>
                  </div>
                  <p className="text-sm font-bold text-slate-800">R$ {p.receita.toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Histórico de Vendas</h2>
            <p className="text-xs text-slate-500">{historyTotal} registro(s) no banco</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={historyPage <= 1}
              onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Anterior
            </button>
            <span className="text-xs font-medium text-slate-600 px-2">
              Página {historyPage} de {totalHistoryPages}
            </span>
            <button
              type="button"
              disabled={historyPage >= totalHistoryPages}
              onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              Próxima
            </button>
          </div>
        </div>

        {historyRows.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            Nenhuma venda registrada no histórico ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-left">
                  <th className="px-4 py-2.5 font-semibold">ID</th>
                  <th className="px-4 py-2.5 font-semibold">Cliente</th>
                  <th className="px-4 py-2.5 font-semibold">Pagamento</th>
                  <th className="px-4 py-2.5 font-semibold">Data</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {historyRows.map((sale) => (
                  <tr key={String(sale.id)} className="border-t border-slate-100">
                    <td className="px-4 py-2.5 text-slate-500">#{sale.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{sale.client_name || 'Cliente'}</td>
                    <td className="px-4 py-2.5 uppercase text-xs text-slate-600">{sale.payment_method || 'pix'}</td>
                    <td className="px-4 py-2.5 text-slate-500">{String(sale.sale_date || sale.created_at || '—')}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-slate-800">R$ {Number(sale.total ?? 0).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;


