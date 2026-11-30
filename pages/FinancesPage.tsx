import React, { useEffect, useState } from 'react';

interface FinanceRecord {
  id: number;
  date: string;
  description: string;
  amount: number;
  type: string;
}

const FinancesPage: React.FC = () => {
  const [records, setRecords] = useState<FinanceRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/finances')
      .then(async res => {
        if (!res.ok) throw new Error(`Error ${res.status}`);
        return res.json();
      })
      .then(data => setRecords(data))
      .catch(err => setError(err.message));
  }, []);

  if (error) return <p className="p-4 text-red-600">Erro ao carregar dados: {error}</p>;
  if (!records.length) return <p className="p-4">Carregando dados financeiros...</p>;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Finanças</h1>
      <table className="min-w-full border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-2 py-1">Data</th>
            <th className="border px-2 py-1">Descrição</th>
            <th className="border px-2 py-1">Valor</th>
            <th className="border px-2 py-1">Tipo</th>
          </tr>
        </thead>
        <tbody>
          {records.map(r => (
            <tr key={r.id}>
              <td className="border px-2 py-1">{r.date}</td>
              <td className="border px-2 py-1">{r.description}</td>
              <td className="border px-2 py-1">{r.amount}</td>
              <td className="border px-2 py-1">{r.type}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default FinancesPage;
