// =============================================================
//  planning.controller.js — Gestion des planifications
//  Chemin : backend/src/controllers/planning.controller.js
// =============================================================

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const PLANNING_SELECT = {
  id: true, dateHeureDebut: true, dateHeureFin: true,
  typePrestation: true, statut: true, description: true, createdAt: true,
  client:      { select: { id: true, nom: true, adresse: true } },
  utilisateur: { select: { id: true, nom: true, prenom: true, region: true, profil: true } },
};

const STATUT_COLOR = {
  PREVISIONNEL:  '#6366F1',
  VALIDE:        '#16A34A',
  ANNULE:        '#DC2626',
  FORMATION:     '#D97706',
  CONGES:        '#9333EA',
  ARRET_MALADIE: '#64748B',
};

const buildWhereClause = async (user, query) => {
  const { id: userId, profil, region } = user;
  const { start, end, utilisateurId, clientId } = query;
  const where = {};
  if (start || end) {
    where.dateHeureDebut = {};
    if (start) where.dateHeureDebut.gte = new Date(start);
    if (end)   where.dateHeureDebut.lte = new Date(end);
  }
  if (utilisateurId) where.utilisateurId = utilisateurId;
  if (clientId)      where.clientId      = clientId;
  if (profil === 'SUPER_ADMIN') {
  } else if (profil === 'ADMIN') {
    const clientIds = await prisma.utilisateurClient.findMany({
      where: { utilisateurId: userId }, select: { clientId: true },
    });
    where.clientId = { in: clientIds.map(c => c.clientId) };
  } else {
    where.utilisateur = { region };
  }
  return where;
};

const getPlannings = async (req, res) => {
  try {
    const where = await buildWhereClause(req.user, req.query);
    const plannings = await prisma.planification.findMany({
      where, select: PLANNING_SELECT, orderBy: { dateHeureDebut: 'asc' },
    });
    const events = plannings.map(p => ({
      id: p.id, title: `${p.typePrestation} — ${p.client.nom}`,
      start: p.dateHeureDebut, end: p.dateHeureFin, resourceId: p.utilisateur.id,
      color: STATUT_COLOR[p.statut] || STATUT_COLOR.PREVISIONNEL,
      extendedProps: {
        typePrestation: p.typePrestation, statut: p.statut,
        description: p.description, client: p.client,
        utilisateur: p.utilisateur, createdAt: p.createdAt,
      },
    }));
    return res.status(200).json({ events, total: events.length });
  } catch (err) {
    console.error('[getPlannings]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération des planifications.' });
  }
};

const getPlanningById = async (req, res) => {
  try {
    const planning = await prisma.planification.findUnique({
      where: { id: req.params.id }, select: PLANNING_SELECT,
    });
    if (!planning) return res.status(404).json({ message: 'Planification introuvable.' });
    return res.status(200).json({ planning });
  } catch (err) {
    console.error('[getPlanningById]', err);
    return res.status(500).json({ message: 'Erreur.' });
  }
};

const createPlanning = async (req, res) => {
  try {
    const { dateHeureDebut, dateHeureFin, typePrestation, statut, description, clientId, utilisateurId } = req.body;
    if (!dateHeureDebut || !dateHeureFin || !typePrestation || !clientId || !utilisateurId)
      return res.status(400).json({ message: 'Champs obligatoires manquants.' });
    if (new Date(dateHeureDebut) >= new Date(dateHeureFin))
      return res.status(400).json({ message: 'La date de début doit être antérieure à la fin.' });

    const skipOverlap = ['ANNULE', 'CONGES', 'ARRET_MALADIE'].includes(statut);
    if (!skipOverlap) {
      const overlap = await prisma.planification.findFirst({
        where: {
          utilisateurId, statut: { notIn: ['ANNULE'] },
          OR: [
            { dateHeureDebut: { lte: new Date(dateHeureDebut) }, dateHeureFin: { gt:  new Date(dateHeureDebut) } },
            { dateHeureDebut: { lt:  new Date(dateHeureFin)   }, dateHeureFin: { gte: new Date(dateHeureFin)   } },
            { dateHeureDebut: { gte: new Date(dateHeureDebut) }, dateHeureFin: { lte: new Date(dateHeureFin)   } },
          ],
        },
      });
      if (overlap) return res.status(409).json({ message: 'Ce technicien a déjà une planification sur ce créneau.' });
    }

    const planning = await prisma.planification.create({
      data: {
        dateHeureDebut: new Date(dateHeureDebut), dateHeureFin: new Date(dateHeureFin),
        typePrestation, statut: statut || 'PREVISIONNEL',
        description: description || null, clientId, utilisateurId,
      },
      select: PLANNING_SELECT,
    });
    return res.status(201).json({ message: 'Planification créée.', planning });
  } catch (err) {
    console.error('[createPlanning]', err);
    return res.status(500).json({ message: 'Erreur lors de la création.' });
  }
};

const updatePlanning = async (req, res) => {
  try {
    const { id } = req.params;
    const { dateHeureDebut, dateHeureFin, typePrestation, statut, description, clientId, utilisateurId } = req.body;
    const existing = await prisma.planification.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ message: 'Planification introuvable.' });
    const planning = await prisma.planification.update({
      where: { id },
      data: {
        ...(dateHeureDebut  && { dateHeureDebut: new Date(dateHeureDebut) }),
        ...(dateHeureFin    && { dateHeureFin:   new Date(dateHeureFin)   }),
        ...(typePrestation  && { typePrestation }),
        ...(statut          && { statut }),
        ...(description !== undefined && { description }),
        ...(clientId        && { clientId }),
        ...(utilisateurId   && { utilisateurId }),
      },
      select: PLANNING_SELECT,
    });
    return res.status(200).json({ message: 'Mise à jour effectuée.', planning });
  } catch (err) {
    console.error('[updatePlanning]', err);
    return res.status(500).json({ message: 'Erreur lors de la mise à jour.' });
  }
};

const deletePlanning = async (req, res) => {
  try {
    await prisma.planification.delete({ where: { id: req.params.id } });
    return res.status(200).json({ message: 'Planification supprimée.' });
  } catch (err) {
    console.error('[deletePlanning]', err);
    return res.status(500).json({ message: 'Erreur.' });
  }
};

module.exports = { getPlannings, getPlanningById, createPlanning, updatePlanning, deletePlanning };
