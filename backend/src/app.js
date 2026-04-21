// =============================================================
//  app.js — Point d'entrée du serveur Express
//  Chemin : backend/src/app.js
// =============================================================

const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const authRoutes      = require('./routes/auth.routes');
const userRoutes      = require('./routes/user.routes');
const clientRoutes    = require('./routes/client.routes');
const planningRoutes  = require('./routes/planning.routes');

const app  = express();
const PORT = process.env.PORT || 3001;

// -------------------------------------------------------------
//  Middlewares globaux
// -------------------------------------------------------------

// CORS : autorise uniquement le frontend défini dans .env
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

// Parse les requêtes JSON
app.use(express.json());

// Log simple des requêtes entrantes (utile en développement)
if (process.env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// -------------------------------------------------------------
//  Routes API
// -------------------------------------------------------------

app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/clients',   clientRoutes);
app.use('/api/planning',  planningRoutes);

// Route de santé — utile pour vérifier que le serveur tourne
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// -------------------------------------------------------------
//  Gestion des erreurs globale
// -------------------------------------------------------------

// Route inconnue
app.use((_req, res) => {
  res.status(404).json({ message: 'Route introuvable.' });
});

// Erreurs non capturées
app.use((err, _req, res, _next) => {
  console.error('[Erreur serveur]', err);
  res.status(err.status || 500).json({
    message: err.message || 'Erreur interne du serveur.',
  });
});

// -------------------------------------------------------------
//  Démarrage du serveur
// -------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`✅  Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📦  Environnement : ${process.env.NODE_ENV}`);
});

module.exports = app;
