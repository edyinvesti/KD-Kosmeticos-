import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getFinancials, createFinancialRecord, deleteFinancialRecord } from '../src/services/api';
import { ExpenseCategory, TransactionType } from '../src/services/store';

const CATEGORIES: ExpenseCategory[] = ['Gasolina', 'Alimentação', 'Aluguel', 'Marketing', 'Estoque', 'Vendas', 'Outros'];
const CATEGORY_COLORS: Record<string, string> = {
  Gasolina: '#f59e0b',
  Alimentação: '#10b981',
  Aluguel: '#6366f1',
  Marketing: '#ec4899',
  Estoque: '#3b82f6',
  Vendas: '#db2777',
  Outros: '#94a3b8',
};

const ExpensesPage: React.FC = () => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<'todas' | TransactionType>('todas');
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: 'despesa' as TransactionType,
    category: 'Outros' as ExpenseCategory,
    date: new Date().toISOString().split('T')[0],
  });
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const loadFinancials = async () => {
      try {
        const rows = await getFinancials(500);
        const normalized = (rows as any[]).map(t => ({
          ...t,
          id: Number(t.id),
          description: String(t.description ?? ''),
          amount: Number(t.amount ?? 0),
          type: t.type === 'revenue' ? 'receita' : 'despesa',
          category: String(t.category ?? 'Outros'),
          date: String(t.record_date ?? '').substring(0, 10),
        }));
        setTransactions(normalized);
      } catch (error) {
        console.error('Erro ao carregar finanças:', error);
        setStatus('Erro ao carregar dados financeiros.');
      }
    };
    loadFinancials();
  }, []);

  const filtered = transactions.filter(t => filter === 'todas' || t.type === filter);

  const totalReceitas = transactions.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0);
  const totalDespesas = transactions.filter(t => t.type === 'despesa').reduce((s, t) => s + t.amount, 0);
  const saldo = totalReceitas - totalDespesas;

  const expensesByCategory = CATEGORIES.map(cat => ({
    name: cat,
    value: transactions.filter(t => t.type === 'despesa' && t.category === cat).reduce((s, t) => s + t.amount, 0),
  })).filter(c => c.value > 0);

  const monthlyData = (() => {
    const months: Record<string, { name: string; receitas: number; despesas: number }> = {};
    transactions.forEach(t => {
      const month = t.date.substring(0, 7);
      const label = new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' });
      if (!months[month]) months[month] = { name: label, receitas: 0, despesas: 0 };
      if (t.type === 'receita') months[month].receitas += t.amount;
      else months[month].despesas += t.amount;
    });
    return Object.values(months).slice(-6);
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim() || !form.amount) return;

    try {
      await createFinancialRecord({
        type: form.type === 'receita' ? 'revenue' : 'expense',
        amount: parseFloat(form.amount),
        description: form.description,
        category: form.category,
      });
      const rows = await getFinancials(500);
      setTransactions((rows as any[]).map(t => ({
        ...t,
        id: Number(t.id),
        description: String(t.description ?? ''),
        amount: Number(t.amount ?? 0),
        type: t.type === 'revenue' ? 'receita' : 'despesa',
        category: String(t.category ?? 'Outros'),
        date: String(t.record_date ?? '').substring(0, 10),
      })));
    } catch (error) {
      console.error('Erro ao salvar lançamento:', error);
      setStatus('Erro ao registrar lançamento.');
      return;
    }
    setForm({ description: '', amount: '', type: 'despesa', category: 'Outros', date: new Date().toISOString().split('T')[0] });
    setShowForm(false);
    setStatus(form.type === 'receita' ? 'Receita registrada!' : 'Despesa registrada!');
    setTimeout(() => setStatus(null), 3000);
  };

  const deleteTransaction = async (id: number) => {
    try {
      await deleteFinancialRecord(id);
      setTransactions(transactions.filter(t => t.id !== id));
    } catch (error) {
      console.error('Erro ao excluir lançamento:', error);
      setStatus('Erro ao excluir lançamento.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Finanças</h1>
          <p className="text-slate-500 mt-1">Controle de receitas e despesas</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2 shadow-sm"
        >
          <i className={`fas ${showForm ? 'fa-times' : 'fa-plus'}`}></i>
          {showForm ? 'Cancelar' : 'Nova Transação'}
        </button>
      </div>

      {status && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
          <i className="fas fa-check-circle"></i>{status}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <i className="fas fa-arrow-up"></i>
            </div>
            <span className="text-sm text-slate-500">Receitas</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">R$ {totalReceitas.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
              <i className="fas fa-arrow-down"></i>
            </div>
            <span className="text-sm text-slate-500">Despesas</span>
          </div>
          <p className="text-2xl font-bold text-red-500">R$ {totalDespesas.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-10 h-10 ${saldo >= 0 ? 'bg-blue-100' : 'bg-orange-100'} rounded-xl flex items-center justify-center ${saldo >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
              <i className="fas fa-wallet"></i>
            </div>
            <span className="text-sm text-slate-500">Saldo</span>
          </div>
          <p className={`text-2xl font-bold ${saldo >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>R$ {saldo.toFixed(2)}</p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            <i className="fas fa-file-invoice-dollar mr-2 text-pink-500"></i>Nova Transação
          </h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Descrição *</label>
              <input
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                required
                placeholder="Ex: Compra de embalagens"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={e => setForm({ ...form, amount: e.target.value })}
                required
                placeholder="0,00"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, type: 'receita' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                    form.type === 'receita' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <i className="fas fa-arrow-up mr-1"></i>Receita
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, type: 'despesa' })}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                    form.type === 'despesa' ? 'bg-red-50 border-red-300 text-red-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <i className="fas fa-arrow-down mr-1"></i>Despesa
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoria</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value as ExpenseCategory })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full px-6 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center justify-center gap-2"
              >
                <i className="fas fa-save"></i>Registrar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Receitas vs Despesas</h2>
          {monthlyData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-chart-bar text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Sem dados para exibir</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="receitas" fill="#10b981" radius={[6, 6, 0, 0]} name="Receitas" />
                <Bar dataKey="despesas" fill="#ef4444" radius={[6, 6, 0, 0]} name="Despesas" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Despesas por Categoria</h2>
          {expensesByCategory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-chart-pie text-4xl mb-3 text-slate-200"></i>
              <p className="text-sm">Sem despesas registradas</p>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="60%" height={200}>
                <PieChart>
                  <Pie data={expensesByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                    {expensesByCategory.map((entry, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {expensesByCategory.map(c => (
                  <div key={c.name} className="flex items-center gap-2 text-xs">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[c.name] }}></span>
                    <span className="text-slate-600">{c.name}</span>
                    <span className="font-bold text-slate-800">R$ {c.value.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">Transações</h2>
          <div className="flex gap-2">
            {(['todas', 'receita', 'despesa'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filter === f ? 'bg-pink-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'todas' ? 'Todas' : f === 'receita' ? 'Receitas' : 'Despesas'}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <i className="fas fa-file-invoice-dollar text-5xl mb-4 text-slate-200"></i>
            <p className="text-sm font-medium">Nenhuma transação registrada</p>
            <p className="text-xs text-slate-400 mt-1">Clique em "Nova Transação" para começar</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-left">
                <th className="px-5 py-3 font-semibold">Data</th>
                <th className="px-5 py-3 font-semibold">Descrição</th>
                <th className="px-5 py-3 font-semibold">Categoria</th>
                <th className="px-5 py-3 font-semibold text-right">Valor</th>
                <th className="px-5 py-3 font-semibold text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => (
                <tr key={t.id} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 text-slate-600">{new Date(t.date + 'T12:00:00').toLocaleDateString('pt-BR')}</td>
                  <td className="px-5 py-3 font-medium text-slate-800">{t.description}</td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-1 rounded-full text-xs font-medium" style={{ backgroundColor: CATEGORY_COLORS[t.category] + '22', color: CATEGORY_COLORS[t.category] }}>
                      {t.category}
                    </span>
                  </td>
                  <td className={`px-5 py-3 text-right font-bold ${t.type === 'receita' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {t.type === 'receita' ? '+' : 'â'} R$ {t.amount.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <button onClick={() => deleteTransaction(t.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                      <i className="fas fa-trash text-xs"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ExpensesPage;

