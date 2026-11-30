import React, { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  getClients,
  createClient,
  deleteClient as deleteClientApi,
  getCustomerAnnualRanking,
  getClientContacts,
  getAllClientContacts,
  createClientContact,
  setPrimaryClientContact,
  deleteClientContact,
  type ClientContactType,
} from '../src/services/api';

type TursoClient = {
  id: number | string;
  name: string;
  email?: string | null;
  phone?: string | null;
  cpf?: string | null;
  instagram?: string | null;
  cep?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  notes?: string | null;
};

type ClientContact = {
  id: number;
  client_id: number;
  contact_type: ClientContactType;
  label: string;
  value: string;
  is_primary: number;
};

const CustomersPage: React.FC = () => {
  const [clients, setClients] = useState<TursoClient[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState<TursoClient | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [rankingYear, setRankingYear] = useState(new Date().getFullYear());
  const [annualRanking, setAnnualRanking] = useState<any[]>([]);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [rankingError, setRankingError] = useState<string | null>(null);
  const [clientContacts, setClientContacts] = useState<ClientContact[]>([]);
  const [allClientContacts, setAllClientContacts] = useState<ClientContact[]>([]);
  const [contactType, setContactType] = useState<ClientContactType>('phone');
  const [contactLabel, setContactLabel] = useState('Comercial');
  const [contactValue, setContactValue] = useState('');
  const [contactPrimary, setContactPrimary] = useState(false);
  const [contactLoading, setContactLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    instagram: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    notes: '',
  });

  const [status, setStatus] = useState<string | null>(null);

  const loadClients = async () => {
    try {
      setLoading(true);

      const rows = await getClients(500);

      setClients(
        rows as unknown as TursoClient[]
      );
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      setStatus('Erro ao carregar clientes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    let active = true;
    setRankingLoading(true);
    setRankingError(null);
    getCustomerAnnualRanking(rankingYear)
      .then((rows) => { if (active) setAnnualRanking(rows as any[]); })
      .catch((error) => { console.error('Erro no ranking anual:', error); if (active) setRankingError('Não foi possível carregar o ranking anual.'); })
      .finally(() => { if (active) setRankingLoading(false); });
    return () => { active = false; };
  }, [rankingYear]);

  useEffect(() => {
    let active = true;

    if (!selectedClient) {
      setClientContacts([]);
      return () => { active = false; };
    }

    setContactLoading(true);
    getClientContacts(Number(selectedClient.id))
      .then((rows) => {
        if (active) {
          const sorted = (rows as unknown as ClientContact[]).sort((a, b) =>
            String(a.label || '').localeCompare(String(b.label || ''), 'pt-BR', { sensitivity: 'base' }) ||
            String(a.value || '').localeCompare(String(b.value || ''), 'pt-BR', { sensitivity: 'base' })
          );
          setClientContacts(sorted);
        }
      })
      .catch((error) => {
        console.error('Erro ao carregar contatos:', error);
        if (active) setStatus('Erro ao carregar contatos do cliente.');
      })
      .finally(() => { if (active) setContactLoading(false); });

    return () => { active = false; };
  }, [selectedClient?.id]);

  const reloadClientContacts = async (clientId: number) => {
    const rows = await getClientContacts(clientId);
    const sorted = (rows as unknown as ClientContact[]).sort((a, b) =>
      String(a.label || '').localeCompare(String(b.label || ''), 'pt-BR', { sensitivity: 'base' }) ||
      String(a.value || '').localeCompare(String(b.value || ''), 'pt-BR', { sensitivity: 'base' })
    );
    setClientContacts(sorted);
  };

  const handleAddContact = async () => {
    if (!selectedClient || !contactValue.trim()) {
      setStatus('Selecione um cliente e informe o contato.');
      return;
    }
    try {
      setContactLoading(true);
      await createClientContact({
        client_id: Number(selectedClient.id),
        contact_type: contactType,
        label: contactLabel.trim() || 'Principal',
        value: contactValue.trim(),
        is_primary: contactPrimary || !clientContacts.some((item) => item.contact_type === contactType && item.is_primary === 1),
      });
      await reloadClientContacts(Number(selectedClient.id));
      setContactValue('');
      setContactPrimary(false);
      setStatus('Contato cadastrado com sucesso!');
    } catch (error) {
      console.error('Erro ao cadastrar contato:', error);
      setStatus('Erro ao cadastrar contato. Verifique se ele ja existe.');
    } finally {
      setContactLoading(false);
    }
  };

  const handleSetPrimaryContact = async (contact: ClientContact) => {
    if (!selectedClient) return;
    try {
      setContactLoading(true);
      await setPrimaryClientContact(contact.id, Number(selectedClient.id), contact.contact_type);
      await reloadClientContacts(Number(selectedClient.id));
      setStatus('Contato principal atualizado!');
    } catch (error) {
      console.error('Erro ao definir contato principal:', error);
      setStatus('Nao foi possivel definir o contato principal.');
    } finally {
      setContactLoading(false);
    }
  };

  const handleDeleteContact = async (contact: ClientContact) => {
    if (!window.confirm('Deseja excluir este contato?')) return;
    try {
      setContactLoading(true);
      await deleteClientContact(contact.id);
      if (selectedClient) await reloadClientContacts(Number(selectedClient.id));
      setStatus('Contato excluido com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir contato:', error);
      setStatus('Erro ao excluir contato.');
    } finally {
      setContactLoading(false);
    }
  };

  const filteredClients = clients
    .filter((client) => {
      const term = search.toLowerCase();

      return (
        String(client.name ?? '').toLowerCase().includes(term) ||
        String(client.email ?? '').toLowerCase().includes(term) ||
        String(client.phone ?? '').includes(search) ||
        String(client.cpf ?? '').includes(search) ||
        String(client.instagram ?? '').toLowerCase().includes(term)
      );
    })
    .sort((a, b) =>
      String(a.name ?? '').localeCompare(String(b.name ?? ''), 'pt-BR', {
        sensitivity: 'base',
      })
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) return;

    try {
      await createClient({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        cpf: form.cpf.trim(),
        instagram: form.instagram.trim(),
        cep: form.cep.trim(),
        street: form.street.trim(),
        number: form.number.trim(),
        complement: form.complement.trim(),
        neighborhood: form.neighborhood.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        notes: form.notes.trim(),
      });

      await loadClients();

      setForm({
        name: '',
        email: '',
        phone: '',
        cpf: '',
        instagram: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    notes: '',
      });

      setShowForm(false);
      setStatus('Cliente cadastrado com sucesso!');

      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error);
      setStatus('Erro ao cadastrar cliente.');
    }
  };

  const deleteClient = async (id: number | string) => {
    if (!window.confirm('Deseja realmente excluir este cliente?')) {
      return;
    }

    try {
      await deleteClientApi(Number(id));

      if (selectedClient?.id === id) {
        setSelectedClient(null);
      }

      await loadClients();

      setStatus('Cliente excluído com sucesso!');

      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      console.error('Erro ao excluir cliente:', error);
    }
  };

  const handleImportSpreadsheet = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
      });

      const pickField = (
        normalized: Record<string, string>,
        keys: string[]
      ) => {
        for (const k of keys) {
          if (normalized[k]) return normalized[k];
        }
        return '';
      };

      let imported = 0;
      for (const row of rows) {
        const normalized: Record<string, string> = {};
        for (const [key, val] of Object.entries(row)) {
          normalized[key.trim().toLowerCase()] = String(val ?? '').trim();
        }

        const name = pickField(normalized, ['nome', 'name', 'cliente', 'nome completo']);
        if (!name) continue;

        await createClient({
          name,
          email: pickField(normalized, ['e-mail', 'email']),
          phone: pickField(normalized, ['telefone', 'phone', 'celular', 'whatsapp', 'fone']),
          cpf: pickField(normalized, ['cpf']),
          instagram: pickField(normalized, ['instagram', 'ig']),
          cep: pickField(normalized, ['cep']),
          street: pickField(normalized, ['rua', 'street', 'endereço', 'endereco', 'logradouro']),
          number: pickField(normalized, ['número', 'numero', 'number', 'nº']),
          complement: pickField(normalized, ['complemento', 'complement']),
          neighborhood: pickField(normalized, ['bairro', 'neighborhood']),
          city: pickField(normalized, ['cidade', 'city']),
          state: pickField(normalized, ['uf', 'estado', 'state']),
          notes: pickField(normalized, ['observações', 'observacoes', 'notes', 'obs']),
        });
        imported++;
      }

      await loadClients();
      setStatus(
        imported > 0
          ? `${imported} cliente(s) importado(s) da planilha!`
          : 'Nenhum cliente válido encontrado (use uma coluna "Nome").'
      );
      setTimeout(() => setStatus(null), 5000);
    } catch (error) {
      console.error('Erro ao importar planilha:', error);
      setStatus('Erro ao ler a planilha. Verifique o formato (.xlsx, .xls ou .csv).');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Clientes
          </h1>

          <p className="text-slate-500 mt-1">
            Gerencie sua base de clientes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="px-4 py-2.5 bg-slate-100 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-200 transition-colors flex items-center gap-2 cursor-pointer">
            <i className={`fas ${importing ? 'fa-spinner fa-spin' : 'fa-file-excel text-emerald-600'}`} />
            {importing ? 'Importando...' : 'Importar Planilha'}
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleImportSpreadsheet}
              disabled={importing}
              className="hidden"
            />
          </label>

          <button
            onClick={() => {
              setShowForm(!showForm);
              setSelectedClient(null);
            }}
            className="px-4 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2 shadow-sm"
          >
            <i
              className={`fas ${
                showForm ? 'fa-times' : 'fa-plus'
              }`}
            />

            {showForm ? 'Cancelar' : 'Novo Cliente'}
          </button>
        </div>
      </div>

      <section className='bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h2 className='text-lg font-bold text-slate-800'>Ranking Anual de Clientes</h2>
          <select value={rankingYear} onChange={(e) => setRankingYear(Number(e.target.value))} className='px-3 py-2 border rounded-lg text-sm'>
            {Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - i).map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </div>
        {rankingError && <p className='text-sm text-red-600'>{rankingError}</p>}
        {rankingLoading ? <p>Carregando ranking...</p> : (
          <>
            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <div className='rounded-xl bg-pink-50 p-4'><p className='text-xs text-pink-700'>Total comprado no ano</p><p className='text-2xl font-bold text-pink-800'>{annualRanking.reduce((sum, row) => sum + Number(row.total_purchased || 0), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p></div>
              <div className='rounded-xl bg-slate-50 p-4'><p className='text-xs text-slate-500'>Clientes que compraram</p><p className='text-2xl font-bold'>{annualRanking.length}</p></div>
            </div>
            <div className='overflow-x-auto'><table className='w-full text-sm text-left'><thead><tr><th className='py-2'>Posição</th><th>Cliente</th><th>Compras</th><th>Ticket médio</th><th>Total comprado</th></tr></thead><tbody>
              {annualRanking.map((row, index) => <tr key={String(row.client_id)} className='border-t'><td className='py-3'>{index + 1}º</td><td>{row.client_name}</td><td>{Number(row.purchase_count)}</td><td>{Number(row.average_ticket).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td><td className='font-bold text-pink-700'>{Number(row.total_purchased).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td></tr>)}
            </tbody></table></div>
            {annualRanking.length === 0 && <p className='text-sm text-slate-500'>Nenhuma compra encontrada neste ano.</p>}
          </>
        )}
      </section>
      {status && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
          <i className="fas fa-check-circle" />
          {status}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 mb-4">
            <i className="fas fa-user-plus mr-2 text-pink-500" />
            Cadastrar Cliente
          </h2>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nome *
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
                placeholder="Nome completo"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                E-mail
              </label>

              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                placeholder="email@exemplo.com"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Telefone
              </label>

              <input
                value={form.phone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    phone: e.target.value,
                  })
                }
                placeholder="(00) 00000-0000"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                CPF
              </label>

              <input
                value={form.cpf}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cpf: e.target.value,
                  })
                }
                placeholder="000.000.000-00"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Instagram
              </label>

              <input
                value={form.instagram}
                onChange={(e) =>
                  setForm({
                    ...form,
                    instagram: e.target.value,
                  })
                }
                placeholder="@usuario"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            <div><label className="block text-sm font-medium text-slate-700 mb-1">CEP</label><input value={form.cep} onChange={(e) => setForm({ ...form, cep: e.target.value })} placeholder="00000-000" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div className="md:col-span-2"><label className="block text-sm font-medium text-slate-700 mb-1">Rua</label><input value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} placeholder="Nome da rua" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div><label className="block text-sm font-medium text-slate-700 mb-1">Número</label><input value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} placeholder="Nº" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div><label className="block text-sm font-medium text-slate-700 mb-1">Complemento</label><input value={form.complement} onChange={(e) => setForm({ ...form, complement: e.target.value })} placeholder="Apto, casa..." className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div><label className="block text-sm font-medium text-slate-700 mb-1">Bairro</label><input value={form.neighborhood} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} placeholder="Bairro" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div><label className="block text-sm font-medium text-slate-700 mb-1">Cidade</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Cidade" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500" /></div><div><label className="block text-sm font-medium text-slate-700 mb-1">UF</label><input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="GO" maxLength={2} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm uppercase outline-none focus:ring-2 focus:ring-pink-500" /></div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-pink-600 text-white rounded-xl text-sm font-semibold hover:bg-pink-700 transition-colors flex items-center gap-2"
              >
                <i className="fas fa-save" />
                Salvar Cliente
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  placeholder="Buscar por nome, e-mail, telefone ou CPF..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="text-sm text-slate-500 whitespace-nowrap">
                <span className="font-semibold text-slate-800">
                  {clients.length}
                </span>{' '}
                clientes
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <i className="fas fa-spinner fa-spin text-3xl mb-4" />
                <p className="text-sm">
                  Carregando clientes...
                </p>
              </div>
            ) : filteredClients.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                <i className="fas fa-users text-5xl mb-4 text-slate-200" />

                <p className="text-sm font-medium">
                  Nenhum cliente cadastrado
                </p>

                <p className="text-xs text-slate-400 mt-1">
                  Clique em "Novo Cliente" para começar
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-left">
                    <th className="px-5 py-3 font-semibold">
                      Nome
                    </th>

                    <th className="px-5 py-3 font-semibold">
                      Telefone
                    </th>

                    <th className="px-5 py-3 font-semibold">
                      E-mail
                    </th>

                    <th className="px-5 py-3 font-semibold text-center">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      onClick={() =>
                        setSelectedClient(client)
                      }
                      className={`border-t border-slate-100 cursor-pointer transition-colors ${
                        selectedClient?.id === client.id
                          ? 'bg-pink-50'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-5 py-3 font-medium text-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center text-pink-600 text-xs font-bold">
                            {String(
                              client.name ?? ''
                            )
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          {client.name}
                        </div>
                      </td>

                      <td className="px-5 py-3 text-slate-600">
                        {client.phone || '—'}
                      </td>

                      <td className="px-5 py-3 text-slate-600">
                        {client.email || '—'}
                      </td>

                      <td className="px-5 py-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteClient(client.id);
                          }}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <i className="fas fa-trash text-xs" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            <i className="fas fa-id-card mr-2 text-pink-500" />
            Detalhes
          </h3>

          {selectedClient ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 bg-pink-100 rounded-full flex items-center justify-center text-pink-600 text-xl font-bold">
                  {String(selectedClient.name ?? '')
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <p className="font-bold text-slate-800">
                    {selectedClient.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    Cliente #{selectedClient.id}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <i className="fas fa-envelope w-5 text-slate-400" />
                  {selectedClient.email || '—'}
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <i className="fas fa-phone w-5 text-slate-400" />
                  {selectedClient.phone || '—'}
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <i className="fas fa-id-badge w-5 text-slate-400" />
                  {selectedClient.cpf || '—'}
                </div>

                {selectedClient.instagram && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <i className="fab fa-instagram w-5 text-slate-400" />
                    {selectedClient.instagram}
                  </div>
                )}

                <div className="flex items-center gap-2 text-slate-600">
                  <i className="fas fa-map-marker-alt w-5 text-slate-400" />
                  {[selectedClient.street, selectedClient.number, selectedClient.neighborhood, selectedClient.city, selectedClient.state].filter(Boolean).join(', ') || '-'}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 mt-4 space-y-3">
                <h4 className="text-sm font-bold text-slate-800">Contatos do Cliente</h4>
                <select value={contactType} onChange={(e) => setContactType(e.target.value as ClientContactType)} className="w-full px-3 py-2 border rounded-lg text-sm">
                  <option value="email">E-mail</option>
                  <option value="instagram">Instagram</option>
                  <option value="phone">Telefone</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
                <input value={contactLabel} onChange={(e) => setContactLabel(e.target.value)} placeholder="Identificação: Comercial, Pessoal..." className="w-full px-3 py-2 border rounded-lg text-sm" />
                <input value={contactValue} onChange={(e) => setContactValue(e.target.value)} placeholder="Digite o contato" className="w-full px-3 py-2 border rounded-lg text-sm" />
                <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={contactPrimary} onChange={(e) => setContactPrimary(e.target.checked)} /> Definir como principal</label>
                <button type="button" onClick={handleAddContact} disabled={contactLoading || !contactValue.trim()} className="w-full px-3 py-2 bg-pink-600 text-white rounded-lg text-sm disabled:opacity-50">Adicionar contato</button>
                {clientContacts.map((contact) => (
                  <div key={contact.id} className="rounded-lg border p-3 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">{({ email: 'E-mail', instagram: 'Instagram', phone: 'Telefone', whatsapp: 'WhatsApp' } as Record<string, string>)[contact.contact_type]} - {contact.label || 'Sem identificação'}</p>
                    <p className="text-sm break-all">{contact.value}</p>
                    {contact.is_primary === 1 && <span className="text-xs text-pink-600 font-bold">Principal</span>}
                    <div className="flex gap-3 text-xs">
                      {contact.is_primary !== 1 && <button type="button" disabled={contactLoading} onClick={() => handleSetPrimaryContact(contact)} className="text-pink-600">Definir principal</button>}
                      <button type="button" disabled={contactLoading} onClick={() => handleDeleteContact(contact)} className="text-red-500">Excluir</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-100 pt-4 mt-4">
                <p className="text-xs text-slate-500 font-semibold mb-2">
                  Histórico de Compras
                </p>

                <div className="text-center py-4 text-slate-400">
                  <i className="fas fa-receipt text-2xl mb-2 text-slate-200" />

                  <p className="text-xs">
                    Histórico será conectado às vendas do Turso.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <i className="fas fa-mouse-pointer text-3xl mb-3 text-slate-200" />

              <p className="text-sm">
                Selecione um cliente
              </p>

              <p className="text-xs mt-1">
                para ver os detalhes
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomersPage;







