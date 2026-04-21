// =============================================================
//  role.middleware.js — Contrôle des droits par rôle (RBAC)
//  Chemin : backend/src/middlewares/role.middleware.js
// =============================================================

/**
 * Hiérarchie des rôles (du plus bas au plus haut).
 * Un rôle de niveau N a automatiquement accès aux routes
 * de niveau N-1 et inférieur.
 */
const ROLE_HIERARCHY = {
  TECHNICIEN:  1,
  MANAGER:     2,
  ADMIN:       3,
  SUPER_ADMIN: 4,
};

/**
 * Middleware factory : vérifie que l'utilisateur connecté
 * possède au moins le rôle requis.
 *
 * Usage dans une route :
 *   router.get('/users', verifyToken, requireRole('ADMIN'), controller)
 *
 * @param {string} roleMinimum - Rôle minimum requis (ex: 'MANAGER')
 */
const requireRole = (roleMinimum) => (req, res, next) => {
  const userRole    = req.user?.profil;
  const userLevel   = ROLE_HIERARCHY[userRole]   ?? 0;
  const targetLevel = ROLE_HIERARCHY[roleMinimum] ?? 99;

  if (userLevel >= targetLevel) {
    return next();
  }

  return res.status(403).json({
    message: `Accès interdit. Rôle requis : ${roleMinimum}.`,
  });
};

/**
 * Middleware : vérifie que l'utilisateur est bien le propriétaire
 * de la ressource OU qu'il a un rôle suffisant.
 *
 * Usage : protéger une route de modification de profil
 *   router.put('/:id', verifyToken, requireOwnerOrRole('MANAGER'), controller)
 *
 * @param {string} roleMinimum - Rôle minimum pour bypass l'ownership
 */
const requireOwnerOrRole = (roleMinimum) => (req, res, next) => {
  const userRole    = req.user?.profil;
  const userLevel   = ROLE_HIERARCHY[userRole]   ?? 0;
  const targetLevel = ROLE_HIERARCHY[roleMinimum] ?? 99;
  const isOwner     = req.user?.id === req.params.id;

  if (isOwner || userLevel >= targetLevel) {
    return next();
  }

  return res.status(403).json({
    message: 'Accès interdit. Vous ne pouvez modifier que votre propre ressource.',
  });
};

/**
 * Middleware : vérifie que l'utilisateur accède à une ressource
 * de sa région OU qu'il a un rôle suffisant (ADMIN ou SUPER_ADMIN).
 *
 * Usage : limiter la vue planning par région
 */
const requireSameRegionOrRole = (roleMinimum) => (req, res, next) => {
  const userRole     = req.user?.profil;
  const userLevel    = ROLE_HIERARCHY[userRole]   ?? 0;
  const targetLevel  = ROLE_HIERARCHY[roleMinimum] ?? 99;
  const targetRegion = req.query.region || req.body.region;

  // SUPER_ADMIN et ADMIN voient tout
  if (userLevel >= targetLevel) {
    return next();
  }

  // Les autres ne voient que leur région
  if (targetRegion && targetRegion !== req.user?.region) {
    return res.status(403).json({
      message: 'Accès interdit. Vous ne pouvez accéder qu\'aux ressources de votre région.',
    });
  }

  return next();
};

module.exports = { requireRole, requireOwnerOrRole, requireSameRegionOrRole };
