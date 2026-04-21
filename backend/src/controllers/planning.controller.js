// =============================================================
//  planning.controller.js — Gestion des planifications
//  Chemin : backend/src/controllers/planning.controller.js
// =============================================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PLANNING_SELECT = {
  id: true,
  dateHeureDebut: true,
  dateHeureFin:   true,
  typePrestation: true,
  description:    true,
  createdAt:      true,
  client: {
    select: { id: true, nom: true, adresse: true },
  },
  utilisateur: {
    select: { id: true, nom: true, prenom: true, region: true, profil: true },
  },
};

// -------------------------------------------------------------
//  Helpers
// -------------------------------------------------------------

/**
 * Construit le filtre WHERE selon le rôle de l'utilisateur connecté.
 * - SUPER_ADMIN   : tout voir
 * - ADMIN         : ses clients seulement
 * - MANAGER       : son équipe (même région)
 * - TECHNICIEN    : son planning + son équipe (même région)
 */
const buildWhereClause = async (user, query) => {
  const { id: userId, profil, region } = user;
  const { start, end, utilisateurId, clientId } = query;

  const where = {};

  // Filtre temporel
  if (start || end) {
    where.dateHeureDebut = {};
    if (start) where.dateHeureDebut.gte = new Date(start);
    if (end)   where.dateHeureDebut.lte = new Date(end);
  }

  // Filtre technicien spécifique (ex: clic sur une ligne du planning)
  if (utilisateurId) where.utilisateurId = utilisateurId;

  // Filtre client
  if (clientId) where.clientId = clientId;

  // Restriction par rôle
  if (profil === 'SUPER_ADMIN') {
    // Aucune restriction
  } else if (profil === 'ADMIN') {
    // Seulement les plannings des clients associés à cet admin
    const clientIds = await prisma.utilisateurClient.findMany({
      where:  { utilisateurId: userId },
      select: { clientId: true },
    });
    where.clientId = { in: clientIds.map(c => c.clientId) };
  } else {
    // MANAGER et TECHNICIEN : même région uniquement
    where.utilisateur = { region };
  }

  return where;
};

// -------------------------------------------------------------
//  GET /api/planning — Liste des planifications
// -------------------------------------------------------------
const getPlannings = async (req, res) => {
  try {
    const where = await buildWhereClause(req.user, req.query);

    const plannings = await prisma.planification.findMany({
      where,
      select:  PLANNING_SELECT,
      orderBy: { dateHeureDebut: 'asc' },
    });

    // Format adapté à FullCalendar (resourceTimelineWeek)
    const events = plannings.map(p => ({
      id:             p.id,
      title:          `${p.typePrestation} — ${p.client.nom}`,
      start:          p.dateHeureDebut,
      end:            p.dateHeureFin,
      resourceId:     p.utilisateur.id,
      extendedProps: {
        typePrestation: p.typePrestation,
        description:    p.description,
        client:         p.client,
        utilisateur:    p.utilisateur,
        createdAt:      p.createdAt,
      },
      color: p.typePrestation === 'MS' ? '#4F46E5' : '#0891B2',
    }));

    return res.status(200).json({ events, total: events.length });
  } catch (err) {
    console.error('[getPlannings]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des planifications.' });
  }
};

// -------------------------------------------------------------
//  GET /api/planning/:id — Détail d'une planification
// -------------------------------------------------------------
const getPlanningById = async (req, res) => {
  try {
    const { id } = req.params;

    const planning = await prisma.planification.findUnique({
      where:  { id },
      select: PLANNING_SELECT,
    });

    if (!planning) return res.status(404).json({ message: 'Planification introuvable.' });

    return res.status(200).json({ planning });
  } catch (err) {
    console.error('[getPlanningById]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération.' });
  }
};

// -------------------------------------------------------------
//  POST /api/planning — Créer une planification
//  MANAGER+ peuvent créer, TECHNICIEN ne peut pas
// -------------------------------------------------------------
const createPlanning = async (req, res) => {
  try {
    const {
      dateHeureDebut, dateHeureFin,
      typePrestation, description,
      clientId, utilisateurId,
    } = req.body;

    // Validation
    if (!dateHeureDebut || !dateHeureFin || !typePrestation || !clientId || !utilisateurId) {
      return res.status(400).json({
        message: 'Champs obligatoires : dateHeureDebut, dateHeureFin, typePrestation, clientId, utilisateurId.',
      });
    }
    if (new Date(dateHeureDebut) >= new Date(dateHeureFin)) {
      return res.status(400).json({ message: 'La date de début doit être antérieure à la date de fin.' });
    }

    // Vérification de chevauchement pour ce technicien
    const overlap = await prisma.planification.findFirst({
      where: {
        utilisateurId,
        OR: [
          {
            dateHeureDebut: { lte: new Date(dateHeureDebut) },
            dateHeureFin:   { gt:  new Date(dateHeureDebut) },
          },
          {
            dateHeureDebut: { lt: new Date(dateHeureFin) },
            dateHeureFin:   { gte: new Date(dateHeureFin) },
          },
          {
            dateHeureDebut: { gte: new Date(dateHeureDebut) },
            dateHeureFin:   { lte: new Date(dateHeureFin) },
          },
        ],
      },
    });

    if (overlap) {
      return res.status(409).json({
        message: 'Ce technicien a déjà une planification sur ce créneau.',
      });
    }

    const planning = await prisma.planification.create({
      data: {
        dateHeureDebut: new Date(dateHeureDebut),
        dateHeureFin:   new Date(dateHeureFin),
        typePrestation,
        description:    description || null,
        clientId,
        utilisateurId,
      },
      select: PLANNING_SELECT,
    });

    return res.status(201).json({ message: 'Planification créée.', planning });
  } catch (err) {
    console.error('[createPlanning]', err);
    return res.status(500).json({ message: 'Erreur lors de la création.' });
  }
};

// -------------------------------------------------------------
//  PUT /api/planning/:id — Modifier une planification (MANAGER+)
// -------------------------------------------------------------
const updatePlanning = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateHeureDebut, dateHeureFin, typePrestation, description, clientId, utilisateurId } = req.body;

    const existing = await prisma.planification.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Planification introuvable.' });

    const planning = await prisma.planification.update({
      where: { id },
      data: {
        ...(dateHeureDebut && { dateHeureDebut: new Date(dateHeureDebut) }),
        ...(dateHeureFin   && { dateHeureFin:   new Date(dateHeureFin)   }),
        ...(typePrestation && { typePrestation }),
        ...(description !== undefined && { description }),
        ...(clientId       && { clientId }),
        ...(utilisateurId  && { utilisateurId }),
      },
      select: PLANNING_SELECT,
    });

    return res.status(200).json({ message: 'Planification mise à jour.', planning });
  } catch (err) {
    console.error('[updatePlanning]', err);
    return res.status(500).json({ message: 'Erreur lors de la mise à jour.' });
  }
};

// -------------------------------------------------------------
//  DELETE /api/planning/:id — Supprimer une planification (MANAGER+)
// -------------------------------------------------------------
const deletePlanning = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.planification.delete({ where: { id } });
    return res.status(200).json({ message: 'Planification supprimée.' });
  } catch (err) {
    console.error('[deletePlanning]', err);
    return res.status(500).json({ message: 'Erreur lors de la suppression.' });
  }
};

module.exports = { getPlannings, getPlanningById, createPlanning, updatePlanning, deletePlanning };
