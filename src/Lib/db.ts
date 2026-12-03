



import { MongoClient, type MongoClientOptions } from "mongodb";

const uri = process.env.MONGODB_URI||"mongodb+srv://admin:KLWwnX3yKGrnPn4W@cluster0.pbueca9.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0" ;
;

if (!uri) {
  throw new Error("MONGODB_URI is missing from environment variables");
}

const options: MongoClientOptions = {
  maxPoolSize: 30,
  minPoolSize: 0,
  maxConnecting: 5,
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10000,
  waitQueueTimeoutMS: 10000,
  retryWrites: true,
};

type MongoGlobal = typeof globalThis & {
  _mongoClient?: MongoClient;
  _mongoClientPromise?: Promise<MongoClient>;
};

const globalMongo = globalThis as MongoGlobal;

const client =
  globalMongo._mongoClient ?? new MongoClient(uri, options);

if (!globalMongo._mongoClient) {
  globalMongo._mongoClient = client;
}

const clientPromise =
  globalMongo._mongoClientPromise ??
  client.connect().catch((error) => {
    globalMongo._mongoClientPromise = undefined;
    globalMongo._mongoClient = undefined;
    throw error;
  });

globalMongo._mongoClientPromise = clientPromise;

export default clientPromise;
