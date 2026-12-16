// Runs before every test file so config/env.ts validates cleanly without a real .env file.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/printcraft-test';
process.env.BETTER_AUTH_SECRET = 'test-better-auth-secret-at-least-32-chars-long';
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
process.env.CLIENT_URL = 'http://localhost:3000';
