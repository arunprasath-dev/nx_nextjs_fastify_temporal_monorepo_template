import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import { config } from '@repo/config';
import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const greetings = pgTable('greetings', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

const client = new Client({ connectionString: config.db.url });
export const db = drizzle(client);

export async function connect() {
  await client.connect();
}
