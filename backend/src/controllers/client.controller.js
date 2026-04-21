// =============================================================
//  client.controller.js — Gestion des clients
//  Chemin : backend/src/controllers/client.controller.js
// =============================================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CLIENT_SELECT = {
  id: true, nom: true, adresse: true, createdAt: true,
  managers: {
    include: { manager: { select: { id: true, nom: true, prenom: true, email: true } } },
  },
  utilisateurs: {
    include: { utilisateur: { select: { id: true, nom: true, prenom: true, profil: true, region: true } } },
  },
};

// -------------------------------------------------------------
//  GET /api/clients — Liste des clients
//  SUPER_ADMIN : tous | ADMIN : ses clients | MANAGER/TECH : ses clients
// -------------------------------------------------------------
const getClients = async (req, res) => {
  try {
    const { id: userId, profil } = req.user;

    let clients;

    if (profil === 'SUPER_ADMIN') {
      // Voit tous les clients
      clients = await prisma.client.findMany({
        select: CLIENT_SELECT,
        orderBy: { nom: 'asc' },
      });
    } else {
      // Ne voit que les clients auxquels il est associé
      clients = await prisma.client.findMany({
        where: {
          OR: [
            { utilisateurs: { some: { utilisateurId: userId } } },
            { managers:     { some: { managerId:     userId } } },
          ],
        },
        select:  CLIENT_SELECT,
        orderBy: { nom: 'asc' },
      });
    }

    return res.status(200).json({ clients });
  } catch (err) {
    console.error('[getClients]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des clients.' });
  }
};

// -------------------------------------------------------------
//  GET /api/clients/:id — Détail d'un client
// -------------------------------------------------------------
const getClientById = async (req, res) => {
  try {
    const { id } = req.params;
    const { id: userId, profil } = req.user;

    const client = await prisma.client.findUnique({
      where:  { id },
      select: CLIENT_SELECT,
    });

    if (!client) return res.status(404).json({ message: 'Client introuvable.' });

    // Vérification d'accès pour les rôles non-admin
    if (profil !== 'SUPER_ADMIN' && profil !== 'ADMIN') {
      const hasAccess =
        client.utilisateurs.some(u => u.utilisateur.id === userId) ||
        client.managers.some(m => m.manager.id === userId);
      if (!hasAccess) return res.status(403).json({ message: 'Accès interdit.' });
    }

    return res.status(200).json({ client });
  } catch (err) {
    console.error('[getClientById]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération du client.' });
  }
};

// -------------------------------------------------------------
//  POST /api/clients — Créer un client (ADMIN+)
// -------------------------------------------------------------
const createClient = async (req, res) => {
  try {
    const { nom, adresse, managerIds, utilisateurIds } = req.body;

    if (!nom || !adresse) {
      return res.status(400).json({ message: 'Nom et adresse obligatoires.' });
    }

    const client = await prisma.client.create({
      data: {
        nom,
        adresse,
        ...(managerIds?.length && {
          managers: { create: managerIds.map(managerId => ({ managerId })) },
        }),
        ...(utilisateurIds?.length && {
          utilisateurs: { create: utilisateurIds.map(utilisateurId => ({ utilisateurId })) },
        }),
      },
      select: CLIENT_SELECT,
    });

    return res.status(201).json({ message: 'Client créé.', client });
  } catch (err) {
    console.error('[createClient]', err);
    return res.status(500).json({ message: 'Erreur lors de la création du client.' });
  }
};

// -------------------------------------------------------------
//  PUT /api/clients/:id — Modifier un client (ADMIN+)
// -------------------------------------------------------------
const updateClient = async (req, res) => {
  try {
    const { id } = req.params;
    const { nom, adresse, managerIds, utilisateurIds } = req.body;

    const dataToUpdate = {};
    if (nom)    dataToUpdate.nom    = nom;
    if (adresse) dataToUpdate.adresse = adresse;

    // Reconstruire les associations si fournies
    if (managerIds) {
      await prisma.clientManager.deleteMany({ where: { clientId: id } });
      dataToUpdate.managers = { create: managerIds.map(managerId => ({ managerId })) };
    }
    if (utilisateurIds) {
      await prisma.utilisateurClient.deleteMany({ where: { clientId: id } });
      dataToUpdate.utilisateurs = { create: utilisateurIds.map(utilisateurId => ({ utilisateurId })) };
    }

    const client = await prisma.client.update({
      where:  { id },
      data:   dataToUpdate,
      select: CLIENT_SELECT,
    });

    return res.status(200).json({ message: 'Client mis à jour.', client });
  } catch (err) {
    console.error('[updateClient]', err);
    return res.status(500).json({ message: 'Erreur lors de la mise à jour.' });
  }
};

// -------------------------------------------------------------
//  DELETE /api/clients/:id — Supprimer un client (SUPER_ADMIN)
// -------------------------------------------------------------
const deleteClient = async (req, res) => {
  try {
    const { id } = req.params;

    // Vérifier qu'aucun planning actif n'est lié
    const activePlanning = await prisma.planification.findFirst({
      where: { clientId: id, dateHeureFin: { gte: new Date() } },
    });
    if (activePlanning) {
      return res.status(409).json({
        message: 'Impossible de supprimer : des planifications actives existent pour ce client.',
      });
    }

    await prisma.client.delete({ where: { id } });
    return res.status(200).json({ message: 'Client supprimé.' });
  } catch (err) {
    console.error('[deleteClient]', err);
    return res.status(500).json({ message: 'Erreur lors de la suppression.' });
  }
};

module.exports = { getClients, getClientById, createClient, updateClient, deleteClient };
