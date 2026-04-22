// =============================================================
//  seed.js — Jeu de données enrichi
//  Chemin : backend/prisma/seed.js
//  Commande : npm run db:seed
// =============================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt           = require('bcryptjs');
const prisma           = new PrismaClient();

async function main() {
  console.log('🌱 Début du seed enrichi...\n');
  const pwd = await bcrypt.hash('password123', 12);

  // ============================================================
  //  SUPER ADMIN
  // ============================================================
  const superAdmin = await upsertUser(prisma, {
    email: 'superadmin@planning.fr',
    nom: 'Admin', prenom: 'Super',
    profil: 'SUPER_ADMIN', region: 'National', pwd,
  });

  // ============================================================
  //  RÉGIONS, MANAGERS & TECHNICIENS
  // ============================================================

  // --- Île-de-France ---
  const mgr_idf1 = await upsertUser(prisma, { email: 'manager1.idf@planning.fr', nom: 'Dupont',   prenom: 'Claire',   profil: 'MANAGER',    region: 'Ile-de-France', pwd });
  const mgr_idf2 = await upsertUser(prisma, { email: 'manager2.idf@planning.fr', nom: 'Lemaire',  prenom: 'Thomas',   profil: 'MANAGER',    region: 'Ile-de-France', pwd });
  const tec_idf1 = await upsertUser(prisma, { email: 'tech1.idf@planning.fr',    nom: 'Martin',   prenom: 'Lucas',    profil: 'TECHNICIEN', region: 'Ile-de-France', pwd });
  const tec_idf2 = await upsertUser(prisma, { email: 'tech2.idf@planning.fr',    nom: 'Bernard',  prenom: 'Léa',      profil: 'TECHNICIEN', region: 'Ile-de-France', pwd });
  const tec_idf3 = await upsertUser(prisma, { email: 'tech3.idf@planning.fr',    nom: 'Moreau',   prenom: 'Antoine',  profil: 'TECHNICIEN', region: 'Ile-de-France', pwd });
  const tec_idf4 = await upsertUser(prisma, { email: 'tech4.idf@planning.fr',    nom: 'Petit',    prenom: 'Sofia',    profil: 'TECHNICIEN', region: 'Ile-de-France', pwd });

  // --- Bretagne ---
  const mgr_bre1 = await upsertUser(prisma, { email: 'manager1.bre@planning.fr', nom: 'Lefevre',  prenom: 'Marie',    profil: 'MANAGER',    region: 'Bretagne', pwd });
  const tec_bre1 = await upsertUser(prisma, { email: 'tech1.bre@planning.fr',    nom: 'Guillou',  prenom: 'Yann',     profil: 'TECHNICIEN', region: 'Bretagne', pwd });
  const tec_bre2 = await upsertUser(prisma, { email: 'tech2.bre@planning.fr',    nom: 'Le Goff',  prenom: 'Anaïs',    profil: 'TECHNICIEN', region: 'Bretagne', pwd });
  const tec_bre3 = await upsertUser(prisma, { email: 'tech3.bre@planning.fr',    nom: 'Tanguy',   prenom: 'Ronan',    profil: 'TECHNICIEN', region: 'Bretagne', pwd });

  // --- Auvergne-Rhône-Alpes ---
  const mgr_ara1 = await upsertUser(prisma, { email: 'manager1.ara@planning.fr', nom: 'Blanc',    prenom: 'Nicolas',  profil: 'MANAGER',    region: 'Auvergne-Rhone-Alpes', pwd });
  const mgr_ara2 = await upsertUser(prisma, { email: 'manager2.ara@planning.fr', nom: 'Faure',    prenom: 'Julie',    profil: 'MANAGER',    region: 'Auvergne-Rhone-Alpes', pwd });
  const tec_ara1 = await upsertUser(prisma, { email: 'tech1.ara@planning.fr',    nom: 'Perrin',   prenom: 'Hugo',     profil: 'TECHNICIEN', region: 'Auvergne-Rhone-Alpes', pwd });
  const tec_ara2 = await upsertUser(prisma, { email: 'tech2.ara@planning.fr',    nom: 'Girard',   prenom: 'Emma',     profil: 'TECHNICIEN', region: 'Auvergne-Rhone-Alpes', pwd });
  const tec_ara3 = await upsertUser(prisma, { email: 'tech3.ara@planning.fr',    nom: 'Bonnet',   prenom: 'Maxime',   profil: 'TECHNICIEN', region: 'Auvergne-Rhone-Alpes', pwd });
  const tec_ara4 = await upsertUser(prisma, { email: 'tech4.ara@planning.fr',    nom: 'Morel',    prenom: 'Camille',  profil: 'TECHNICIEN', region: 'Auvergne-Rhone-Alpes', pwd });
  const tec_ara5 = await upsertUser(prisma, { email: 'tech5.ara@planning.fr',    nom: 'Lambert',  prenom: 'Théo',     profil: 'TECHNICIEN', region: 'Auvergne-Rhone-Alpes', pwd });

  // --- Nouvelle-Aquitaine ---
  const mgr_naq1 = await upsertUser(prisma, { email: 'manager1.naq@planning.fr', nom: 'Rousseau', prenom: 'Sophie',   profil: 'MANAGER',    region: 'Nouvelle-Aquitaine', pwd });
  const mgr_naq2 = await upsertUser(prisma, { email: 'manager2.naq@planning.fr', nom: 'Vincent',  prenom: 'Pierre',   profil: 'MANAGER',    region: 'Nouvelle-Aquitaine', pwd });
  const tec_naq1 = await upsertUser(prisma, { email: 'tech1.naq@planning.fr',    nom: 'Mercier',  prenom: 'Jade',     profil: 'TECHNICIEN', region: 'Nouvelle-Aquitaine', pwd });
  const tec_naq2 = await upsertUser(prisma, { email: 'tech2.naq@planning.fr',    nom: 'Dupuis',   prenom: 'Ethan',    profil: 'TECHNICIEN', region: 'Nouvelle-Aquitaine', pwd });
  const tec_naq3 = await upsertUser(prisma, { email: 'tech3.naq@planning.fr',    nom: 'Roux',     prenom: 'Manon',    profil: 'TECHNICIEN', region: 'Nouvelle-Aquitaine', pwd });

  // ============================================================
  //  CLIENTS (10 clients répartis sur les régions)
  // ============================================================
  const clients = await Promise.all([
    upsertClient(prisma, 'c-001', 'Société Acme',           '12 rue de la Paix, 75001 Paris'),
    upsertClient(prisma, 'c-002', 'Groupe Beta Technologies','5 av. Montaigne, 75008 Paris'),
    upsertClient(prisma, 'c-003', 'Industrie Gamma',         '18 bd Haussmann, 75009 Paris'),
    upsertClient(prisma, 'c-004', 'Delta Systèmes',          '2 rue de Brest, 35000 Rennes'),
    upsertClient(prisma, 'c-005', 'Atlantique Infra',        '10 quai Duguay-Trouin, 35000 Rennes'),
    upsertClient(prisma, 'c-006', 'Alp\'Tech Services',      '4 rue Grenette, 69001 Lyon'),
    upsertClient(prisma, 'c-007', 'Rhône Maintenance Pro',   '22 cours Vitton, 69006 Lyon'),
    upsertClient(prisma, 'c-008', 'Omega Solutions',         '14 rue Saint-Catherine, 33000 Bordeaux'),
    upsertClient(prisma, 'c-009', 'Sud-Ouest Networks',      '7 allée de Tourny, 33000 Bordeaux'),
    upsertClient(prisma, 'c-010', 'Epsilon Énergie',         '3 rue du Château d\'Eau, 75010 Paris'),
  ]);
  const [acme, beta, gamma, delta, atlant, alptech, rhone, omega, sudouest, epsilon] = clients;

  // ============================================================
  //  ASSOCIATIONS CLIENT ↔ MANAGER (1 à 3 managers par client)
  // ============================================================
  const clientManagers = [
    { clientId: acme.id,     managerId: mgr_idf1.id },
    { clientId: acme.id,     managerId: mgr_idf2.id },
    { clientId: beta.id,     managerId: mgr_idf1.id },
    { clientId: gamma.id,    managerId: mgr_idf2.id },
    { clientId: epsilon.id,  managerId: mgr_idf1.id },
    { clientId: epsilon.id,  managerId: mgr_idf2.id },
    { clientId: delta.id,    managerId: mgr_bre1.id },
    { clientId: atlant.id,   managerId: mgr_bre1.id },
    { clientId: alptech.id,  managerId: mgr_ara1.id },
    { clientId: alptech.id,  managerId: mgr_ara2.id },
    { clientId: rhone.id,    managerId: mgr_ara1.id },
    { clientId: rhone.id,    managerId: mgr_ara2.id },
    { clientId: omega.id,    managerId: mgr_naq1.id },
    { clientId: sudouest.id, managerId: mgr_naq1.id },
    { clientId: sudouest.id, managerId: mgr_naq2.id },
  ];
  for (const cm of clientManagers) {
    await prisma.clientManager.upsert({
      where:  { clientId_managerId: cm },
      update: {},
      create: cm,
    });
  }

  // ============================================================
  //  ASSOCIATIONS TECHNICIEN ↔ CLIENT
  // ============================================================
  const techClients = [
    { utilisateurId: tec_idf1.id, clientId: acme.id     },
    { utilisateurId: tec_idf1.id, clientId: beta.id     },
    { utilisateurId: tec_idf2.id, clientId: acme.id     },
    { utilisateurId: tec_idf2.id, clientId: epsilon.id  },
    { utilisateurId: tec_idf3.id, clientId: gamma.id    },
    { utilisateurId: tec_idf4.id, clientId: beta.id     },
    { utilisateurId: tec_idf4.id, clientId: epsilon.id  },
    { utilisateurId: tec_bre1.id, clientId: delta.id    },
    { utilisateurId: tec_bre2.id, clientId: delta.id    },
    { utilisateurId: tec_bre2.id, clientId: atlant.id   },
    { utilisateurId: tec_bre3.id, clientId: atlant.id   },
    { utilisateurId: tec_ara1.id, clientId: alptech.id  },
    { utilisateurId: tec_ara2.id, clientId: alptech.id  },
    { utilisateurId: tec_ara2.id, clientId: rhone.id    },
    { utilisateurId: tec_ara3.id, clientId: rhone.id    },
    { utilisateurId: tec_ara4.id, clientId: alptech.id  },
    { utilisateurId: tec_ara5.id, clientId: rhone.id    },
    { utilisateurId: tec_naq1.id, clientId: omega.id    },
    { utilisateurId: tec_naq2.id, clientId: omega.id    },
    { utilisateurId: tec_naq2.id, clientId: sudouest.id },
    { utilisateurId: tec_naq3.id, clientId: sudouest.id },
  ];
  for (const tc of techClients) {
    await prisma.utilisateurClient.upsert({
      where:  { utilisateurId_clientId: tc },
      update: {},
      create: tc,
    });
  }

  // ============================================================
  //  PLANIFICATIONS (réparties sur les 4 semaines autour d'aujourd'hui)
  // ============================================================
  const now = new Date();

  const plannings = [
    // --- IDF ---
    planning(now, +1,  8,  12, 'MS', 'Maintenance trimestrielle',       acme.id,     tec_idf1.id),
    planning(now, +1, 13,  17, 'PR', 'Remplacement switch réseau',      beta.id,     tec_idf2.id),
    planning(now, +2,  8,  10, 'MS', 'Audit infrastructure',            gamma.id,    tec_idf3.id),
    planning(now, +2, 14,  18, 'PR', 'Installation baie de brassage',   epsilon.id,  tec_idf4.id),
    planning(now, +3,  9,  12, 'MS', 'Contrôle sécurité incendie',      acme.id,     tec_idf1.id),
    planning(now, +4,  8,  17, 'PR', 'Migration serveurs',              beta.id,     tec_idf2.id),
    planning(now, +5,  9,  11, 'MS', 'Vérification onduleurs',          gamma.id,    tec_idf3.id),
    planning(now, +7,  8,  12, 'MS', 'Maintenance mensuelle',           acme.id,     tec_idf1.id),
    planning(now, +8, 14,  18, 'PR', 'Déploiement fibre optique',       epsilon.id,  tec_idf4.id),
    planning(now, -2,  8,  16, 'MS', 'Maintenance annuelle complète',   beta.id,     tec_idf2.id),
    planning(now, -4,  9,  11, 'PR', 'Remplacement routeur',            acme.id,     tec_idf1.id),

    // --- Bretagne ---
    planning(now, +1,  8,  12, 'MS', 'Maintenance préventive',          delta.id,    tec_bre1.id),
    planning(now, +2, 13,  17, 'PR', 'Installation caméras',            atlant.id,   tec_bre2.id),
    planning(now, +3,  8,  10, 'MS', 'Contrôle climatisation salle IT', delta.id,    tec_bre3.id),
    planning(now, +6,  9,  12, 'PR', 'Câblage RJ45 bureaux',            atlant.id,   tec_bre1.id),
    planning(now, -1,  8,  16, 'MS', 'Audit réseau',                    delta.id,    tec_bre2.id),
    planning(now, +10, 8,  12, 'MS', 'Révision trimestrielle',          atlant.id,   tec_bre3.id),

    // --- ARA ---
    planning(now, +1,  9,  13, 'MS', 'Maintenance préventive',          alptech.id,  tec_ara1.id),
    planning(now, +1, 14,  18, 'PR', 'Remplacement disques NAS',        rhone.id,    tec_ara2.id),
    planning(now, +2,  8,  11, 'MS', 'Test alarmes incendie',           alptech.id,  tec_ara3.id),
    planning(now, +3, 13,  17, 'PR', 'Déploiement VLAN',                rhone.id,    tec_ara4.id),
    planning(now, +4,  8,  12, 'MS', 'Contrôle groupe électrogène',     alptech.id,  tec_ara5.id),
    planning(now, +7,  8,  16, 'PR', 'Migration datacenter',            rhone.id,    tec_ara1.id),
    planning(now, -3,  9,  17, 'MS', 'Bilan annuel infrastructure',     alptech.id,  tec_ara2.id),

    // --- Nouvelle-Aquitaine ---
    planning(now, +1,  8,  12, 'MS', 'Maintenance standard',            omega.id,    tec_naq1.id),
    planning(now, +2, 14,  17, 'PR', 'Installation bornes WiFi',        sudouest.id, tec_naq2.id),
    planning(now, +3,  9,  11, 'MS', 'Vérification alimentation UPS',   omega.id,    tec_naq3.id),
    planning(now, +5,  8,  17, 'PR', 'Refonte réseau bureaux',          sudouest.id, tec_naq1.id),
    planning(now, +9,  9,  12, 'MS', 'Audit sécurité',                  omega.id,    tec_naq2.id),
    planning(now, -2,  8,  12, 'MS', 'Maintenance mensuelle',           sudouest.id, tec_naq3.id),
  ];

  await prisma.planification.createMany({ data: plannings, skipDuplicates: true });

  // ============================================================
  //  RÉSUMÉ
  // ============================================================
  console.log('✅ Seed terminé !\n');
  console.log('📊 Résumé :');
  console.log('  Régions : Ile-de-France, Bretagne, Auvergne-Rhone-Alpes, Nouvelle-Aquitaine');
  console.log('  Managers    :', 8);
  console.log('  Techniciens :', 15);
  console.log('  Clients     :', 10);
  console.log('  Plannings   :', plannings.length);
  console.log('\n🔑 Mot de passe universel de test : password123\n');
  console.log('Comptes clés :');
  console.log('  superadmin@planning.fr       — SUPER_ADMIN (National)');
  console.log('  manager1.idf@planning.fr     — MANAGER     (Ile-de-France)');
  console.log('  manager1.ara@planning.fr     — MANAGER     (Auvergne-Rhone-Alpes)');
  console.log('  tech1.idf@planning.fr        — TECHNICIEN  (Ile-de-France)');
  console.log('  tech1.bre@planning.fr        — TECHNICIEN  (Bretagne)');
}

// ============================================================
//  Helpers
// ============================================================

async function upsertUser(prisma, { email, nom, prenom, profil, region, pwd }) {
  return prisma.utilisateur.upsert({
    where:  { email },
    update: {},
    create: { nom, prenom, email, motDePasse: pwd, profil, region },
  });
}

async function upsertClient(prisma, id, nom, adresse) {
  return prisma.client.upsert({
    where:  { id },
    update: {},
    create: { id, nom, adresse },
  });
}

function planning(now, daysOffset, startHour, endHour, typePrestation, description, clientId, utilisateurId) {
  const d = new Date(now);
  d.setDate(d.getDate() + daysOffset);
  return {
    dateHeureDebut: new Date(d.getFullYear(), d.getMonth(), d.getDate(), startHour, 0),
    dateHeureFin:   new Date(d.getFullYear(), d.getMonth(), d.getDate(), endHour,   0),
    typePrestation,
    description,
    clientId,
    utilisateurId,
  };
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
