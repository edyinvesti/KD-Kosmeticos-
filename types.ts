
export interface MetricData {
  label: string;
  value: string;
  trend: number;
  icon: string;
  color: string;
}

export interface ChartDataPoint {
  name: string;
  revenue: number;
  users: number;
  conversion: number;
  expenses?: number;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface DashboardContext {
  metrics: MetricData[];
  chartData: ChartDataPoint[];
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  image: string;
  category: string;
  description?: string;
  ingredients?: string[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  address: string;
  lastPurchase?: string;
}

export interface CustomerOrder {
  id: string;
  customerId: string;
  date: string;
  total: number;
  paymentMethod: PaymentMethod;
  items: {
    productName: string;
    quantity: number;
    price: number;
  }[];
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: 'Gasolina' | 'Alimentação' | 'Aluguel' | 'Marketing' | 'Estoque' | 'Outros';
  date: string;
}

export interface OrderItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod = 'pix' | 'semanal' | 'mensal';
