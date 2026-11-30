
import Dexie, { type Table } from 'dexie';

export interface OfflineProduct {
  id: number | string;
  [key: string]: unknown;
}

export interface OfflineCustomer {
  id: number | string;
  [key: string]: unknown;
}

export interface PendingSale {
  id: string;
  sale: unknown;
  status: 'pending' | 'syncing' | 'error';
  createdAt: Date;
  attempts: number;
  lastError?: string;
}

export interface SyncMetadata {
  id: string;
  value: unknown;
  updatedAt: Date;
}

class KDOfflineDatabase extends Dexie {
  products!: Table<OfflineProduct, number | string>;
  customers!: Table<OfflineCustomer, number | string>;
  pendingSales!: Table<PendingSale, string>;
  syncMeta!: Table<SyncMetadata, string>;

  constructor() {
    super('KD_Cosmeticos_Offline');

    this.version(1).stores({
      products: '&id',
      customers: '&id',
      pendingSales: '&id, status, createdAt',
      syncMeta: '&id, updatedAt',
    });
  }
}

export const offlineDB = new KDOfflineDatabase();

export async function cacheProducts(products: OfflineProduct[]) {
  await offlineDB.products.bulkPut(products);
}

export async function cacheCustomers(customers: OfflineCustomer[]) {
  await offlineDB.customers.bulkPut(customers);
}

export async function getOfflineProducts() {
  return offlineDB.products.toArray();
}

export async function getOfflineCustomers() {
  return offlineDB.customers.toArray();
}

export async function queueOfflineSale(sale: unknown): Promise<string> {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `sale-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  await offlineDB.pendingSales.add({
    id,
    sale,
    status: 'pending',
    createdAt: new Date(),
    attempts: 0,
  });

  return id;
}

export async function getPendingSales() {
  return offlineDB.pendingSales
    .where('status')
    .anyOf('pending', 'error')
    .sortBy('createdAt');
}

export async function saveSyncMetadata(id: string, value: unknown) {
  await offlineDB.syncMeta.put({
    id,
    value,
    updatedAt: new Date(),
  });
}

export async function getSyncMetadata(id: string) {
  return offlineDB.syncMeta.get(id);
}
