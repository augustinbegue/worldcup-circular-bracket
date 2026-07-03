import postgres from 'postgres';

export type Sql = ReturnType<typeof postgres>;

let client: Sql | null = null;

export function getSql(): Sql {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    client = postgres(url, {
      max: 5,
      onnotice: () => {},
      transform: postgres.camel,
    });
  }
  return client;
}
