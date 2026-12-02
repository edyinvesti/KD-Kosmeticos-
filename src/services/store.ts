export interface StoreProduct {
  sku?: string;
  id: string;
  name: string;
  category: string;
  costPrice: number;
  salePrice: number;
  stock: number;
  image?: string;
  description?: string;
  createdAt: string;
}

export interface StoreCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  address: string;
  createdAt: string;
}

export interface StoreOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  costPrice: number;
}

export interface StoreOrder {
  id: string;
  customerId?: string;
  customerName: string;
  date: string;
  items: StoreOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'pix' | 'semanal' | 'mensal';
}

export type ExpenseCategory = 'Gasolina' | 'Alimentação' | 'Aluguel' | 'Marketing' | 'Estoque' | 'Vendas' | 'Outros';
export type TransactionType = 'receita' | 'despesa';

export interface StoreTransaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: ExpenseCategory;
  date: string;
}

const KEYS = {
  PRODUCTS: 'kd_products',
  CUSTOMERS: 'kd_customers',
  ORDERS: 'kd_orders',
  TRANSACTIONS: 'kd_transactions',
  STORE_NAME: 'kd_store_name',
  OWNER_NAME: 'kd_owner_name',
};

function readList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
  window.dispatchEvent(new Event('kd-store-updated'));
}

export function notifyStoreUpdated(): void {
  window.dispatchEvent(new Event('kd-store-updated'));
}

export function getProducts(): StoreProduct[] {
  return readList<StoreProduct>(KEYS.PRODUCTS);
}

export function saveProducts(products: StoreProduct[]): void {
  writeList(KEYS.PRODUCTS, products);
}

export function getCustomers(): StoreCustomer[] {
  return readList<StoreCustomer>(KEYS.CUSTOMERS);
}

export function saveCustomers(customers: StoreCustomer[]): void {
  writeList(KEYS.CUSTOMERS, customers);
}

export function getOrders(): StoreOrder[] {
  return readList<StoreOrder>(KEYS.ORDERS);
}

export function saveOrders(orders: StoreOrder[]): void {
  writeList(KEYS.ORDERS, orders);
}

export function getTransactions(): StoreTransaction[] {
  return readList<StoreTransaction>(KEYS.TRANSACTIONS);
}

export function saveTransactions(transactions: StoreTransaction[]): void {
  writeList(KEYS.TRANSACTIONS, transactions);
}

export function recordSale(order: StoreOrder): void {
  const orders = getOrders();
  saveOrders([order, ...orders]);

  // Deduct stock from sold products
  const products = getProducts();
  const updatedProducts = products.map(p => {
    const sold = order.items.find(i => i.productId === p.id);
    if (!sold) return p;
    return { ...p, stock: Math.max(0, p.stock - sold.quantity) };
  });
  saveProducts(updatedProducts);

  // Record real revenue transaction in Finanças
  const transactions = getTransactions();
  const newTx: StoreTransaction = {
    id: `sale_${order.id}`,
    description: `Venda #${order.id.slice(-4)} — ${order.customerName}`,
    amount: order.total,
    type: 'receita',
    category: 'Vendas',
    date: order.date.split('T')[0],
  };
  saveTransactions([newTx, ...transactions]);
}
