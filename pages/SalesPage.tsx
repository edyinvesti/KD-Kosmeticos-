import React, { useState, useEffect, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { useNavigate } from 'react-router-dom';
import { getProducts, getClients, createSale } from '../src/services/api';
import { cacheProducts, cacheCustomers, getOfflineProducts, getOfflineCustomers } from '../src/services/offline-db';

interface CartItem {
  id: string;
  name: string;
  price: number;
  costPrice: number;
  quantity: number;
  maxStock: number;
  image?: string;
}

const SalesPage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchProduct, setSearchProduct] = useState('');
  const [searchClient, setSearchClient] = useState('');
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'semanal' | 'mensal'>('pix');
  const [discount, setDiscount] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<any | null>(null);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const normalizeProducts = (productRows: any[]) =>
    productRows.map(p => ({
      ...p,
      id: Number(p.id),
      name: String(p.name ?? ''),
      category: String(p.category ?? 'Outros'),
      salePrice: Number(p.sale_price ?? p.price ?? 0),
      costPrice: Number(p.cost_price ?? 0),
      stock: Number(p.stock ?? 0),
      image: p.image ?? undefined,
    }));

  const refreshProducts = async () => {
    const productRows = await getProducts(500);
    const normalizedProducts = normalizeProducts(productRows as any[]);
    setProducts(normalizedProducts);
    try {
      await cacheProducts(normalizedProducts);
    } catch (cacheError) {
      console.warn('Erro ao salvar cache local:', cacheError);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [productRows, clientRows] = await Promise.all([getProducts(500), getClients(500)]);

        const normalizedProducts = normalizeProducts(productRows as any[]);

        const normalizedClients = (clientRows as any[]).map(c => ({
          ...c,
          id: Number(c.id),
          name: String(c.name ?? ''),
        }));

        setProducts(normalizedProducts);
        setCustomers(normalizedClients);

        try {
          await Promise.all([cacheProducts(normalizedProducts), cacheCustomers(normalizedClients)]);
        } catch (cacheError) {
          console.warn('Erro ao salvar cache local:', cacheError);
        }
      } catch (error) {
        console.error('Erro ao carregar dados da venda:', error);
        getOfflineProducts().then(offlineProducts => getOfflineCustomers().then(offlineCustomers => { setProducts(offlineProducts as any[]); setCustomers(offlineCustomers as any[]); setStatus(offlineProducts.length || offlineCustomers.length ? 'Sem conexão: usando dados salvos neste aparelho.' : 'Sem conexão e sem dados salvos neste aparelho.'); })).catch(offlineError => { console.error('Erro ao acessar cache local:', offlineError); setStatus('Não foi possível carregar produtos e clientes.'); });
      }
    };

    loadData();
  }, []);

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchProduct.toLowerCase()) ||
    p.category.toLowerCase().includes(searchProduct.toLowerCase())
  );

  const filteredClients = searchClient.trim()
    ? customers.filter(c =>
        c.name.toLowerCase().includes(searchClient.toLowerCase()) ||
        c.phone.includes(searchClient)
      )
    : [];

  const addToCart = (product: any) => {
    if (product.stock <= 0) return;
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.salePrice,
          costPrice: product.costPrice,
          quantity: 1,
          maxStock: product.stock,
          image: product.image,
        },
      ];
    });
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = Math.max(subtotal - discount, 0);

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.id !== id) return item;
          const nextQty = Math.min(item.maxStock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter(item => item.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startSignature = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const drawSignature = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endSignature = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      setSignatureDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDataUrl(null);
  };

  const clearCart = () => {
    setCart([]);
    setDiscount(0);
    setSelectedClient(null);
    setSearchClient('');
    clearSignature();
  };

  const generateReceiptPdf = (data: any) => {
    const doc = new jsPDF();
    let y = 20;
    doc.setFontSize(18);
    doc.text('KD COSMETICOS', 20, y);
    y += 12;
    doc.setFontSize(12);
    doc.text('COMPROVANTE DE VENDA #' + data.id, 20, y);
    y += 9;
    doc.setFontSize(10);
    doc.text('Data: ' + new Date(data.date).toLocaleString('pt-BR'), 20, y);
    y += 7;
    doc.text('Cliente: ' + String(data.client?.name || 'Cliente'), 20, y);
    y += 7;
    doc.text('Telefone: ' + String(data.client?.phone || 'Nao informado'), 20, y);
    y += 12;
    doc.text('PRODUTO', 20, y);
    doc.text('QTD', 125, y);
    doc.text('TOTAL', 155, y);
    y += 7;
    data.items.forEach((item: any) => { if (y > 270) { doc.addPage(); y = 20; } const name = doc.splitTextToSize(String(item.name), 95); doc.text(name, 20, y); doc.text(String(item.quantity), 125, y); doc.text('R$ ' + (item.price * item.quantity).toFixed(2), 155, y); y += Math.max(7, name.length * 5); });
    y += 5;
    doc.line(20, y, 190, y);
    y += 9;
    doc.text('Subtotal: R$ ' + Number(data.subtotal).toFixed(2), 130, y);
    y += 7;
    doc.text('Desconto: R$ ' + Number(data.discount).toFixed(2), 130, y);
    y += 8;
    doc.setFontSize(13);
    doc.text('TOTAL: R$ ' + Number(data.total).toFixed(2), 130, y);
    y += 12;
    doc.setFontSize(10);
    doc.text('Pagamento: ' + String(data.paymentMethod).toUpperCase(), 20, y);
    if (data.signature) {
      if (y > 225) { doc.addPage(); y = 20; }
      y += 14;
      doc.addImage(data.signature, 'PNG', 20, y, 70, 26);
      y += 28;
      doc.line(20, y, 100, y);
      y += 5;
      doc.setFontSize(9);
      doc.text('Assinatura do Cliente: ' + String(data.client?.name || 'Cliente'), 20, y);
    }
    return { doc, fileName: 'comprovante-KD-' + data.id + '.pdf' };
  };

  const downloadReceipt = () => {
    if (!receipt) return;
    const pdf = generateReceiptPdf(receipt);
    pdf.doc.save(pdf.fileName);
  };

  const shareReceipt = async () => {
    if (!receipt) return;
    const pdf = generateReceiptPdf(receipt);
    pdf.doc.save(pdf.fileName);
    setStatus('PDF baixado! Agora anexe o arquivo em uma conversa do WhatsApp ou em outro aplicativo.');
  };

  const openWhatsApp = async () => {
    if (!receipt) return;
    const pdf = generateReceiptPdf(receipt);
    const itemsSummary = receipt.items
      .map((item: any) => `- ${item.quantity}x ${item.name} (R$ ${(item.price * item.quantity).toFixed(2)})`)
      .join('\n');
    const signedNote = receipt.signature ? '\nComprovante assinado pelo cliente.' : '';
    const message =
      `Olá, ${receipt.client?.name || 'Cliente'}! Segue o comprovante da sua compra na KD Kosméticos (Venda #${receipt.id}):\n` +
      `${itemsSummary}\n` +
      `Total: R$ ${Number(receipt.total).toFixed(2)} (${String(receipt.paymentMethod).toUpperCase()})${signedNote}`;

    // No celular/tablet, tenta compartilhar o PDF diretamente para o WhatsApp sem download manual
    try {
      const pdfBlob = pdf.doc.output('blob');
      const pdfFile = new File([pdfBlob], pdf.fileName, { type: 'application/pdf' });
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Comprovante KD Kosméticos #${receipt.id}`,
          text: message,
          files: [pdfFile],
        });
        return;
      }
    } catch (shareError: any) {
      if (shareError?.name === 'AbortError') return;
      console.warn('Compartilhamento nativo indisponível, usando fallback:', shareError);
    }

    // Fallback para computador: baixa o PDF e abre o WhatsApp Web
    let phone = String(receipt.client?.phone || '').replace(/\D/g, '');
    if (!phone) { setStatus('Este cliente não possui telefone cadastrado.'); return; }
    if (!phone.startsWith('55')) phone = '55' + phone;
    pdf.doc.save(pdf.fileName);
    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(message + '\nVou anexar o PDF nesta conversa.'), '_blank');
  };

  const previewReceipt = () => {
    if (!selectedClient) { setStatus('Selecione um cliente para pré-visualizar o comprovante.'); return; }
    if (cart.length === 0) { setStatus('Adicione um produto ao carrinho para gerar a prévia.'); return; }
    setStatus(null);
    setReceipt({ id: 'TESTE', client: { ...selectedClient }, items: cart.map(item => ({ ...item })), subtotal, discount, total, paymentMethod, signature: signatureDataUrl, date: new Date(), preview: true });
  };

  const handleFinalizeSale = async () => {
    if (cart.length === 0) return;
    if (!selectedClient) {
      setStatus('Selecione um cliente para finalizar a venda.');
      return;
    }

    const saleClient = { ...selectedClient };
    const saleItems = cart.map(item => ({ ...item }));
    const saleSubtotal = subtotal;
    const saleDiscount = discount;
    const saleTotal = total;
    const salePayment = paymentMethod;
    const saleSignature = signatureDataUrl;

    try {
      const savedSale: any = await createSale({
        client_id: Number(selectedClient.id),
        items: cart.map(i => ({
          product_id: Number(i.id),
          product_name: i.name,
          quantity: i.quantity,
          price: i.price,
          cost_price: i.costPrice,
        })),
        discount,
        payment_method: paymentMethod,
      });

      setProducts(prev =>
        prev.map(product => {
          const sold = saleItems.find(item => Number(item.id) === Number(product.id));
          if (!sold) return product;
          return { ...product, stock: Math.max(0, Number(product.stock) - sold.quantity) };
        })
      );

      setReceipt({
        id: savedSale?.id ?? 'OK',
        client: saleClient,
        items: saleItems,
        subtotal: saleSubtotal,
        discount: saleDiscount,
        total: saleTotal,
        paymentMethod: salePayment,
        signature: saleSignature,
        date: new Date(),
        preview: false,
      });
      clearCart();
      setStatus('Venda concluída! Venda registrada com sucesso. Estoque atualizado e lançamento financeiro realizado.');
      setTimeout(() => setStatus(null), 4000);

      try {
        await refreshProducts();
      } catch (refreshError) {
        console.warn('Erro ao recarregar produtos após a venda:', refreshError);
      }
    } catch (error) {
      console.error('Erro ao finalizar venda:', error);
      setStatus(error instanceof Error ? error.message : 'Erro ao finalizar venda.');
    }
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Vendas (PDV)</h1>
          <p className="text-slate-500 mt-1">Ponto de venda - KD Kosméticos</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/produtos')}
            className="px-4 py-2 text-sm font-medium text-pink-600 bg-pink-50 rounded-lg hover:bg-pink-100 transition-colors"
          >
            <i className="fas fa-boxes mr-2"></i>Gerenciar Estoque
          </button>
          <button
            onClick={clearCart}
            className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <i className="fas fa-redo mr-2"></i>Nova Venda
          </button>
        </div>
      </div>

      {status && (<div className={`border px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 ${status.toLowerCase().includes("erro") || status.toLowerCase().includes("não foi possível") ? "bg-red-50 border-red-200 text-red-700" : status.toLowerCase().includes("estoque insuficiente") || status.toLowerCase().includes("selecione um cliente") || status.toLowerCase().includes("nenhum produto") ? "bg-amber-50 border-amber-200 text-amber-700" : status.toLowerCase().includes("sucesso") || status.toLowerCase().includes("concluída") ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-blue-50 border-blue-200 text-blue-700"}`}><i className={`fas ${status.toLowerCase().includes("erro") || status.toLowerCase().includes("não foi possível") ? "fa-times-circle" : status.toLowerCase().includes("estoque insuficiente") || status.toLowerCase().includes("selecione um cliente") || status.toLowerCase().includes("nenhum produto") ? "fa-exclamation-triangle" : status.toLowerCase().includes("sucesso") || status.toLowerCase().includes("concluída") ? "fa-check-circle" : "fa-info-circle"}`}></i>{status}</div>)}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 2xl:gap-8 items-start">
        {/* Product Catalog */}
        <div className="xl:col-span-2 min-w-0 space-y-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <div className="relative">
              <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input
                type="text"
                placeholder="Buscar produto por nome ou categoria..."
                value={searchProduct}
                onChange={e => setSearchProduct(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Catálogo de Produtos</h2>
            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <i className="fas fa-box-open text-5xl mb-4 text-slate-200"></i>
                <p className="text-sm font-medium">Nenhum produto cadastrado</p>
                <p className="text-xs text-slate-400 mt-1">Cadastre produtos no Estoque para começar a vender</p>
                <button
                  onClick={() => navigate('/produtos')}
                  className="mt-4 px-5 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-plus"></i>Cadastrar Produto
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 2xl:gap-5">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={product.stock <= 0}
                    className={`text-left rounded-xl border p-3 transition-all flex flex-col justify-between ${
                      product.stock > 0
                        ? 'border-slate-200 hover:border-pink-400 hover:shadow-md bg-white'
                        : 'border-slate-100 bg-slate-50 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-32 object-cover rounded-lg mb-3" />
                      ) : (
                        <div className="w-full h-32 bg-pink-50 rounded-lg mb-3 flex items-center justify-center text-pink-400">
                          <i className="fas fa-box text-3xl"></i>
                        </div>
                      )}
                      <p className="text-sm font-bold text-slate-800 truncate">{product.name}</p>
                      <p className="text-xs text-slate-500">{product.category}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-base font-bold text-pink-600">R$ {product.salePrice.toFixed(2)}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        product.stock > 0 ? 'bg-slate-100 text-slate-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {product.stock > 0 ? `Est: ${product.stock}` : 'Esgotado'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cart / Order Sidebar */}
        <div className="space-y-4 min-w-0">
          {/* Client Selection */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-3">
              <i className="fas fa-user mr-2 text-pink-500"></i>Cliente
            </h3>
            {selectedClient ? (
              <div className="flex items-center justify-between bg-pink-50 rounded-xl p-3">
                <div>
                  <span className="text-sm font-medium text-slate-800 block">{selectedClient.name}</span>
                  {selectedClient.phone && <span className="text-xs text-slate-500">{selectedClient.phone}</span>}
                </div>
                <button onClick={() => { setSelectedClient(null); setSearchClient(''); }} className="text-slate-400 hover:text-red-500">
                  <i className="fas fa-times"></i>
                </button>
              </div>
            ) : (
              <div className="relative">
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                <input
                  type="text"
                  placeholder={customers.length > 0 ? 'Buscar cliente cadastrado...' : 'Nenhum cliente cadastrado (avulso)'}
                  value={searchClient}
                  onChange={e => setSearchClient(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
                />
                {filteredClients.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                    {filteredClients.map(c => (
                      <button
                        key={c.id}
                        onClick={() => { setSelectedClient(c); setSearchClient(''); }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-pink-50 flex justify-between"
                      >
                        <span className="font-medium text-slate-800">{c.name}</span>
                        <span className="text-xs text-slate-400">{c.phone}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800">
                <i className="fas fa-shopping-cart mr-2 text-pink-500"></i>Carrinho
              </h3>
              {cart.length > 0 && (
                <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full font-semibold">
                  {cart.reduce((s, i) => s + i.quantity, 0)} itens
                </span>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                <i className="fas fa-shopping-basket text-3xl mb-3 text-slate-200"></i>
                <p className="text-sm">Carrinho vazio</p>
                <p className="text-xs text-slate-400 mt-1">Adicione produtos para iniciar</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {cart.map(item => (
                  <div key={item.id} className="flex items-center gap-3 p-2 rounded-xl bg-slate-50">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-pink-100 text-pink-500 flex items-center justify-center">
                        <i className="fas fa-box text-xs"></i>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">R$ {item.price.toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => updateQuantity(item.id, -1)} className="w-6 h-6 rounded-md bg-slate-200 text-slate-600 text-xs hover:bg-slate-300 flex items-center justify-center">-</button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="w-6 h-6 rounded-md bg-pink-100 text-pink-600 text-xs hover:bg-pink-200 flex items-center justify-center">+</button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500 text-xs ml-1">
                      <i className="fas fa-trash"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-3">
              <i className="fas fa-credit-card mr-2 text-pink-500"></i>Pagamento
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'pix' as const, label: 'PIX', icon: 'fa-bolt' },
                { key: 'semanal' as const, label: 'Semanal', icon: 'fa-calendar-week' },
                { key: 'mensal' as const, label: 'Mensal', icon: 'fa-calendar-alt' },
              ].map(pm => (
                <button
                  key={pm.key}
                  onClick={() => setPaymentMethod(pm.key)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl text-xs font-medium transition-all border ${
                    paymentMethod === pm.key
                      ? 'bg-pink-50 border-pink-300 text-pink-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <i className={`fas ${pm.icon} text-base`}></i>
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-3">
              <i className="fas fa-receipt mr-2 text-pink-500"></i>Resumo
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>R$ {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span>Desconto</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount || ''}
                  onChange={e => setDiscount(Number(e.target.value))}
                  placeholder="0,00"
                  className="w-24 text-right text-sm px-2 py-1 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
              <div className="border-t border-slate-100 pt-2 flex justify-between font-bold text-slate-800 text-base">
                <span>Total</span>
                <span className="text-pink-600">R$ {total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-slate-800">
                  <i className="fas fa-pen-nib mr-2 text-pink-500"></i>Assinatura do Cliente
                </span>
                {signatureDataUrl && (
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="text-xs font-medium text-pink-600 hover:text-pink-700"
                  >
                    Limpar
                  </button>
                )}
              </div>
              <div className="relative">
                <canvas
                  ref={signatureCanvasRef}
                  width={360}
                  height={140}
                  onPointerDown={startSignature}
                  onPointerMove={drawSignature}
                  onPointerUp={endSignature}
                  onPointerCancel={endSignature}
                  onPointerLeave={endSignature}
                  className="w-full h-32 bg-slate-50 border border-dashed border-slate-300 rounded-xl touch-none cursor-crosshair"
                />
                {!signatureDataUrl && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                    Assine aqui com o dedo ou mouse
                  </span>
                )}
              </div>
            </div>

            <button onClick={previewReceipt} disabled={cart.length === 0 || !selectedClient} className="w-full mt-4 py-3 rounded-xl font-semibold text-sm border border-pink-300 text-pink-700 hover:bg-pink-50 disabled:opacity-40 disabled:cursor-not-allowed">
              <i className="fas fa-file-pdf mr-2"></i>
              Pré-visualizar Comprovante
            </button>

            <button onClick={handleFinalizeSale}
              disabled={cart.length === 0}
              className={`w-full mt-4 py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 ${
                cart.length > 0
                  ? 'bg-pink-600 text-white hover:bg-pink-700 shadow-lg shadow-pink-200'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <i className="fas fa-check-circle"></i>
              Finalizar Venda
            </button>
          </div>
        </div>
      </div>
    {receipt && (
      <div className='fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-4'>
        <div className='my-auto w-full max-w-lg rounded-2xl bg-white p-4 sm:p-6 shadow-2xl'>
          <div className='mb-5 text-center'>
            <div className='mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600 text-2xl'><i className='fas fa-check'></i></div>
            <h2 className='text-2xl font-bold text-slate-800'>{receipt.preview ? 'Prévia do comprovante' : 'Venda finalizada!'}</h2>
            <p className='mt-1 text-sm text-slate-500'>{receipt.preview ? 'TESTE - não registrado no sistema' : 'Comprovante KD Cosméticos #' + receipt.id}</p>
          </div>
          <div className='mb-5 rounded-xl bg-slate-50 p-4'>
            <p className='text-sm text-slate-500'>Cliente</p>
            <p className='font-semibold text-slate-800'>{receipt.client?.name || 'Cliente'}</p>
            <div className='mt-3 flex justify-between text-sm'><span className='text-slate-500'>Pagamento</span><span className='font-medium'>{String(receipt.paymentMethod).toUpperCase()}</span></div>
            <div className='mt-3 flex justify-between border-t border-slate-200 pt-3'><span className='font-semibold text-slate-700'>Total da venda</span><span className='text-xl font-bold text-pink-600'>R$ {Number(receipt.total).toFixed(2)}</span></div>
            {receipt.signature && (
              <div className='mt-3 border-t border-slate-200 pt-3'>
                <p className='text-xs text-slate-500 mb-1'>Assinatura do cliente</p>
                <img src={receipt.signature} alt='Assinatura do cliente' className='h-20 w-full object-contain rounded-lg bg-white border border-slate-200 p-1' />
              </div>
            )}
          </div>
          <div className='space-y-3'>
            <button onClick={openWhatsApp} className='w-full rounded-xl bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700'><i className='fab fa-whatsapp mr-2'></i>Enviar pelo WhatsApp</button>
            <button onClick={downloadReceipt} className='w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white hover:bg-pink-700'><i className='fas fa-file-pdf mr-2'></i>Baixar comprovante PDF</button>
            <button onClick={() => setReceipt(null)} className='w-full py-2 text-sm font-medium text-slate-500 hover:text-slate-800'>Fechar</button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
};

export default SalesPage;

























