import 'dotenv/config';
import {defineConfig} from 'drizzle-kit';

export default defineConfig({
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  // Migrations use the direct (non-pooled) connection.
  dbCredentials: {url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!},
  strict: true,
});
