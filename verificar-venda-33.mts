import { db } from './db.ts';
const id = 33;
const v = await db.execute({sql: 'SELECT s.*, c.name AS cliente FROM sales s LEFT JOIN clients c ON c.id = s.client_id WHERE s.id = ?', args: [id]});
const i = await db.execute({sql: 'SELECT si.*, p.name AS produto_atual, p.stock AS estoque_atual FROM sale_items si LEFT JOIN products p ON p.id = si.product_id WHERE si.sale_id = ? ORDER BY si.id', args: [id]});
const f = await db.execute({sql: 'SELECT * FROM financials WHERE description = ?', args: ['Venda #' + id]});
console.log('VENDA 33'); console.table(v.rows);
console.log('ITENS E ESTOQUE'); console.table(i.rows);
console.log('FINANCEIRO'); console.table(f.rows);
