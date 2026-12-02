















export type UpdateClientInput = {
  name: string;
  email?: string;
  phone?: string;
  cpf?: string;
  instagram?: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  notes?: string;
};

export async function updateClient(
  id: number,
  data: UpdateClientInput
) {
  const {
    name,
    email = "",
    phone = "",
    cpf = "",
    instagram = "",
    cep = "",
    street = "",
    number = "",
    complement = "",
    neighborhood = "",
    city = "",
    state = "",
    notes = "",
  } = data;

  await db.execute({
    sql: `UPDATE clients
          SET name = ?,
              email = ?,
              phone = ?,
              cpf = ?,
              instagram = ?,
              cep = ?,
              street = ?,
              number = ?,
              complement = ?,
              neighborhood = ?,
              city = ?,
              state = ?,
              notes = ?
          WHERE id = ?`,
    args: [
      name,
      email,
      phone,
      cpf,
      instagram,
      cep,
      street,
      number,
      complement,
      neighborhood,
      city,
      state,
      notes,
      id,
    ],
  });

  const rs = await db.execute({
    sql: "SELECT * FROM clients WHERE id = ?",
    args: [id],
  });

  return rs.rows[0];
}






















import { db } from "./db-client";

// =====================================================
// PRODUTOS
// =====================================================

export async function getProducts(limit = 100) {
  const rs = await db.execute({
    sql: `SELECT * FROM products ORDER BY id DESC LIMIT ?`,
    args: [limit],
  });

  return rs.rows;
}

export async function createProduct({
  sku,
  name,
  category = "Outros",
  cost_price = 0,
  sale_price = 0,
  stock = 0,
  image = null,
  description = null,
}: {
  sku: string;
  name: string;
  category?: string;
  cost_price?: number;
  sale_price?: number;
  stock?: number;
  image?: string | null;
  description?: string | null;
}) {
  const rs = await db.execute({
    sql: `INSERT INTO products
      (sku, name, category, cost_price, sale_price, price, stock, image, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     RETURNING *`,
    args: [
      sku,
      name,
      category,
      cost_price,
      sale_price,
      sale_price,
      stock,
      image,
      description,
    ],
  });

  return rs.rows[0];
}

export async function updateProduct(
  id: number,
  fields: Record<string, unknown>
) {
  const allowedFields = [
    "sku",
    "name",
    "category",
    "cost_price",
    "sale_price",
    "price",
    "stock",
    "image",
    "description",
  ];

  const entries = Object.entries(fields).filter(([key]) =>
    allowedFields.includes(key)
  );

  if (entries.length === 0) return;

  const setClauses = entries.map(([key]) => `${key} = ?`);

  // Tipagem compatÃ­vel com @libsql/client
  const values: any[] = entries.map(([, value]) => value);

  values.push(id);

  await db.execute({
    sql: `UPDATE products
          SET ${setClauses.join(", ")}
          WHERE id = ?`,
    args: values,
  });
}

export async function deleteProduct(id: number) {
  await db.execute({
    sql: `DELETE FROM products WHERE id = ?`,
    args: [id],
  });
}

// =====================================================
// CLIENTES
// =====================================================

export async function getClients(limit = 100) {
  const rs = await db.execute({
    sql: `SELECT * FROM clients ORDER BY name COLLATE NOCASE ASC, id DESC LIMIT ?`,
    args: [limit],
  });

  return rs.rows;
}

export async function createClient({
  name,
  email = "",
  phone = "",
  cpf = "",
  instagram = "",
  cep = "",
  street = "",
  number = "",
  complement = "",
  neighborhood = "",
  city = "",
  state = "",
  notes = "",
}: {
  name: string;
  email?: string;
  phone?: string;
  cpf?: string;
  instagram?: string;
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  notes?: string;
}) {
  const created_at = new Date().toISOString();

  const rs = await db.execute({
    sql: "INSERT INTO clients (name, email, phone, cpf, instagram, cep, street, number, complement, neighborhood, city, state, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *",
    args: [name, email, phone, cpf, instagram, cep, street, number, complement, neighborhood, city, state, notes, created_at],
  });

  return rs.rows[0];
}


export async function deleteClient(id: number) {
  await db.execute({
    sql: `DELETE FROM clients WHERE id = ?`,
    args: [id],
  });
}

// VENDAS
// =====================================================

export interface SaleItemInput {
  product_id: number;
  quantity: number;
  price?: number;
  cost_price?: number;
  product_name?: string;
}

export interface CreateSaleInput {
  client_id: number;
  items: SaleItemInput[];
  discount?: number;
  payment_method?: "pix" | "semanal" | "mensal";
  sale_date?: string;
}

export async function getSales(limit = 100) {
  const rs = await db.execute({
    sql: `SELECT
            s.*,
            c.name AS client_name
          FROM sales s
          JOIN clients c ON c.id = s.client_id
          ORDER BY s.id DESC
          LIMIT ?`,
    args: [limit],
  });

  return rs.rows;
}

export async function getSalesPage(limit = 10, offset = 0) {
  const rs = await db.execute({
    sql: `SELECT
            s.*,
            c.name AS client_name
          FROM sales s
          JOIN clients c ON c.id = s.client_id
          ORDER BY s.id DESC
          LIMIT ? OFFSET ?`,
    args: [limit, offset],
  });

  return rs.rows;
}

export async function getSalesCount() {
  const rs = await db.execute({
    sql: `SELECT COUNT(*) AS total FROM sales`,
    args: [],
  });

  return Number(rs.rows[0]?.total ?? 0);
}
export async function getSaleItems(saleId: number) {
  const rs = await db.execute({
    sql: `SELECT *
          FROM sale_items
          WHERE sale_id = ?
          ORDER BY id`,
    args: [saleId],
  });

  return rs.rows;
}

export async function getAllSaleItems() {
  const rs = await db.execute({
    sql: `SELECT * FROM sale_items ORDER BY id`,
    args: [],
  });

  return rs.rows;
}

export async function createSale({
  client_id,
  items,
  discount = 0,
  payment_method = "pix",
  sale_date,
}: CreateSaleInput) {
  if (!items || items.length === 0) {
    throw new Error("A venda precisa ter pelo menos um produto.");
  }

  let subtotal = 0;

  const preparedItems: {
    product_id: number;
    product_name: string;
    quantity: number;
    price: number;
    cost_price: number;
  }[] = [];

  for (const item of items) {
    const product = await db.execute({
      sql: `SELECT id, name, stock, sale_price, price, cost_price
            FROM products
            WHERE id = ?`,
      args: [item.product_id],
    });

    const productRow = product.rows[0];

    if (!productRow) {
      throw new Error(`Produto ${item.product_id} nÃ£o encontrado.`);
    }

    if (Number(productRow.stock) < Number(item.quantity)) {
      throw new Error(
        `Estoque insuficiente para o produto "${productRow.name}".`
      );
    }

    const price =
      item.price !== undefined
        ? Number(item.price)
        : Number(productRow.sale_price ?? productRow.price ?? 0);

    const costPrice =
      item.cost_price !== undefined
        ? Number(item.cost_price)
        : Number(productRow.cost_price ?? 0);

    const quantity = Number(item.quantity);

    subtotal += price * quantity;

    preparedItems.push({
      product_id: Number(item.product_id),
      product_name: String(item.product_name ?? productRow.name),
      quantity,
      price,
      cost_price: costPrice,
    });
  }

  const finalDiscount = Math.max(0, Number(discount));
  const total = Math.max(0, subtotal - finalDiscount);

  const firstItem = preparedItems[0];

  const saleResult = await db.execute({
    sql: `INSERT INTO sales
      (
        client_id,
        product_id,
        quantity,
        total,
        subtotal,
        discount,
        payment_method,
        sale_date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *`,
    args: [
      client_id,
      firstItem.product_id,
      firstItem.quantity,
      total,
      subtotal,
      finalDiscount,
      payment_method,
      sale_date ?? toTursoDate(new Date()),
    ],
  });

  const sale = saleResult.rows[0];

  for (const item of preparedItems) {
    await db.execute({
      sql: `INSERT INTO sale_items
        (
          sale_id,
          product_id,
          product_name,
          quantity,
          price,
          cost_price
        )
        VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        sale.id,
        item.product_id,
        item.product_name,
        item.quantity,
        item.price,
        item.cost_price,
      ],
    });

    await db.execute({
      sql: `UPDATE products
            SET stock = stock - ?
            WHERE id = ?`,
      args: [item.quantity, item.product_id],
    });
  }

  await db.execute({
    sql: `INSERT INTO financials
      (type, amount, description, category)
      VALUES (?, ?, ?, ?)`,
    args: [
      "revenue",
      total,
      `Venda #${sale.id}`,
      "Vendas",
    ],
  });

  return sale;
}

// =====================================================
// FINANÃ‡AS
// =====================================================

export async function getFinancials(limit = 100) {
  const rs = await db.execute({
    sql: `SELECT *
          FROM financials
          ORDER BY record_date DESC, id DESC
          LIMIT ?`,
    args: [limit],
  });

  return rs.rows;
}

export async function createFinancialRecord({
  type,
  amount,
  description = "",
  category = "Outros",
}: {
  type: "revenue" | "expense" | "investment";
  amount: number;
  description?: string;
  category?: string;
}) {
  const rs = await db.execute({
    sql: `INSERT INTO financials
      (type, amount, description, category)
      VALUES (?, ?, ?, ?)
      RETURNING *`,
    args: [type, amount, description, category],
  });

  return rs.rows[0];
}

// =====================================================
// UTILITÃRIO
// =====================================================

export function toTursoDate(date: Date) {
  return date.toISOString().replace("T", " ").split(".")[0];
}

export async function deleteFinancialRecord(id: number) {
  await db.execute({
    sql: 'DELETE FROM financials WHERE id = ?',
    args: [id],
  });
}


// =====================================================
// CRM - RANKING ANUAL DE CLIENTES
// =====================================================
export async function getCustomerAnnualRanking(year: number) {
  const startDate = String(year) + "-01-01";
  const endDate = String(year + 1) + "-01-01";
  const rs = await db.execute({
    sql: "SELECT c.id AS client_id, c.name AS client_name, c.phone AS client_phone, COUNT(s.id) AS purchase_count, COALESCE(SUM(s.total), 0) AS total_purchased, CASE WHEN COUNT(s.id) > 0 THEN COALESCE(SUM(s.total), 0) / COUNT(s.id) ELSE 0 END AS average_ticket, MAX(s.sale_date) AS last_purchase FROM clients c INNER JOIN sales s ON s.client_id = c.id WHERE s.sale_date >= ? AND s.sale_date < ? GROUP BY c.id, c.name, c.phone ORDER BY total_purchased DESC, purchase_count DESC, c.name ASC",
    args: [startDate, endDate],
  });
  return rs.rows;
}
// =====================================================
// CRM - CONTATOS MULTIPLOS DOS CLIENTES
// =====================================================

export type ClientContactType =
  | 'phone'
  | 'whatsapp'
  | 'email'
  | 'instagram';

export async function getClientContacts(clientId: number) {
  const rs = await db.execute({
    sql: `
      SELECT *
      FROM client_contacts
      WHERE client_id = ?
      ORDER BY label COLLATE NOCASE ASC, value COLLATE NOCASE ASC
    `,
    args: [clientId],
  });

  return rs.rows;
}

export async function getAllClientContacts() {
  const rs = await db.execute({
    sql: 'SELECT * FROM client_contacts ORDER BY client_id ASC, label COLLATE NOCASE ASC, value COLLATE NOCASE ASC',
    args: [],
  });
  return rs.rows;
}

export async function createClientContact(data: {
  client_id: number;
  contact_type: ClientContactType;
  label: string;
  value: string;
  is_primary?: boolean;
}) {
  const value = data.value.trim();

  if (!value) {
    throw new Error('Informe o contato.');
  }

  if (data.is_primary) {
    await db.execute({
      sql: `
        UPDATE client_contacts
        SET is_primary = 0
        WHERE client_id = ? AND contact_type = ?
      `,
      args: [data.client_id, data.contact_type],
    });
  }

  const rs = await db.execute({
    sql: `
      INSERT INTO client_contacts
        (client_id, contact_type, label, value, is_primary, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
      RETURNING *
    `,
    args: [
      data.client_id,
      data.contact_type,
      data.label.trim(),
      value,
      data.is_primary ? 1 : 0,
      new Date().toISOString(),
    ],
  });

  return rs.rows[0];
}

export async function setPrimaryClientContact(
  contactId: number,
  clientId: number,
  contactType: ClientContactType
) {
  await db.execute({
    sql: `
      UPDATE client_contacts
      SET is_primary = 0
      WHERE client_id = ? AND contact_type = ?
    `,
    args: [clientId, contactType],
  });

  await db.execute({
    sql: `
      UPDATE client_contacts
      SET is_primary = 1
      WHERE id = ? AND client_id = ? AND contact_type = ?
    `,
    args: [contactId, clientId, contactType],
  });
}

export async function deleteClientContact(contactId: number) {
  await db.execute({
    sql: 'DELETE FROM client_contacts WHERE id = ?',
    args: [contactId],
  });
}



export type StoreSettings = {
  store_name: string;
  owner_name: string;
  owner_photo: string;
  phone: string;
  address: string;
  theme_color: string;
};

export async function getStoreSettings(): Promise<StoreSettings | null> {
  const rs = await db.execute("SELECT store_name, owner_name, owner_photo, phone, address, theme_color FROM store_settings WHERE id = 1");
  const row = rs.rows[0];
  if (!row) return null;
  return {
    store_name: String(row.store_name ?? ""),
    owner_name: String(row.owner_name ?? ""),
    owner_photo: String(row.owner_photo ?? ""),
    phone: String(row.phone ?? ""),
    address: String(row.address ?? ""),
    theme_color: String(row.theme_color ?? "#db2777"),
  };
}

export async function saveStoreSettings(data: StoreSettings): Promise<void> {
  await db.execute({
    sql: "INSERT INTO store_settings (id, store_name, owner_name, owner_photo, phone, address, theme_color, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET store_name = excluded.store_name, owner_name = excluded.owner_name, owner_photo = excluded.owner_photo, phone = excluded.phone, address = excluded.address, theme_color = excluded.theme_color, updated_at = CURRENT_TIMESTAMP",
    args: [data.store_name, data.owner_name, data.owner_photo, data.phone, data.address, data.theme_color],
  });
}

