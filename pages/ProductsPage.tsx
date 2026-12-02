import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct as deleteProductApi,
} from '../src/services/api';

import type { StoreProduct } from '../src/services/store';

const CATEGORIES = [
  'Maquiagem',
  'Skin Care',
  'Fragrâncias',
  'Cabelos',
  'Acessórios',
  'Outros',
];

type TursoProduct = {
  id: number | string;
  sku: string;
  name: string;
  category: string;
  cost_price: number;
  sale_price: number;
  price: number;
  stock: number;
  image?: string | null;
  description?: string | null;
  created_at?: string | null;
};

const ProductsPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab: 'produtos' | 'estoque' =
    location.pathname === '/estoque' ? 'estoque' : 'produtos';

  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: '',
    category: 'Maquiagem',
    costPrice: '',
    salePrice: '',
    stock: '',
    image: '',
    description: '',
  });

  // =====================================================
  // CARREGAR PRODUTOS DO TURSO
  // =====================================================

  const loadProducts = async () => {
    try {
      setLoading(true);

      const rows = (await getProducts(500)) as unknown as TursoProduct[];

      const mapped: StoreProduct[] = rows.map((p) => ({
        id: String(p.id),
        sku: String(p.sku ?? ''),
        name: String(p.name ?? ''),
        category: String(p.category ?? 'Outros'),
        costPrice: Number(p.cost_price ?? 0),
        salePrice: Number(p.sale_price ?? p.price ?? 0),
        stock: Number(p.stock ?? 0),
        image: p.image ?? undefined,
        description: p.description ?? undefined,
        createdAt:
          p.created_at ??
          new Date().toISOString().split('T')[0],
      }));

      setProducts(mapped);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      setStatus('Erro ao carregar produtos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = new URLSearchParams(location.search).get('q') ?? '';
    if (q) {
      setSearch(q);
    }
  }, [location.search]);

  useEffect(() => {
    loadProducts();
  }, []);

  // =====================================================
  // FORMULÁRIO
  // =====================================================

  const resetForm = () => {
    setForm({
      name: '',
      category: 'Maquiagem',
      costPrice: '',
      salePrice: '',
      stock: '',
      image: '',
      description: '',
    });

    setEditingId(null);
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({
          ...prev,
          image: reader.result as string,
        }));
      }
    };

    reader.readAsDataURL(file);
  };

  // =====================================================
  // SALVAR PRODUTO
  // =====================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim() || !form.salePrice) {
      return;
    }

    try {
      const costPrice = parseFloat(form.costPrice) || 0;
      const salePrice = parseFloat(form.salePrice) || 0;
      const stock = parseInt(form.stock, 10) || 0;

      if (editingId) {
        await updateProduct(Number(editingId), {
          name: form.name.trim(),
          category: form.category,
          cost_price: costPrice,
          sale_price: salePrice,
          price: salePrice,
          stock,
          image: form.image.trim() || null,
          description: form.description.trim() || null,
        });

        setStatus('Produto atualizado com sucesso!');
      } else {
        await createProduct({
          sku: `KD-${Date.now()}`,
          name: form.name.trim(),
          category: form.category,
          cost_price: costPrice,
          sale_price: salePrice,
          stock,
          image: form.image.trim() || null,
          description: form.description.trim() || null,
        });

        setStatus('Produto cadastrado com sucesso!');
      }

      await loadProducts();

      resetForm();
      setShowForm(false);

      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      setStatus('Erro ao salvar produto.');
    }
  };

  // =====================================================
  // EDITAR
  // =====================================================

  const startEdit = (product: StoreProduct) => {
    setForm({
      name: product.name,
      category: product.category,
      costPrice: product.costPrice
        ? String(product.costPrice)
        : '',
      salePrice: String(product.salePrice),
      stock: String(product.stock),
      image: product.image || '',
      description: product.description || '',
    });

    setEditingId(product.id);
    setShowForm(true);
  };

  // =====================================================
  // AJUSTAR ESTOQUE
  // =====================================================

  const adjustStock = async (
    id: string,
    delta: number
  ) => {
    try {
      const product = products.find(
        (p) => p.id === id
      );

      if (!product) return;

      const newStock = Math.max(
        0,
        product.stock + delta
      );

      await updateProduct(Number(id), {
        stock: newStock,
      });

      await loadProducts();
    } catch (error) {
      console.error('Erro ao ajustar estoque:', error);
      setStatus('Erro ao atualizar estoque.');
    }
  };

  // =====================================================
  // EXCLUIR
  // =====================================================

  const deleteProduct = async (id: string) => {
    const confirmed = window.confirm(
      'Deseja realmente excluir este produto?'
    );

    if (!confirmed) return;

    try {
      await deleteProductApi(Number(id));

      await loadProducts();

      setStatus('Produto excluído com sucesso!');

      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Erro ao excluir produto:', error);
      setStatus('Erro ao excluir produto.');
    }
  };

  // =====================================================
  // FILTROS
  // =====================================================

  const filtered = products.filter((p) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      p.name.toLowerCase().includes(searchText) ||
      p.category.toLowerCase().includes(searchText);

    const matchesCat =
      categoryFilter === 'Todas' ||
      p.category === categoryFilter;

    const matchesStock =
      activeTab !== 'estoque' ||
      stockFilter === 'all' ||
      (stockFilter === 'low' && p.stock > 0 && p.stock <= 5) ||
      (stockFilter === 'out' && p.stock === 0);

    return matchesSearch && matchesCat && matchesStock;
  });

  // =====================================================
  const visibleProducts = activeTab === 'estoque'
    ? [...filtered].sort((a, b) => {
        const byName = a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
        if (byName !== 0) return byName;
        return (a.sku ?? '').localeCompare(b.sku ?? '', 'pt-BR', { numeric: true, sensitivity: 'base' });
      })
    : filtered;

  // RESUMOS
  // =====================================================

  const totalItems = products.reduce(
    (sum, p) => sum + p.stock,
    0
  );

  const totalCostValue = products.reduce(
    (sum, p) => sum + p.costPrice * p.stock,
    0
  );

  const totalSaleValue = products.reduce(
    (sum, p) => sum + p.salePrice * p.stock,
    0
  );

  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= 5
  ).length;

  const outOfStockCount = products.filter(
    (p) => p.stock === 0
  ).length;

  const activeCategoriesCount = new Set(
    products.map((p) => p.category).filter(Boolean)
  ).size;

  const productsWithSale = products.filter((p) => p.salePrice > 0);
  const avgMargin =
    productsWithSale.length > 0
      ? productsWithSale.reduce(
          (sum, p) =>
            sum + ((p.salePrice - p.costPrice) / p.salePrice) * 100,
          0
        ) / productsWithSale.length
      : 0;

  const previewCost =
    parseFloat(form.costPrice) || 0;

  const previewSale =
    parseFloat(form.salePrice) || 0;

  const previewProfit =
    previewSale - previewCost;

  const previewMargin =
    previewSale > 0
      ? (previewProfit / previewSale) * 100
      : 0;

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            {activeTab === 'estoque' ? 'Controle de Estoque' : 'Produtos'}
          </h1>

          <p className="text-slate-500 mt-1">
            {activeTab === 'estoque'
              ? 'Ajuste quantidades em estoque e acompanhe o valor em custo'
              : 'Cadastre produtos reais com preço de custo, venda e categoria'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => navigate('/produtos')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${
                activeTab === 'produtos'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <i className="fas fa-box"></i>
              Produtos
            </button>
            <button
              type="button"
              onClick={() => navigate('/estoque')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${
                activeTab === 'estoque'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <i className="fas fa-warehouse"></i>
              Estoque
            </button>
          </div>

          <button
            onClick={() => {
              if (showForm) {
                resetForm();
                setShowForm(false);
              } else {
                resetForm();
                setShowForm(true);
              }
            }}
            className="px-4 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i
              className={`fas ${
                showForm ? 'fa-times' : 'fa-plus'
              }`}
            ></i>

            {showForm
              ? 'Cancelar'
              : 'Cadastrar Produto'}
          </button>
        </div>
      </div>

      {/* Status */}
      {status && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
          <i className="fas fa-check-circle"></i>
          {status}
        </div>
      )}

      {/* Summary Cards */}
      {activeTab === 'produtos' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-pink-100 rounded-xl flex items-center justify-center text-pink-600">
                <i className="fas fa-tags"></i>
              </div>
              <span className="text-sm text-slate-500">Produtos Cadastrados</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">{products.length}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600">
                <i className="fas fa-layer-group"></i>
              </div>
              <span className="text-sm text-slate-500">Categorias Ativas</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">{activeCategoriesCount}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                <i className="fas fa-percentage"></i>
              </div>
              <span className="text-sm text-slate-500">Margem Média</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">{avgMargin.toFixed(1)}%</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                <i className="fas fa-chart-line"></i>
              </div>
              <span className="text-sm text-slate-500">Potencial de Venda</span>
            </div>
            <p className="text-2xl font-bold text-emerald-600">R$ {totalSaleValue.toFixed(2)}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
                <i className="fas fa-boxes"></i>
              </div>
              <span className="text-sm text-slate-500">Unidades em Estoque</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">{totalItems}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <span className="text-sm text-slate-500">Estoque Baixo (≤ 5)</span>
            </div>
            <p className="text-2xl font-bold text-amber-600">{lowStockCount}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600">
                <i className="fas fa-times-circle"></i>
              </div>
              <span className="text-sm text-slate-500">Sem Estoque (0)</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                <i className="fas fa-coins"></i>
              </div>
              <span className="text-sm text-slate-500">Valor em Custo</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">R$ {totalCostValue.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">

          <h2 className="text-lg font-bold text-slate-800 mb-4">
            <i className="fas fa-box-open mr-2 text-pink-500"></i>

            {editingId
              ? 'Editar Produto'
              : 'Novo Produto'}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome do Produto *
              </label>

              <input
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
                required
                placeholder="Ex: Batom Matte Velvet"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Categoria
              </label>

              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value,
                  })
                }
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              >
                {form.category && !CATEGORIES.includes(form.category) && (
                  <option value={form.category}>
                    {form.category}
                  </option>
                )}
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preço de Custo (R$)
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                value={form.costPrice}
                onChange={(e) =>
                  setForm({
                    ...form,
                    costPrice: e.target.value,
                  })
                }
                placeholder="0,00"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Preço de Venda (R$) *
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.salePrice}
                onChange={(e) =>
                  setForm({
                    ...form,
                    salePrice: e.target.value,
                  })
                }
                placeholder="0,00"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Quantidade em Estoque *
              </label>

              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) =>
                  setForm({
                    ...form,
                    stock: e.target.value,
                  })
                }
                placeholder="0"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            {previewSale > 0 && (
              <div className="md:col-span-3 bg-slate-50 rounded-xl px-4 py-3 flex flex-wrap gap-6 text-sm">

                <span>
                  Lucro por unidade:{' '}

                  <strong
                    className={
                      previewProfit >= 0
                        ? 'text-emerald-600'
                        : 'text-red-500'
                    }
                  >
                    R$ {previewProfit.toFixed(2)}
                  </strong>
                </span>

                <span>
                  Margem:{' '}

                  <strong
                    className={
                      previewMargin >= 0
                        ? 'text-emerald-600'
                        : 'text-red-500'
                    }
                  >
                    {previewMargin.toFixed(1)}%
                  </strong>
                </span>

              </div>
            )}

            <div className="md:col-span-2">

              <label className="block text-sm font-medium text-slate-700 mb-1">
                Foto do Produto (Arquivo ou URL)
              </label>

              <div className="flex flex-wrap gap-2 items-center">

                <label className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium cursor-pointer transition-colors">

                  <i className="fas fa-camera mr-2"></i>
                  Escolher Foto

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                </label>

                <input
                  value={
                    form.image.startsWith('data:')
                      ? ''
                      : form.image
                  }
                  onChange={(e) =>
                    setForm({
                      ...form,
                      image: e.target.value,
                    })
                  }
                  placeholder="Ou cole a URL da imagem..."
                  className="flex-1 min-w-[200px] px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
                />

                {form.image && (
                  <img
                    src={form.image}
                    alt="Preview"
                    className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                  />
                )}

              </div>
            </div>

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-1">
                Descrição
              </label>

              <input
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value,
                  })
                }
                placeholder="Detalhes opcionais"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />

            </div>

            <div className="md:col-span-3 flex justify-end">

              <button
                type="submit"
                className="px-6 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2"
              >

                <i className="fas fa-save"></i>

                {editingId
                  ? 'Salvar Alterações'
                  : 'Salvar Produto'}

              </button>

            </div>

          </form>
        </div>
      )}

      {/* Busca */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex flex-wrap gap-3 items-center justify-between">

        <div className="relative flex-1 min-w-[220px]">

          <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>

          <input
            type="text"
            placeholder="Buscar produto por nome ou categoria..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
          />

        </div>

        <div className="flex flex-wrap gap-2">
          {activeTab === 'produtos' ? (
            ['Todas', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'bg-pink-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))
          ) : (
            [
              { id: 'all' as const, label: 'Todos os Itens' },
              { id: 'low' as const, label: 'Estoque Baixo (≤ 5)' },
              { id: 'out' as const, label: 'Esgotados (0)' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setStockFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  stockFilter === item.id
                    ? 'bg-pink-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Lista */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

        {loading ? (

          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <i className="fas fa-spinner fa-spin text-4xl mb-4"></i>
            <p className="text-sm font-medium">
              Carregando produtos...
            </p>
          </div>

        ) : filtered.length === 0 ? (

          <div className="flex flex-col items-center justify-center py-16 text-slate-400">

            <i className="fas fa-boxes text-5xl mb-4 text-slate-200"></i>

            <p className="text-sm font-medium">
              Nenhum produto cadastrado no estoque
            </p>

            <p className="text-xs text-slate-400 mt-1">
              Clique em "Cadastrar Produto" para adicionar seus itens reais
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead>
                <tr className="bg-slate-50 text-slate-500 text-left">
                  <th className="px-5 py-3 font-semibold">Produto</th>
                  <th className="px-5 py-3 font-semibold">Categoria</th>
                  {activeTab === 'produtos' ? (
                    <>
                      <th className="px-5 py-3 font-semibold text-right">Custo</th>
                      <th className="px-5 py-3 font-semibold text-right">Venda</th>
                      <th className="px-5 py-3 font-semibold text-right">Lucro / Margem</th>
                    </>
                  ) : (
                    <>
                      <th className="px-5 py-3 font-semibold text-center">Status</th>
                      <th className="px-5 py-3 font-semibold text-center">Quantidade / Ajuste</th>
                      <th className="px-5 py-3 font-semibold text-right">Valor em Custo</th>
                    </>
                  )}
                  <th className="px-5 py-3 font-semibold text-center">Ações</th>
                </tr>
              </thead>

              <tbody>
                {visibleProducts.map((product) => {
                  const profit = product.salePrice - product.costPrice;
                  const margin =
                    product.salePrice > 0 ? (profit / product.salePrice) * 100 : 0;
                  const stockTotalCost = product.costPrice * product.stock;

                  return (
                    <tr
                      key={product.id}
                      className="border-t border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-pink-50 text-pink-500 flex items-center justify-center">
                              <i className="fas fa-box"></i>
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-slate-800">{product.name}</p>
                            {product.description && (
                              <p className="text-xs text-slate-400 truncate max-w-[200px]">
                                {product.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                          {product.category}
                        </span>
                      </td>

                      {activeTab === 'produtos' ? (
                        <>
                          <td className="px-5 py-3 text-right text-slate-600">
                            R$ {product.costPrice.toFixed(2)}
                          </td>

                          <td className="px-5 py-3 text-right font-bold text-slate-800">
                            R$ {product.salePrice.toFixed(2)}
                          </td>

                          <td
                            className={`px-5 py-3 text-right font-semibold ${
                              profit >= 0 ? 'text-emerald-600' : 'text-red-500'
                            }`}
                          >
                            R$ {profit.toFixed(2)}{' '}
                            <span className="text-xs text-slate-400 font-normal">
                              ({margin.toFixed(0)}%)
                            </span>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-5 py-3 text-center">
                            {product.stock === 0 ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                                Esgotado
                              </span>
                            ) : product.stock <= 5 ? (
                              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                                Estoque baixo
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                                Em dia
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => adjustStock(product.id, -1)}
                                className="w-7 h-7 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold"
                              >
                                −
                              </button>

                              <span
                                className={`font-bold w-8 text-center ${
                                  product.stock === 0 ? 'text-red-500' : 'text-slate-800'
                                }`}
                              >
                                {product.stock}
                              </span>

                              <button
                                onClick={() => adjustStock(product.id, 1)}
                                className="w-7 h-7 rounded bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold"
                              >
                                +
                              </button>
                            </div>
                          </td>

                          <td className="px-5 py-3 text-right font-semibold text-slate-700">
                            R$ {stockTotalCost.toFixed(2)}
                          </td>
                        </>
                      )}

                      <td className="px-5 py-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            onClick={() => startEdit(product)}
                            className="text-slate-400 hover:text-blue-600"
                            title="Editar"
                          >
                            <i className="fas fa-edit text-xs"></i>
                          </button>

                          {activeTab === 'produtos' && (
                            <button
                              onClick={() => deleteProduct(product.id)}
                              className="text-slate-400 hover:text-red-500"
                              title="Excluir"
                            >
                              <i className="fas fa-trash text-xs"></i>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
};

export default ProductsPage;