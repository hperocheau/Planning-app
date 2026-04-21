// =============================================================
//  auth.middleware.js — Vérification du token JWT
//  Chemin : backend/src/middlewares/auth.middleware.js
// =============================================================

const jwt = require('jsonwebtoken');

/**
 * Middleware qui vérifie la présence et la validité du token JWT.
 * Si valide, injecte l'objet `req.user` avec les infos du token
 * (id, email, profil, region) pour les middlewares suivants.
 */
const verifyToken = (req, res, next) => {
  // Le token est attendu dans le header : Authorization: Bearer <token>
  const authHeader = req.headers['authorization'];
  const token      = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Accès refusé. Token manquant.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, profil, region, iat, exp }
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Token invalide ou expiré.' });
  }
};

module.exports = { verifyToken };
