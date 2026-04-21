// =============================================================
//  auth.routes.js — Routes d'authentification
//  Chemin : backend/src/routes/auth.routes.js
// =============================================================

const express    = require('express');
const router     = express.Router();
const { register, login, me } = require('../controllers/auth.controller');
const { verifyToken }         = require('../middlewares/auth.middleware');

// POST /api/auth/register — Créer un compte (protégé en prod par SUPER_ADMIN)
router.post('/register', register);

// POST /api/auth/login — Se connecter, reçoit un JWT en retour
router.post('/login', login);

// GET  /api/auth/me — Infos de l'utilisateur connecté (token requis)
router.get('/me', verifyToken, me);

module.exports = router;
