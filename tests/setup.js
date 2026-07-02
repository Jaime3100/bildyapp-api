process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? 'test_access_secret_very_long';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? 'test_refresh_secret_very_long';
process.env.JWT_ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN ?? '15m';
process.env.JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN ?? '7d';
process.env.BCRYPT_SALT_ROUNDS = '4';
process.env.APP_URL = 'http://localhost:3000';

let mongod;
let mongoose;

beforeAll(async () => {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const database = await import('../src/config/database.js');
  const mongooseModule = await import('mongoose');

  mongoose = mongooseModule.default;
  mongod = await MongoMemoryServer.create();
  await database.connectDatabase(mongod.getUri());
});

afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  const database = await import('../src/config/database.js');
  await database.disconnectDatabase();
  if (mongod) await mongod.stop();
});
