// =============================================================
//  user.controller.js — Gestion des utilisateurs
//  Chemin : backend/src/controllers/user.controller.js
// =============================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

// Champs retournés par défaut (jamais le mot de passe)
const USER_SELECT = {
  id: true, nom: true, prenom: true,
  email: true, profil: true, region: true, createdAt: true,
  clients: { include: { client: { select: { id: true, nom: true } } } },
};

// -------------------------------------------------------------
//  GET /api/users — Liste des utilisateurs
//  SUPER_ADMIN : tous | ADMIN/MANAGER : sa région
// -------------------------------------------------------------
const getUsers = async (req, res) => {
  try {
    const { profil, region } = req.user;
    const { regionFilter, profilFilter } = req.query;

    const where = {};

    // MANAGER et TECHNICIEN ne voient que leur région
    if (profil === 'MANAGER' || profil === 'TECHNICIEN' || profil === 'ADMIN') {
      where.region = region;
    }
    // SUPER_ADMIN peut filtrer par région optionnellement
    if (profil === 'SUPER_ADMIN' && regionFilter) {
      where.region = regionFilter;
    }
    if (profilFilter) where.profil = profilFilter;

    const users = await prisma.utilisateur.findMany({
      where,
      select: USER_SELECT,
      orderBy: [{ region: 'asc' }, { nom: 'asc' }],
    });

    return res.status(200).json({ users });
  } catch (err) {
    console.error('[getUsers]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des utilisateurs.' });
  }
};

// -------------------------------------------------------------
//  GET /api/users/technicians — Liste des techniciens
//  Utilisé pour les listes déroulantes du planning
// -------------------------------------------------------------
const getTechnicians = async (req, res) => {
  try {
    const { profil, region } = req.user;
    const { regionFilter } = req.query;

    const where = { profil: 'TECHNICIEN' };

    // Restriction par région sauf pour SUPER_ADMIN
    if (profil !== 'SUPER_ADMIN') {
      where.region = region;
    } else if (regionFilter) {
      where.region = regionFilter;
    }

    const technicians = await prisma.utilisateur.findMany({
      where,
      select: { id: true, nom: true, prenom: true, region: true, email: true },
      orderBy: [{ region: 'asc' }, { nom: 'asc' }],
    });

    return res.status(200).json({ technicians });
  } catch (err) {
    console.error('[getTechnicians]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des techniciens.' });
  }
};

// -------------------------------------------------------------
//  GET /api/users/regions — Liste des régions distinctes
// -------------------------------------------------------------
const getRegions = async (_req, res) => {
  try {
    const regions = await prisma.utilisateur.findMany({
      distinct: ['region'],
      select: { region: true },
      orderBy: { region: 'asc' },
    });
    return res.status(200).json({ regions: regions.map(r => r.region) });
  } catch (err) {
    console.error('[getRegions]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des régions.' });
  }
};

// -------------------------------------------------------------
//  GET /api/users/:id — Détail d'un utilisateur
// -------------------------------------------------------------
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const { profil, region, id: currentUserId } = req.user;

    const user = await prisma.utilisateur.findUnique({
      where: { id },
      select: USER_SELECT,
    });

    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });

    // Un technicien/manager ne peut voir que sa région (ou son propre profil)
    if (profil === 'TECHNICIEN' && user.region !== region && id !== currentUserId) {
      return res.status(403).json({ message: 'Accès interdit.' });
    }

    return res.status(200).json({ user });
  } catch (err) {
    console.error('[getUserById]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération de l\'utilisateur.' });
  }
};

// -------------------------------------------------------------
//  POST /api/users — Créer un utilisateur (ADMIN+)
// -------------------------------------------------------------
const createUser = async (req, res) => {
  try {
    const { nom, prenom, email, motDePasse, profil, region, clientIds } = req.body;

    if (!nom || !prenom || !email || !motDePasse || !region) {
      return res.status(400).json({ message: 'Champs obligatoires manquants.' });
    }

    const existing = await prisma.utilisateur.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ message: 'Email déjà utilisé.' });

    const hashedPassword = await bcrypt.hash(motDePasse, 12);

    const user = await prisma.utilisateur.create({
      data: {
        nom, prenom, email,
        motDePasse: hashedPassword,
        profil: profil || 'TECHNICIEN',
        region,
        ...(clientIds?.length && {
          clients: {
            create: clientIds.map(clientId => ({ clientId })),
          },
        }),
      },
      select: USER_SELECT,
    });

    return res.status(201).json({ message: 'Utilisateur créé.', user });
  } catch (err) {
    console.error('[createUser]', err);
    return res.status(500).json({ message: 'Erreur lors de la création.' });
  }
};

// -------------------------------------------------------------
//  PUT /api/users/:id — Modifier un utilisateur
//  L'utilisateur peut modifier son propre profil, ADMIN+ peut tout modifier
// -------------------------------------------------------------
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, prenom, email, motDePasse, profil, region, clientIds } = req.body;
    const { profil: currentUserProfil, id: currentUserId } = req.user;

    const isOwner = currentUserId === id;
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(currentUserProfil);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Accès interdit.' });
    }

    const dataToUpdate = {};
    if (nom)    dataToUpdate.nom    = nom;
    if (prenom) dataToUpdate.prenom = prenom;
    if (email)  dataToUpdate.email  = email;
    if (region && isAdmin) dataToUpdate.region = region;
    if (profil && isAdmin) dataToUpdate.profil = profil;
    if (motDePasse) {
      dataToUpdate.motDePasse = await bcrypt.hash(motDePasse, 12);
    }

    // Mise à jour des clients associés (ADMIN+ seulement)
    if (clientIds && isAdmin) {
      await prisma.utilisateurClient.deleteMany({ where: { utilisateurId: id } });
      dataToUpdate.clients = {
        create: clientIds.map(clientId => ({ clientId })),
      };
    }

    const user = await prisma.utilisateur.update({
      where: { id },
      data:  dataToUpdate,
      select: USER_SELECT,
    });

    return res.status(200).json({ message: 'Utilisateur mis à jour.', user });
  } catch (err) {
    console.error('[updateUser]', err);
    return res.status(500).json({ message: 'Erreur lors de la mise à jour.' });
  }
};

// -------------------------------------------------------------
//  DELETE /api/users/:id — Supprimer un utilisateur (SUPER_ADMIN)
// -------------------------------------------------------------
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.utilisateur.delete({ where: { id } });
    return res.status(200).json({ message: 'Utilisateur supprimé.' });
  } catch (err) {
    console.error('[deleteUser]', err);
    return res.status(500).json({ message: 'Erreur lors de la suppression.' });
  }
};

module.exports = { getUsers, getTechnicians, getRegions, getUserById, createUser, updateUser, deleteUser };
