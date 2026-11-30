import React, { useState } from 'react';
import { MetricData, ChartDataPoint } from '../types';

interface AICopilotProps {
  context?: {
    metrics: MetricData[];
    chartData: ChartDataPoint[];
  };
}

export default function AICopilot({ context }: AICopilotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    { role: 'assistant', text: 'Olá! Sou o assistente IA da KD Kosméticos. Como posso ajudar?' }
  ]);
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { role: 'user', text: input }]);
    setMessages(prev => [...prev, { role: 'assistant', text: 'Funcionalidade em desenvolvimento. Em breve responderei suas perguntas!' }]);
    setInput('');
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-pink-600 text-white rounded-full shadow-lg hover:bg-pink-700 transition-all z-50 flex items-center justify-center"
      >
        <i className={`fas ${isOpen ? 'fa-times' : 'fa-robot'} text-xl`}></i>
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 h-96 bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col z-50 overflow-hidden">
          <div className="bg-pink-600 text-white px-4 py-3 font-semibold flex items-center gap-2">
            <i className="fas fa-robot"></i>
            KD Copilot
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((msg, i) => (
              <div key={i} className={`text-sm p-2 rounded-lg ${msg.role === 'user' ? 'bg-pink-50 text-right ml-8' : 'bg-slate-100 mr-8'}`}>
                {msg.text}
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-slate-100 flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Pergunte algo..."
              className="flex-1 text-sm px-3 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-pink-500"
            />
            <button onClick={handleSend} className="px-3 py-2 bg-pink-600 text-white rounded-lg text-sm hover:bg-pink-700">
              <i className="fas fa-paper-plane"></i>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
