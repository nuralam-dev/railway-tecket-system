import type { Db } from 'mongodb';
import { MongoClient } from 'mongodb';

let client: MongoClient | undefined;
let databaseName = 'railway_ticket_system';

export async function connectDatabase(uri: string, name: string): Promise<void> {
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  databaseName = name;

  try {
    await client.connect();
    const database = client.db(databaseName);
    await database.command({ ping: 1 });
    const topology = await database.admin().command({ hello: 1 });
    if (typeof topology.setName !== 'string') {
      throw new Error('MongoDB replica set required.');
    }
  } catch {
    await closeDatabase();
    throw new Error('MongoDB connection or replica-set verification failed.');
  }
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = undefined;
  }
}

/** The connected database handle (AD-03: shared config, no module internals). */
export function getDatabase(): Db {
  if (!client) {
    throw new Error('Database is not connected.');
  }
  return client.db(databaseName);
}
