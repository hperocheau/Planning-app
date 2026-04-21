// =============================================================
//  api/index.js — Appels API centralisés
//  Chemin : frontend/src/api/index.js
// =============================================================

import axios from 'axios';

// --- Auth ---
export const apiLogin       = (email, motDePasse) => axios.post('/api/auth/login', { email, motDePasse });
export const apiMe          = ()                  => axios.get('/api/auth/me');

// --- Utilisateurs ---
export const apiGetUsers        = (params)  => axios.get('/api/users', { params });
export const apiGetTechnicians  = (params)  => axios.get('/api/users/technicians', { params });
export const apiGetRegions      = ()        => axios.get('/api/users/regions');
export const apiGetUserById     = (id)      => axios.get(`/api/users/${id}`);
export const apiCreateUser      = (data)    => axios.post('/api/users', data);
export const apiUpdateUser      = (id, data)=> axios.put(`/api/users/${id}`, data);
export const apiDeleteUser      = (id)      => axios.delete(`/api/users/${id}`);

// --- Clients ---
export const apiGetClients      = ()        => axios.get('/api/clients');
export const apiGetClientById   = (id)      => axios.get(`/api/clients/${id}`);
export const apiCreateClient    = (data)    => axios.post('/api/clients', data);
export const apiUpdateClient    = (id, data)=> axios.put(`/api/clients/${id}`, data);
export const apiDeleteClient    = (id)      => axios.delete(`/api/clients/${id}`);

// --- Planning ---
export const apiGetPlannings    = (params)  => axios.get('/api/planning', { params });
export const apiGetPlanningById = (id)      => axios.get(`/api/planning/${id}`);
export const apiCreatePlanning  = (data)    => axios.post('/api/planning', data);
export const apiUpdatePlanning  = (id, data)=> axios.put(`/api/planning/${id}`, data);
export const apiDeletePlanning  = (id)      => axios.delete(`/api/planning/${id}`);
