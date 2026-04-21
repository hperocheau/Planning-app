# 📅 Planning Techniciens

Application de gestion et visualisation du planning des équipes techniques.

---

## 🗂️ Structure du projet

```
planning-app/
├── backend/        # API REST Node.js + Express + Prisma
└── frontend/       # Interface React + Vite + TailwindCSS
```

---

## ⚙️ Prérequis

- **Node.js** v20+ → https://nodejs.org
- **PostgreSQL** v14+ (base de données : `planning_db`, mot de passe : `admin`)
- **VS Code** avec les extensions recommandées (Prisma, Tailwind, ESLint, Thunder Client)

---

## 🚀 Installation & démarrage

### 1. Base de données

```sql
-- Dans pgAdmin ou psql :
CREATE DATABASE planning_db;
```

### 2. Backend

```bash
cd backend

# Installer les dépendances
npm install

# Appliquer le schéma à PostgreSQL
npx prisma migrate dev --name init

# Injecter les données de test
npm run db:seed

# Démarrer le serveur (port 3001)
npm run dev
```

### 3. Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer l'application (port 5173)
npm run dev
```

Ouvrir : **http://localhost:5173**

---

## 👤 Comptes de test

| Rôle        | Email                        | Mot de passe  |
|-------------|------------------------------|---------------|
| Super Admin | superadmin@planning.fr       | password123   |
| Manager     | manager.idf@planning.fr      | password123   |
| Technicien  | tech1.idf@planning.fr        | password123   |
| Technicien  | tech2.idf@planning.fr        | password123   |

---

## 🔌 Endpoints API principaux

| Méthode | Route                  | Description                  | Rôle minimum |
|---------|------------------------|------------------------------|--------------|
| POST    | /api/auth/login        | Connexion                    | Public       |
| GET     | /api/auth/me           | Profil connecté              | Tous         |
| GET     | /api/users             | Liste utilisateurs           | MANAGER      |
| GET     | /api/users/technicians | Liste techniciens            | Tous         |
| GET     | /api/users/regions     | Régions disponibles          | Tous         |
| POST    | /api/users             | Créer un utilisateur         | ADMIN        |
| GET     | /api/clients           | Liste clients                | Tous         |
| POST    | /api/clients           | Créer un client              | ADMIN        |
| GET     | /api/planning          | Planifications (filtrées)    | Tous         |
| POST    | /api/planning          | Créer une planification      | MANAGER      |
| PUT     | /api/planning/:id      | Modifier une planification   | MANAGER      |
| DELETE  | /api/planning/:id      | Supprimer une planification  | MANAGER      |

---

## 🔐 Gestion des rôles

| Rôle        | Droits                                                        |
|-------------|---------------------------------------------------------------|
| TECHNICIEN  | Lecture planning propre + équipe (même région)               |
| MANAGER     | + Création/modification plannings de son équipe              |
| ADMIN       | + Gestion clients et utilisateurs de ses clients             |
| SUPER_ADMIN | Accès total toutes régions                                    |

---

## 🛣️ Roadmap

- [ ] Espace statistiques (profil) : taux de disponibilité, client le plus demandant
- [ ] Authentification Azure AD / LDAP
- [ ] Notifications e-mail automatiques (Nodemailer)
- [ ] Système de logs applicatifs
- [ ] Export planning PDF / Excel
