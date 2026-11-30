import React, { useState } from 'react';

// Simple client registration form – adjust the API endpoint as needed
const AddClientForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resp = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone }),
      });
      if (resp.ok) {
        setStatus('Cliente cadastrado com sucesso');
        setName('');
        setEmail('');
        setPhone('');
      } else {
        const err = await resp.text();
        setStatus(`Erro ao cadastrar: ${err}`);
      }
    } catch (e) {
      setStatus(`Erro de rede: ${(e as Error).message}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-md">
      <h2 className="text-xl font-semibold">Cadastrar Cliente</h2>
      <div>
        <label className="block mb-1">Nome</label>
        <input
          className="w-full border rounded px-2 py-1"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block mb-1">E‑mail</label>
        <input
          className="w-full border rounded px-2 py-1"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
      </div>
      <div>
        <label className="block mb-1">Telefone</label>
        <input
          className="w-full border rounded px-2 py-1"
          value={phone}
          onChange={e => setPhone(e.target.value)}
        />
      </div>
      <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
        Salvar
      </button>
      {status && <p className="mt-2">{status}</p>}
    </form>
  );
};

export default AddClientForm;
