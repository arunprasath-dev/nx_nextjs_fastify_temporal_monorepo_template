import { Connection, Client } from '@temporalio/client';
import { config } from '@repo/config';

let connection: Connection | undefined;
let connectionPromise: Promise<Connection> | undefined;
let client: Client | undefined;
let clientPromise: Promise<Client> | undefined;

export async function getTemporalConnection(): Promise<Connection> {
  if (connection) return connection;
  if (!connectionPromise) {
    connectionPromise = Connection.connect({ address: config.temporal.address })
      .then((conn) => {
        connection = conn;
        return conn;
      })
      .finally(() => {
        // Clear the promise so subsequent calls use the cached connection
        connectionPromise = undefined;
      });
  }
  return connectionPromise;
}

export async function getTemporalClient(): Promise<Client> {
  if (client) return client;
  if (!clientPromise) {
    clientPromise = getTemporalConnection()
      .then((conn) => new Client({ connection: conn }))
      .then((c) => {
        client = c;
        return c;
      })
      .finally(() => {
        clientPromise = undefined;
      });
  }
  return clientPromise;
}

export async function closeTemporal() {
  // Drop the cached client; connection will be closed below
  client = undefined;
  if (connection) {
    await connection.close();
    connection = undefined;
  }
}
