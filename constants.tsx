
import { MetricData, ChartDataPoint, Product, Customer, Expense, CustomerOrder } from './types';

export const MOCK_METRICS: MetricData[] = [
  { label: 'Faturamento KD', value: 'R$ 128.430', trend: 12.5, icon: 'fa-dollar-sign', color: 'bg-pink-500' },
  { label: 'Clientes Fiéis', value: '1.210', trend: 8.2, icon: 'fa-heart', color: 'bg-purple-500' },
  { label: 'Taxa de Conversão', value: '4,15%', trend: -2.4, icon: 'fa-magic', color: 'bg-emerald-500' },
  { label: 'Estoque Total', value: '3.432 itens', trend: 5.1, icon: 'fa-box', color: 'bg-orange-500' },
];

export const MOCK_CHART_DATA: ChartDataPoint[] = [
  { name: 'Jan', revenue: 4000, users: 2400, conversion: 2.4, expenses: 1200 },
  { name: 'Fev', revenue: 3000, users: 1398, conversion: 2.1, expenses: 900 },
  { name: 'Mar', revenue: 2000, users: 9800, conversion: 2.9, expenses: 1500 },
  { name: 'Abr', revenue: 2780, users: 3908, conversion: 2.0, expenses: 1100 },
  { name: 'Mai', revenue: 1890, users: 4800, conversion: 2.3, expenses: 850 },
  { name: 'Jun', revenue: 2390, users: 3800, conversion: 2.5, expenses: 950 },
  { name: 'Jul', revenue: 3490, users: 4300, conversion: 3.1, expenses: 1300 },
];

export const MOCK_PRODUCTS: Product[] = [
  { 
    id: '1', 
    name: 'Batom Matte Velvet Red', 
    price: 45.90, 
    stock: 50, 
    image: 'https://images.unsplash.com/photo-1586776977607-310e9c725c37?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Maquiagem',
    description: 'Um batom de acabamento aveludado com pigmentação intensa e longa duração. Textura confortável que não resseca os lábios.',
    ingredients: ['Cera de Abelha', 'Óleo de Rícino', 'Pigmentos Minerais', 'Vitamina E']
  },
  { 
    id: '2', 
    name: 'Sérum Hidratante Facial', 
    price: 89.00, 
    stock: 25, 
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Skin Care',
    description: 'Fórmula leve enriquecida com ácido hialurônico para hidratação profunda e renovação celular instantânea.',
    ingredients: ['Ácido Hialurônico', 'Glicerina', 'Extrato de Aloe Vera', 'Água Termal']
  },
  { 
    id: '3', 
    name: 'Perfume KD Éclat 50ml', 
    price: 189.90, 
    stock: 12, 
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Fragrâncias',
    description: 'Uma fragrância sofisticada com notas florais e um toque amadeirado ao fundo. Perfeita para ocasiões especiais.',
    ingredients: ['Álcool Denat.', 'Essência de Jasmim', 'Notas de Sândalo', 'Bergamota']
  },
  { 
    id: '4', 
    name: 'Paleta de Sombras Golden', 
    price: 120.00, 
    stock: 18, 
    image: 'https://images.unsplash.com/photo-1512496011931-d21ff4627789?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Maquiagem',
    description: '9 cores altamente pigmentadas entre acabamentos matte e cintilante para criar looks incríveis dia e noite.',
    ingredients: ['Talc', 'Mica', 'Estearato de Magnésio', 'Óxidos de Ferro']
  },
  { 
    id: '5', 
    name: 'Óleo de Argan Capilar', 
    price: 55.00, 
    stock: 40, 
    image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Cabelos',
    description: 'Tratamento nutritivo que elimina o frizz e proporciona brilho intenso aos fios. Protege contra o calor térmico.',
    ingredients: ['Óleo de Argan Puro', 'Ciclometicona', 'Fragrância', 'Vitamina E']
  },
  { 
    id: '6', 
    name: 'Kit Pincéis Profissional', 
    price: 75.00, 
    stock: 15, 
    image: 'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?auto=format&fit=crop&q=80&w=300&h=300', 
    category: 'Acessórios',
    description: 'Conjunto com 5 pincéis essenciais de cerdas sintéticas ultra macias para um acabamento de maquiagem perfeito.',
    ingredients: ['Cerdas Sintéticas', 'Cabo de Madeira Sustentável', 'Virola de Alumínio']
  },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: '1', name: 'Maria Silva', email: 'maria@email.com', phone: '(11) 98888-7777', cpf: '123.456.789-00', address: 'Rua das Flores, 123', lastPurchase: '2023-10-15' },
  { id: '2', name: 'Ana Oliveira', email: 'ana.o@email.com', phone: '(11) 97777-6666', cpf: '987.654.321-11', address: 'Av. Brasil, 500', lastPurchase: '2023-10-20' },
  { id: '3', name: 'Juliana Costa', email: 'ju.costa@email.com', phone: '(11) 96666-5555', cpf: '456.123.789-22', address: 'Al. Santos, 1000', lastPurchase: '2023-10-22' },
];

export const MOCK_CUSTOMER_ORDERS: CustomerOrder[] = [
  {
    id: 'ord_1',
    customerId: '1',
    date: '2023-10-15',
    total: 134.90,
    paymentMethod: 'pix',
    items: [
      { productName: 'Batom Matte Velvet Red', quantity: 1, price: 45.90 },
      { productName: 'Sérum Hidratante Facial', quantity: 1, price: 89.00 }
    ]
  },
  {
    id: 'ord_2',
    customerId: '1',
    date: '2023-09-20',
    total: 189.90,
    paymentMethod: 'mensal',
    items: [
      { productName: 'Perfume KD Éclat 50ml', quantity: 1, price: 189.90 }
    ]
  },
  {
    id: 'ord_3',
    customerId: '2',
    date: '2023-10-20',
    total: 120.00,
    paymentMethod: 'semanal',
    items: [
      { productName: 'Paleta de Sombras Golden', quantity: 1, price: 120.00 }
    ]
  }
];

export const MOCK_EXPENSES: Expense[] = [
  { id: '1', description: 'Gasolina para entregas', amount: 150.00, category: 'Gasolina', date: '2023-10-25' },
  { id: '2', description: 'Almoço equipe', amount: 85.50, category: 'Alimentação', date: '2023-10-24' },
  { id: '3', description: 'Internet e Telefone', amount: 120.00, category: 'Outros', date: '2023-10-20' },
  { id: '4', description: 'Reposição de Batons', amount: 850.00, category: 'Estoque', date: '2023-10-18' },
];
