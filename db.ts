import { createClient } from '@libsql/client';

// Turso database connection
export const db = createClient({
  url: 'libsql://kd-kosmeticos-edyinvesti.aws-us-west-2.turso.io',
  authToken: (import.meta as any).env?.VITE_TURSO_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN,
});
