import 'dotenv/config';

const host = new URL(process.env.DATABASE_URL ?? 'postgresql://unset').hostname;
if (host !== '127.0.0.1' && host !== 'localhost') {
  throw new Error(`Database tests write records, so they only run on a local database. DATABASE_URL points to "${host}".`);
}
