
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, NavLink, useNavigate } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import SalesPage from './pages/SalesPage';
import ProductsPage from './pages/ProductsPage';
import CustomersPage from './pages/CustomersPage';
import ExpensesPage from './pages/ExpensesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import AICopilot from './components/AICopilot';
import { getOrders, getCustomers, getProducts } from './src/services/store';
import { getStoreSettings } from './src/services/api';
import AuthGate from './src/components/AuthGate';

const SidebarLink: React.FC<{
  to: string;
  icon: string;
  label: string;
  isSidebarOpen: boolean;
}> = ({ to, icon, label, isSidebarOpen }) => (
  <NavLink
    to={to}
    title={!isSidebarOpen ? label : undefined}
    className={({ isActive }) => `
      flex items-center py-3 rounded-xl transition-all duration-200 group
      ${isSidebarOpen ? 'gap-3 px-4 justify-start' : 'justify-center px-0'}
      ${isActive
        ? 'bg-pink-600 text-white shadow-lg shadow-pink-200'
        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'}
    `}
  >
    <i className={`fas ${icon} text-lg w-6 text-center shrink-0`}></i>
    {isSidebarOpen && (
      <span className="font-medium truncate">{label}</span>
    )}
  </NavLink>
);

const AppContent: React.FC = () => {
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [themeColor, setThemeColor] = useState(localStorage.getItem('kd_theme_color') || '#db2777');
  const [storeName, setStoreName] = useState(localStorage.getItem('kd_store_name') || 'KD Cosméticos');
  const [ownerName, setOwnerName] = useState(localStorage.getItem('kd_owner_name') || 'Vendedor');
  const [ownerPhoto, setOwnerPhoto] = useState(localStorage.getItem('kd_owner_photo') || '');
  const [globalSearch, setGlobalSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    getStoreSettings().then((settings) => { if (!active || !settings || !(settings.store_name || settings.owner_name || settings.owner_photo || settings.phone || settings.address)) return; setStoreName(settings.store_name || "KD Cosméticos"); setOwnerName(settings.owner_name || "Vendedor"); setOwnerPhoto(settings.owner_photo || ""); if (settings.theme_color) setThemeColor(settings.theme_color); }).catch((error) => console.error("Erro ao carregar perfil do Turso:", error));
    const syncProfile = () => {
      setStoreName(localStorage.getItem('kd_store_name') || 'KD Cosméticos');
      setOwnerName(localStorage.getItem('kd_owner_name') || 'Vendedor');
      setOwnerPhoto(localStorage.getItem('kd_owner_photo') || '');
    };

    window.addEventListener('kd-store-updated', syncProfile);
    return () => window.removeEventListener('kd-store-updated', syncProfile);
  }, []);

  useEffect(() => {
    const styleId = 'dynamic-theme-style';
    let styleElement = document.getElementById(styleId);

    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }

    styleElement.innerHTML = `
      :root {
        --kd-primary: ${themeColor};
        --kd-primary-dark: ${themeColor}ee;
        --kd-primary-light: ${themeColor}22;
      }
      .bg-pink-600 { background-color: var(--kd-primary) !important; }
      .text-pink-600 { color: var(--kd-primary) !important; }
      .border-pink-600 { border-color: var(--kd-primary) !important; }
      .hover\\:bg-pink-700:hover { background-color: var(--kd-primary-dark) !important; }
      .bg-pink-50 { background-color: var(--kd-primary-light) !important; }
      .bg-pink-100 { background-color: var(--kd-primary-light) !important; }
      .text-pink-700 { color: var(--kd-primary-dark) !important; }
      .shadow-pink-100 { --tw-shadow-color: var(--kd-primary-light) !important; }
      .shadow-pink-200 { --tw-shadow-color: var(--kd-primary-light) !important; }
      .focus\\:ring-pink-500:focus { --tw-ring-color: var(--kd-primary) !important; }
      .selection\\:bg-pink-500 *::selection { background-color: var(--kd-primary) !important; }
      .border-l-pink-500 { border-left-color: var(--kd-primary) !important; }
      .from-pink-600 { --tw-gradient-from: var(--kd-primary) !important; --tw-gradient-to: rgb(219 39 119 / 0) !important; --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important; }
    `;

    localStorage.setItem('kd_theme_color', themeColor);
  }, [themeColor]);

  const orders = getOrders();
  const customers = getCustomers();
  const products = getProducts();

  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const totalStock = products.reduce((s, p) => s + p.stock, 0);

  const context = {
    metrics: [
      { label: 'Faturamento KD', value: `R$ ${totalRevenue.toFixed(2)}`, trend: 0, icon: 'fa-dollar-sign', color: 'bg-pink-500' },
      { label: 'Clientes Fiéis', value: String(customers.length), trend: 0, icon: 'fa-heart', color: 'bg-purple-500' },
      { label: 'Vendas Realizadas', value: String(orders.length), trend: 0, icon: 'fa-shopping-bag', color: 'bg-emerald-500' },
      { label: 'Estoque Total', value: `${totalStock} itens`, trend: 0, icon: 'fa-box', color: 'bg-orange-500' },
    ],
    chartData: []
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside
        className={`
          ${isSidebarOpen ? 'w-64' : 'w-20'}
          bg-white border-r border-slate-200 flex flex-col
          transition-all duration-300 fixed h-full z-40
        `}
      >
        <div className="p-4 flex flex-col gap-3">
          <div className={`flex items-center ${isSidebarOpen ? 'gap-3' : 'justify-center'}`}>

            {isSidebarOpen && (
              <span className="text-xl font-bold tracking-tight text-slate-800 truncate">
                {storeName}
              </span>
            )}
          </div>

          <button
            onClick={() => setSidebarOpen(!isSidebarOpen)}
            title={isSidebarOpen ? 'Recolher menu' : 'Expandir menu'}
            className={`w-full h-9 flex items-center rounded-lg hover:bg-slate-100 text-slate-600 transition-colors ${
              isSidebarOpen ? 'justify-start px-3' : 'justify-center'
            }`}
          >
            <i className={`fas ${isSidebarOpen ? 'fa-angle-double-left' : 'fa-angle-double-right'}`}></i>

            {isSidebarOpen && (
              <span className="ml-2 text-sm font-medium">Recolher menu</span>
            )}
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden">
          <SidebarLink to="/" icon="fa-th-large" label="Painel" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/vendas" icon="fa-shopping-cart" label="Vendas (PDV)" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/produtos" icon="fa-box" label="Produtos" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/estoque" icon="fa-warehouse" label="Estoque" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/clientes" icon="fa-users" label="Clientes" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/relatorios" icon="fa-file-invoice-dollar" label="Finanças" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/analytics" icon="fa-chart-pie" label="Análises" isSidebarOpen={isSidebarOpen} />
          <SidebarLink to="/settings" icon="fa-cog" label="Configurações" isSidebarOpen={isSidebarOpen} />
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button
            onClick={() => navigate('/settings')}
            title="Alterar nome do vendedor em Configurações"
            className={`w-full flex items-center gap-3 rounded-xl hover:bg-slate-50 transition-colors text-left ${
              isSidebarOpen ? 'p-2' : 'justify-center p-2'
            }`}
          >
            {ownerPhoto ? (
              <img
                src={ownerPhoto}
                alt={ownerName}
                className="w-10 h-10 rounded-full object-cover border border-pink-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center font-bold border border-pink-200 shrink-0">
                {ownerName.charAt(0).toUpperCase()}
              </div>
            )}

            {isSidebarOpen && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold truncate text-slate-800">{ownerName}</p>
                <p className="text-xs text-slate-500 truncate">Vendedor</p>
              </div>
            )}
          </button>
        </div>
      </aside>

      <main className={`flex-1 min-w-0 transition-all duration-300 ${
        isSidebarOpen ? 'ml-64' : 'ml-20'
      }`}>
        <div className="p-8 pb-24">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/vendas" element={<SalesPage />} />
            <Route path="/produtos" element={<ProductsPage />} />
            <Route path="/estoque" element={<ProductsPage />} />
            <Route path="/clientes" element={<CustomersPage />} />
            <Route path="/relatorios" element={<ExpensesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route
              path="/settings"
              element={<SettingsPage onThemeChange={setThemeColor} currentTheme={themeColor} />}
            />
            <Route
              path="*"
              element={
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-slate-500">
                  <i className="fas fa-tools text-6xl mb-4 text-slate-200"></i>
                  <h2 className="text-2xl font-bold text-slate-800">Seção em Construção</h2>
                  <p className="mt-2">Estamos construindo algo incrível para a KD Cosméticos!</p>
                  <NavLink to="/" className="mt-6 px-6 py-2 bg-pink-600 text-white rounded-lg hover:bg-pink-700">
                    Voltar ao Painel
                  </NavLink>
                </div>
              }
            />
          </Routes>
        </div>
      </main>

      <AICopilot context={context} />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <AuthGate>
        <AppContent />
      </AuthGate>
    </HashRouter>
  );
};

export default App;





