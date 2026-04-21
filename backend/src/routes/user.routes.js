// =============================================================
//  user.routes.js — Routes utilisateurs
//  Chemin : backend/src/routes/user.routes.js
// =============================================================

const express = require('express');
const router  = express.Router();
const {
  getUsers, getTechnicians, getRegions,
  getUserById, createUser, updateUser, deleteUser,
} = require('../controllers/user.controller');
const { verifyToken }                    = require('../middlewares/auth.middleware');
const { requireRole, requireOwnerOrRole } = require('../middlewares/role.middleware');

router.use(verifyToken);

router.get('/regions',     getRegions);
router.get('/technicians', getTechnicians);
router.get('/',            requireRole('MANAGER'), getUsers);
router.get('/:id',         getUserById);
router.post('/',           requireRole('ADMIN'), createUser);
router.put('/:id',         requireOwnerOrRole('ADMIN'), updateUser);
router.delete('/:id',      requireRole('SUPER_ADMIN'), deleteUser);

module.exports = router;
