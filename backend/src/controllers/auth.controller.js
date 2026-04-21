// =============================================================
//  auth.controller.js — Inscription et Connexion
//  Chemin : backend/src/controllers/auth.controller.js
// =============================================================

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// -------------------------------------------------------------
//  POST /api/auth/register
//  Crée un nouvel utilisateur (SUPER_ADMIN uniquement en prod)
// -------------------------------------------------------------
const register = async (req, res) => {
  try {
    const { nom, prenom, email, motDePasse, profil, region } = req.body;

    // Validation des champs obligatoires
    if (!nom || !prenom || !email || !motDePasse || !region) {
      return res.status(400).json({
        message: 'Champs obligatoires : nom, prenom, email, motDePasse, region.',
      });
    }

    // Vérification que l'email n'est pas déjà utilisé
    const existingUser = await prisma.utilisateur.findUnique({
      where: { email },
    });
    if (existingUser) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }

    // Hashage du mot de passe (salt = 12 rounds)
    const hashedPassword = await bcrypt.hash(motDePasse, 12);

    // Création de l'utilisateur
    const newUser = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        email,
        motDePasse: hashedPassword,
        profil:     profil || 'TECHNICIEN',
        region,
      },
      select: {
        id:        true,
        nom:       true,
        prenom:    true,
        email:     true,
        profil:    true,
        region:    true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      message: 'Utilisateur créé avec succès.',
      user:    newUser,
    });
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ message: 'Erreur lors de la création du compte.' });
  }
};

// -------------------------------------------------------------
//  POST /api/auth/login
//  Authentifie un utilisateur et retourne un token JWT
// -------------------------------------------------------------
const login = async (req, res) => {
  try {
    const { email, motDePasse } = req.body;

    if (!email || !motDePasse) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    // Recherche de l'utilisateur par email
    const user = await prisma.utilisateur.findUnique({
      where: { email },
    });
    if (!user) {
      // Message générique pour ne pas exposer l'existence du compte
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    // Vérification du mot de passe
    const isPasswordValid = await bcrypt.compare(motDePasse, user.motDePasse);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    // Génération du token JWT
    // Le payload contient les infos nécessaires aux middlewares de droits
    const token = jwt.sign(
      {
        id:     user.id,
        email:  user.email,
        profil: user.profil,
        region: user.region,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    // Réponse sans le mot de passe hashé
    return res.status(200).json({
      message: 'Connexion réussie.',
      token,
      user: {
        id:     user.id,
        nom:    user.nom,
        prenom: user.prenom,
        email:  user.email,
        profil: user.profil,
        region: user.region,
      },
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ message: 'Erreur lors de la connexion.' });
  }
};

// -------------------------------------------------------------
//  GET /api/auth/me
//  Retourne les infos de l'utilisateur connecté (depuis le token)
// -------------------------------------------------------------
const me = async (req, res) => {
  try {
    const user = await prisma.utilisateur.findUnique({
      where: { id: req.user.id },
      select: {
        id:        true,
        nom:       true,
        prenom:    true,
        email:     true,
        profil:    true,
        region:    true,
        createdAt: true,
        clients: {
          include: {
            client: { select: { id: true, nom: true } },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    return res.status(200).json({ user });
  } catch (err) {
    console.error('[me]', err);
    return res.status(500).json({ message: 'Erreur lors de la récupération du profil.' });
  }
};

module.exports = { register, login, me };
