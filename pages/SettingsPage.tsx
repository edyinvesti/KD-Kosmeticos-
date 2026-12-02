import React, { useState, useEffect } from 'react';
import { notifyStoreUpdated } from '../src/services/store';
import { getStoreSettings, saveStoreSettings } from '../src/services/api';

type SettingsProps = {
  onThemeChange: (color: string) => void;
  currentTheme: string;
};

const PRESET_COLORS = [
  { name: 'Rosa', value: '#db2777' },
  { name: 'Roxo', value: '#7c3aed' },
  { name: 'Azul', value: '#2563eb' },
  { name: 'Verde', value: '#059669' },
  { name: 'Laranja', value: '#ea580c' },
  { name: 'Vermelho', value: '#dc2626' },
  { name: 'Dourado', value: '#b45309' },
  { name: 'Slate', value: '#475569' },
];

const SettingsPage: React.FC<SettingsProps> = ({ onThemeChange, currentTheme }) => {
  const [storeName, setStoreName] = useState(localStorage.getItem('kd_store_name') || 'KD Cosméticos');
  const [ownerName, setOwnerName] = useState(localStorage.getItem('kd_owner_name') || '');
  const [ownerPhoto, setOwnerPhoto] = useState(localStorage.getItem('kd_owner_photo') || '');
  const [phone, setPhone] = useState(localStorage.getItem('kd_phone') || '');
  const [address, setAddress] = useState(localStorage.getItem('kd_address') || '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    getStoreSettings().then((settings) => {
      if (!active || !settings) return;
      setStoreName(settings.store_name || "");
      setOwnerName(settings.owner_name || "");
      setOwnerPhoto(settings.owner_photo || "");
      setPhone(settings.phone || "");
      setAddress(settings.address || "");
      if (settings.theme_color) onThemeChange(settings.theme_color);
    }).catch((error) => console.error("Erro ao carregar configurações:", error));
    return () => { active = false; };
  }, [onThemeChange]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setOwnerPhoto(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    try {
      await saveStoreSettings({ store_name: storeName, owner_name: ownerName, owner_photo: ownerPhoto, phone, address, theme_color: currentTheme });
      localStorage.setItem('kd_store_name', storeName);
      localStorage.setItem('kd_owner_name', ownerName);
      localStorage.setItem('kd_owner_photo', ownerPhoto);
      localStorage.setItem('kd_phone', phone);
      localStorage.setItem('kd_address', address);
      notifyStoreUpdated();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Erro ao salvar configurações no Turso:', error);
      alert('Não foi possível salvar no banco de dados. Verifique a conexão e tente novamente.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Configurações</h1>
        <p className="text-slate-500 mt-1">Personalize sua loja e preferências</p>
      </div>

      {/* Success toast */}
      {saved && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
          <i className="fas fa-check-circle"></i>Configurações salvas com sucesso!
        </div>
      )}

      {/* Store Profile */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          <i className="fas fa-store mr-2 text-pink-500"></i>Perfil da Loja
        </h2>
        <p className="text-sm text-slate-500 mb-5">Informações básicas do seu negócio</p>

        <div className="flex flex-wrap items-center gap-4 mb-5 pb-5 border-b border-slate-100">
          {ownerPhoto ? (
            <img src={ownerPhoto} alt="Foto do vendedor" className="w-16 h-16 rounded-full object-cover border-2 border-pink-200" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xl font-bold border-2 border-pink-200">
              {(ownerName || 'Vendedor').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-700">Foto do Vendedor</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3 py-1.5 bg-pink-50 text-pink-600 rounded-lg text-xs font-semibold hover:bg-pink-100 cursor-pointer transition-colors">
                <i className="fas fa-camera mr-1.5"></i>Escolher foto
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
              {ownerPhoto && (
                <button
                  type="button"
                  onClick={() => setOwnerPhoto('')}
                  className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-medium hover:bg-slate-200 transition-colors"
                >
                  Remover foto
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome da Loja</label>
            <input
              value={storeName}
              onChange={e => setStoreName(e.target.value)}
              placeholder="Nome da sua loja"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Vendedor / Proprietário(a)</label>
            <input
              value={ownerName}
              onChange={e => setOwnerName(e.target.value)}
              placeholder="Ex: Kelly, Édi, Carlos"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="(00) 00000-0000"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={handleSaveProfile}
            className="px-6 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2"
          >
            <i className="fas fa-save"></i>Salvar Perfil
          </button>
        </div>
      </div>

      {/* Theme */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          <i className="fas fa-palette mr-2 text-pink-500"></i>Aparência
        </h2>
        <p className="text-sm text-slate-500 mb-5">Escolha a cor principal do sistema</p>

        <div className="space-y-4">
          {/* Preset colors */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-3">Cores predefinidas</label>
            <div className="flex flex-wrap gap-3">
              {PRESET_COLORS.map(c => (
                <button
                  key={c.value}
                  onClick={() => onThemeChange(c.value)}
                  className={`w-12 h-12 rounded-xl transition-all flex items-center justify-center ${
                    currentTheme === c.value ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                >
                  {currentTheme === c.value && <i className="fas fa-check text-white text-sm"></i>}
                </button>
              ))}
            </div>
          </div>

          {/* Custom color */}
          <div className="flex items-center gap-4 pt-2">
            <label className="text-sm font-medium text-slate-700">Cor personalizada:</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={currentTheme}
                onChange={e => onThemeChange(e.target.value)}
                className="w-10 h-10 p-0 border-0 rounded-lg cursor-pointer"
              />
              <span className="text-sm text-slate-500 font-mono bg-slate-50 px-3 py-1.5 rounded-lg">{currentTheme}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Methods */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          <i className="fas fa-credit-card mr-2 text-pink-500"></i>Formas de Pagamento
        </h2>
        <p className="text-sm text-slate-500 mb-5">Métodos aceitos na loja</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <i className="fas fa-bolt text-emerald-600 text-lg"></i>
            <div>
              <p className="text-sm font-semibold text-slate-800">PIX</p>
              <p className="text-xs text-slate-500">Pagamento à vista</p>
            </div>
            <i className="fas fa-check-circle text-emerald-500 ml-auto"></i>
          </div>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200">
            <i className="fas fa-calendar-week text-blue-600 text-lg"></i>
            <div>
              <p className="text-sm font-semibold text-slate-800">Semanal</p>
              <p className="text-xs text-slate-500">Parcelado por semana</p>
            </div>
            <i className="fas fa-check-circle text-blue-500 ml-auto"></i>
          </div>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-purple-50 border border-purple-200">
            <i className="fas fa-calendar-alt text-purple-600 text-lg"></i>
            <div>
              <p className="text-sm font-semibold text-slate-800">Mensal</p>
              <p className="text-xs text-slate-500">Parcelado por mês</p>
            </div>
            <i className="fas fa-check-circle text-purple-500 ml-auto"></i>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-1">
          <i className="fas fa-info-circle mr-2 text-pink-500"></i>Sobre o Sistema
        </h2>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span>Sistema</span>
            <span className="font-semibold text-slate-800">KD Cosméticos â€” Gestão e PDV</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span>Versão</span>
            <span className="font-semibold text-slate-800">0.0.0</span>
          </div>
          <div className="flex justify-between py-2">
            <span>Stack</span>
            <span className="font-semibold text-slate-800">React + Vite + Tailwind</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;




