// =============================================================
//  seed.js — Données de test
//  Chemin : backend/prisma/seed.js
//  Commande : npm run db:seed
// =============================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt           = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Début du seed...');

  // Hash commun pour tous les comptes de test : "password123"
  const pwd = await bcrypt.hash('password123', 12);

  // ----------------------------------------------------------
  //  Utilisateurs
  // ----------------------------------------------------------
  const superAdmin = await prisma.utilisateur.upsert({
    where:  { email: 'superadmin@planning.fr' },
    update: {},
    create: {
      nom: 'Admin', prenom: 'Super',
      email: 'superadmin@planning.fr',
      motDePasse: pwd, profil: 'SUPER_ADMIN', region: 'National',
    },
  });

  const manager = await prisma.utilisateur.upsert({
    where:  { email: 'manager.idf@planning.fr' },
    update: {},
    create: {
      nom: 'Dupont', prenom: 'Claire',
      email: 'manager.idf@planning.fr',
      motDePasse: pwd, profil: 'MANAGER', region: 'Ile-de-France',
    },
  });

  const tech1 = await prisma.utilisateur.upsert({
    where:  { email: 'tech1.idf@planning.fr' },
    update: {},
    create: {
      nom: 'Martin', prenom: 'Lucas',
      email: 'tech1.idf@planning.fr',
      motDePasse: pwd, profil: 'TECHNICIEN', region: 'Ile-de-France',
    },
  });

  const tech2 = await prisma.utilisateur.upsert({
    where:  { email: 'tech2.idf@planning.fr' },
    update: {},
    create: {
      nom: 'Bernard', prenom: 'Léa',
      email: 'tech2.idf@planning.fr',
      motDePasse: pwd, profil: 'TECHNICIEN', region: 'Ile-de-France',
    },
  });

  // ----------------------------------------------------------
  //  Clients
  // ----------------------------------------------------------
  const client1 = await prisma.client.upsert({
    where:  { id: 'client-seed-1' },
    update: {},
    create: {
      id:      'client-seed-1',
      nom:     'Société Acme',
      adresse: '12 rue de la Paix, 75001 Paris',
    },
  });

  const client2 = await prisma.client.upsert({
    where:  { id: 'client-seed-2' },
    update: {},
    create: {
      id:      'client-seed-2',
      nom:     'Entreprise Beta',
      adresse: '5 avenue Montaigne, 75008 Paris',
    },
  });

  // ----------------------------------------------------------
  //  Associations Utilisateur <-> Client
  // ----------------------------------------------------------
  await prisma.utilisateurClient.upsert({
    where:  { utilisateurId_clientId: { utilisateurId: tech1.id, clientId: client1.id } },
    update: {},
    create: { utilisateurId: tech1.id, clientId: client1.id },
  });

  await prisma.utilisateurClient.upsert({
    where:  { utilisateurId_clientId: { utilisateurId: tech2.id, clientId: client1.id } },
    update: {},
    create: { utilisateurId: tech2.id, clientId: client1.id },
  });

  await prisma.utilisateurClient.upsert({
    where:  { utilisateurId_clientId: { utilisateurId: tech1.id, clientId: client2.id } },
    update: {},
    create: { utilisateurId: tech1.id, clientId: client2.id },
  });

  // ----------------------------------------------------------
  //  Manager <-> Client
  // ----------------------------------------------------------
  await prisma.clientManager.upsert({
    where:  { clientId_managerId: { clientId: client1.id, managerId: manager.id } },
    update: {},
    create: { clientId: client1.id, managerId: manager.id },
  });

  // ----------------------------------------------------------
  //  Planifications de test
  // ----------------------------------------------------------
  const now = new Date();
  await prisma.planification.createMany({
    skipDuplicates: true,
    data: [
      {
        dateHeureDebut: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8, 0),
        dateHeureFin:   new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0),
        typePrestation: 'MS',
        description:    'Maintenance préventive trimestrielle',
        clientId:       client1.id,
        utilisateurId:  tech1.id,
      },
      {
        dateHeureDebut: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 14, 0),
        dateHeureFin:   new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 18, 0),
        typePrestation: 'PR',
        description:    'Remplacement équipement réseau',
        clientId:       client2.id,
        utilisateurId:  tech2.id,
      },
    ],
  });

  console.log('✅ Seed terminé !');
  console.log('');
  console.log('Comptes de test (mot de passe : password123)');
  console.log('  superadmin@planning.fr  — SUPER_ADMIN');
  console.log('  manager.idf@planning.fr — MANAGER');
  console.log('  tech1.idf@planning.fr   — TECHNICIEN');
  console.log('  tech2.idf@planning.fr   — TECHNICIEN');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
