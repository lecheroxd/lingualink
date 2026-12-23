/**
 * Test helpers: starts the API on a random port with a fresh in-memory database.
 */
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = 'test-secret-only-for-the-automated-tests';

const app = require('../../src/app');
const { initDatabase } = require('../../src/db');

async function startServer() {
  initDatabase({ withSeed: true });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

  async function request(method, path, { token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const json = text ? JSON.parse(text) : null;
    // Unified body { code, message, data }: data is exposed directly for short assertions
    return { status: response.status, body: json, code: json?.code, message: json?.message, data: json?.data ?? null };
  }

  async function login(email, password = 'Password@123') {
    const response = await request('POST', '/auth/login', { body: { email, password } });
    return response.data.token;
  }

  return { server, request, login, baseUrl };
}

module.exports = { startServer };
