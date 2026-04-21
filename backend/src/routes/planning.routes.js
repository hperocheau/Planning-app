// =============================================================
//  planning.routes.js — Routes planification
//  Chemin : backend/src/routes/planning.routes.js
// =============================================================

const express = require('express');
const router  = express.Router();
const {
  getPlannings, getPlanningById, createPlanning, updatePlanning, deletePlanning,
} = require('../controllers/planning.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

router.use(verifyToken);

// Tous les rôles peuvent lire (filtré selon le rôle dans le contrôleur)
router.get('/',       getPlannings);
router.get('/:id',    getPlanningById);

// Création, modification, suppression : MANAGER minimum
router.post('/',      requireRole('MANAGER'), createPlanning);
router.put('/:id',    requireRole('MANAGER'), updatePlanning);
router.delete('/:id', requireRole('MANAGER'), deletePlanning);

module.exports = router;
