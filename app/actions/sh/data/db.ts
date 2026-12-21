import { createClient, type Client } from "@libsql/client";

let cachedClient: Client | null = null;

export function getDbClient(): Client {
  if (!cachedClient) {
    const url = process.env.TURSO_DATABASE_URL;
    if (!url) {
      throw new Error("TURSO_DATABASE_URL is not set");
    }

    cachedClient = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }

  return cachedClient;
}

export function resetDbClient(): void {
  if (cachedClient) {
    cachedClient.close();
    cachedClient = null;
  }
}
