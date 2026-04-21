// =============================================================
//  client.routes.js — Routes clients
//  Chemin : backend/src/routes/client.routes.js
// =============================================================

const express = require('express');
const router  = express.Router();
const {
  getClients, getClientById, createClient, updateClient, deleteClient,
} = require('../controllers/client.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/role.middleware');

router.use(verifyToken);

router.get('/',       getClients);
router.get('/:id',    getClientById);
router.post('/',      requireRole('ADMIN'), createClient);
router.put('/:id',    requireRole('ADMIN'), updateClient);
router.delete('/:id', requireRole('SUPER_ADMIN'), deleteClient);

module.exports = router;
