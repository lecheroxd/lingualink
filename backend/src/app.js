/**
 * Express application: middleware and route registration.
 * Request flow: route -> middleware (auth, RBAC) -> controller -> service -> mapper -> SQLite.
 * Exported separately from server.js so the API tests can use it without a network port.
 */
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('../openapi.json');
const cors = require('cors');
const config = require('./config');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const languageRoutes = require('./routes/languages.routes');
const partnerRoutes = require('./routes/partners.routes');
const connectionRoutes = require('./routes/connections.routes');
const messageRoutes = require('./routes/messages.routes');
const { reportsRouter, adminReportsRouter } = require('./routes/reports.routes');
const adminRoutes = require('./routes/admin.routes');
const publicRoutes = require('./routes/public.routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const securityHeaders = require('./middleware/securityHeaders');
const { ok } = require('./utils/response');

const app = express();
// Do not tell clients which framework the server uses
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));

// The API has no page of its own: opening http://localhost:5000 shows the API documentation
app.get('/', (req, res) => res.redirect('/api/docs'));

app.get('/api/health', (req, res) => ok(res, { status: 'up' }));

// Interactive API documentation (Swagger UI) generated from the API contract
app.get('/api/openapi.json', (req, res) => res.json(openApiSpec));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'LinguaLink API' }));

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/languages', languageRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reports', reportsRouter);
app.use('/api/admin/reports', adminReportsRouter);
app.use('/api/admin', adminRoutes);
app.use('/api', partnerRoutes); // /api/partners and /api/dashboard

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
