// =============================================================
//  ProfilePage.jsx — Page Profil avec gestion clients/managers
//  Chemin : frontend/src/pages/ProfilePage.jsx
//
//  TECHNICIEN  → Infos personnelles uniquement
//  MANAGER     → Infos + ses clients + managers associés
//                (dissocier, ajouter depuis liste, créer nouveau)
//  ADMIN+      → Idem Manager + TOUS les clients, suppression/création client
// =============================================================

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/layout/Navbar';
import {
  apiGetClients, apiCreateClient, apiDeleteClient, apiUpdateClient,
  apiGetUsers,   apiCreateUser,
} from '../api';

// ─── Constantes ────────────────────────────────────────────────
const ROLE_META = {
  SUPER_ADMIN: { label: 'Super Administrateur', color: 'bg-purple-100 text-purple-700' },
  ADMIN:       { label: 'Administrateur',        color: 'bg-blue-100   text-blue-700'   },
  MANAGER:     { label: 'Manager',               color: 'bg-green-100  text-green-700'  },
  TECHNICIEN:  { label: 'Technicien',            color: 'bg-gray-100   text-gray-700'   },
};

const EMPTY_NEW_USER = { nom: '', prenom: '', email: '', motDePasse: '', region: '', profil: 'MANAGER' };
const EMPTY_NEW_CLIENT = { nom: '', adresse: '' };

// ─── Composant principal ────────────────────────────────────────
export default function ProfilePage() {
  const { user, isAdmin, isManager } = useAuth();
  const navigate = useNavigate();
  const role = ROLE_META[user?.profil] ?? ROLE_META.TECHNICIEN;

  const [clients,        setClients]        = useState([]);
  const [allManagers,    setAllManagers]    = useState([]);
  const [loading,        setLoading]        = useState(false);
  const [toast,          setToast]          = useState(null); // { type: 'success'|'error', msg }

  // Modaux
  const [newClientModal, setNewClientModal] = useState(false);
  const [newManagerModal,setNewManagerModal]= useState(null); // clientId cible
  const [addManagerModal,setAddManagerModal]= useState(null); // clientId cible
  const [deleteClientId, setDeleteClientId] = useState(null);

  // ── Chargement ────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    if (!isManager) return;
    setLoading(true);
    try {
      const [clientsRes, managersRes] = await Promise.all([
        apiGetClients(),
        apiGetUsers({ profilFilter: 'MANAGER' }),
      ]);
      setClients(clientsRes.data.clients);
      setAllManagers(managersRes.data.users);
    } catch (e) {
      showToast('error', 'Erreur lors du chargement des données.');
    } finally {
      setLoading(false);
    }
  }, [isManager]);

  useEffect(() => { loadData(); }, [loadData]);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Actions clients ───────────────────────────────────────────
  const handleDeleteClient = async (id) => {
    try {
      await apiDeleteClient(id);
      showToast('success', 'Client supprimé.');
      setDeleteClientId(null);
      loadData();
    } catch (e) {
      showToast('error', e.response?.data?.message || 'Impossible de supprimer ce client.');
      setDeleteClientId(null);
    }
  };

  // ── Actions managers ─────────────────────────────────────────
  const handleDissociateManager = async (client, managerId) => {
    const updatedManagerIds = client.managers
      .filter(m => m.manager.id !== managerId)
      .map(m => m.manager.id);
    try {
      await apiUpdateClient(client.id, { managerIds: updatedManagerIds });
      showToast('success', 'Manager dissocié.');
      loadData();
    } catch {
      showToast('error', 'Erreur lors de la dissociation.');
    }
  };

  const handleAddExistingManager = async (client, managerId) => {
    if (!managerId) return;
    const currentIds = client.managers.map(m => m.manager.id);
    if (currentIds.includes(managerId)) {
      showToast('error', 'Ce manager est déjà associé.');
      return;
    }
    try {
      await apiUpdateClient(client.id, { managerIds: [...currentIds, managerId] });
      showToast('success', 'Manager ajouté.');
      setAddManagerModal(null);
      loadData();
    } catch {
      showToast('error', 'Erreur lors de l\'ajout.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium
          ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.msg}
        </div>
      )}

      <div className="flex-1 p-6 max-w-4xl mx-auto w-full">

        {/* Retour */}
        <button onClick={() => navigate('/planning')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Retour au planning
        </button>

        <div className="space-y-6">

          {/* ── Carte Profil ─────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center shrink-0">
                <span className="text-indigo-700 font-bold text-xl">
                  {user?.prenom?.[0]}{user?.nom?.[0]}
                </span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{user?.prenom} {user?.nom}</h1>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mt-1 ${role.color}`}>
                  {role.label}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Adresse e-mail', value: user?.email },
                { label: 'Région',         value: user?.region },
                { label: 'Rôle',           value: role.label },
                { label: 'Membre depuis',  value: user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })
                  : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
                  <p className="text-sm font-semibold text-gray-800">{value || '—'}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ── Section Clients (MANAGER+) ───────────────────── */}
          {isManager && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">

              {/* En-tête section */}
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-gray-900">
                  {isAdmin ? 'Tous les clients' : 'Mes clients'}
                </h2>
                <div className="flex gap-2">
                  {isAdmin && (
                    <button onClick={() => setNewClientModal(true)}
                      className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700
                                 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
                      </svg>
                      Nouveau client
                    </button>
                  )}
                  <button onClick={loadData}
                    className="text-gray-400 hover:text-gray-600 transition p-1.5" title="Rafraîchir">
                    <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                    </svg>
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8 text-gray-400 text-sm">Chargement…</div>
              ) : clients.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">Aucun client associé.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clients.map(client => (
                    <ClientCard
                      key={client.id}
                      client={client}
                      isAdmin={isAdmin}
                      allManagers={allManagers}
                      onDissociate={handleDissociateManager}
                      onAddManager={() => setAddManagerModal(client)}
                      onNewManager={() => setNewManagerModal(client)}
                      onDelete={() => setDeleteClientId(client.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Statistiques (placeholder) ───────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <p className="text-sm font-semibold text-gray-500 mb-2">📊 Statistiques</p>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-sm text-indigo-700">
              Les statistiques seront disponibles dans une prochaine version
              (taux de disponibilité, clients les plus demandants, etc.)
            </div>
          </div>

        </div>
      </div>

      {/* ── Modaux ────────────────────────────────────────────── */}

      {/* Nouveau client */}
      {newClientModal && (
        <NewClientModal
          onClose={() => setNewClientModal(false)}
          onSuccess={() => { setNewClientModal(false); loadData(); showToast('success', 'Client créé.'); }}
          onError={msg => showToast('error', msg)}
        />
      )}

      {/* Ajouter manager existant */}
      {addManagerModal && (
        <AddManagerModal
          client={addManagerModal}
          allManagers={allManagers}
          onClose={() => setAddManagerModal(null)}
          onAdd={managerId => handleAddExistingManager(addManagerModal, managerId)}
        />
      )}

      {/* Créer nouveau manager */}
      {newManagerModal && (
        <NewManagerModal
          client={newManagerModal}
          onClose={() => setNewManagerModal(null)}
          onSuccess={() => { setNewManagerModal(null); loadData(); showToast('success', 'Manager créé et associé.'); }}
          onError={msg => showToast('error', msg)}
        />
      )}

      {/* Confirmer suppression client */}
      {deleteClientId && (
        <ConfirmModal
          message="Supprimer ce client ? Cette action est irréversible."
          onConfirm={() => handleDeleteClient(deleteClientId)}
          onCancel={() => setDeleteClientId(null)}
        />
      )}
    </div>
  );
}

// ─── Carte Client ────────────────────────────────────────────────
function ClientCard({ client, isAdmin, allManagers, onDissociate, onAddManager, onNewManager, onDelete }) {
  return (
    <div className="border border-gray-200 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm">{client.nom}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{client.adresse}</p>
        </div>
        {isAdmin && (
          <button onClick={onDelete}
            className="text-gray-300 hover:text-red-500 transition shrink-0" title="Supprimer ce client">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        )}
      </div>

      {/* Liste des managers */}
      <div className="mb-3">
        <p className="text-xs font-medium text-gray-500 mb-2">
          Managers associés ({client.managers.length})
        </p>
        {client.managers.length === 0 ? (
          <p className="text-xs text-gray-400 italic">Aucun manager associé</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {client.managers.map(({ manager }) => (
              <span key={manager.id}
                className="inline-flex items-center gap-1.5 bg-green-50 border border-green-200
                           text-green-800 text-xs font-medium px-2.5 py-1 rounded-full">
                {manager.prenom} {manager.nom}
                <button onClick={() => onDissociate(client, manager.id)}
                  className="text-green-400 hover:text-red-500 transition ml-0.5" title="Dissocier">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions managers */}
      <div className="flex gap-2 pt-2 border-t border-gray-100">
        <button onClick={onAddManager}
          className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800
                     font-medium border border-indigo-200 rounded-lg px-2.5 py-1.5 hover:bg-indigo-50 transition">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
          </svg>
          Ajouter manager existant
        </button>
        <button onClick={onNewManager}
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800
                     font-medium border border-gray-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 transition">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/>
          </svg>
          Créer nouveau manager
        </button>
      </div>
    </div>
  );
}

// ─── Modal : Ajouter un manager existant ─────────────────────────
function AddManagerModal({ client, allManagers, onClose, onAdd }) {
  const [selected, setSelected] = useState('');
  const available = allManagers.filter(
    m => !client.managers.some(cm => cm.manager.id === m.id)
  );

  return (
    <Modal title={`Ajouter un manager — ${client.nom}`} onClose={onClose}>
      <p className="text-sm text-gray-500 mb-4">
        Sélectionnez un manager à associer à ce client.
      </p>
      {available.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Tous les managers sont déjà associés.</p>
      ) : (
        <>
          <select value={selected} onChange={e => setSelected(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4
                       focus:ring-2 focus:ring-indigo-500 focus:outline-none">
            <option value="">Sélectionner un manager…</option>
            {available.map(m => (
              <option key={m.id} value={m.id}>
                {m.prenom} {m.nom} — {m.region}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
              Annuler
            </button>
            <button onClick={() => onAdd(selected)} disabled={!selected}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600
                         hover:bg-indigo-700 disabled:bg-indigo-300 rounded-lg transition">
              Associer
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

// ─── Modal : Créer un nouveau manager ────────────────────────────
function NewManagerModal({ client, onClose, onSuccess, onError }) {
  const [form, setForm]     = useState({ ...EMPTY_NEW_USER, region: client.managers[0]?.manager?.region || '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await apiCreateUser({ ...form, profil: 'MANAGER' });
      // Associer le nouveau manager au client
      const currentIds = client.managers.map(m => m.manager.id);
      await apiUpdateClient(client.id, { managerIds: [...currentIds, data.user.id] });
      onSuccess();
    } catch (err) {
      onError(err.response?.data?.message || 'Erreur lors de la création.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={`Nouveau manager — ${client.nom}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom *" name="prenom" value={form.prenom}
            onChange={e => setForm(f => ({ ...f, prenom: e.target.value }))} required/>
          <Field label="Nom *" name="nom" value={form.nom}
            onChange={e => setForm(f => ({ ...f, nom: e.target.value }))} required/>
        </div>
        <Field label="Email *" name="email" type="email" value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required/>
        <Field label="Mot de passe *" name="motDePasse" type="password" value={form.motDePasse}
          onChange={e => setForm(f => ({ ...f, motDePasse: e.target.value }))} required/>
        <Field label="Région *" name="region" value={form.region}
          onChange={e => setForm(f => ({ ...f, region: e.target.value }))} required
          placeholder="Ex : Ile-de-France"/>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
            Annuler
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600
                       hover:bg-indigo-700 disabled:bg-indigo-300 rounded-lg transition">
            {loading ? 'Création…' : 'Créer et associer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Modal : Nouveau client (ADMIN+) ─────────────────────────────
function NewClientModal({ onClose, onSuccess, onError }) {
  const [form, setForm]       = useState(EMPTY_NEW_CLIENT);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiCreateClient(form);
      onSuccess();
    } catch (err) {
      onError(err.response?.data?.message || 'Erreur lors de la création.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Nouveau client" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Nom du client *" name="nom" value={form.nom}
          onChange={e => setForm(f => ({ ...f, nom: e.target.value }))} required/>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adresse *</label>
          <textarea name="adresse" value={form.adresse} required rows={2}
            onChange={e => setForm(f => ({ ...f, adresse: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                       focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"/>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
            Annuler
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600
                       hover:bg-indigo-700 disabled:bg-indigo-300 rounded-lg transition">
            {loading ? 'Création…' : 'Créer le client'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Modal : Confirmation suppression ────────────────────────────
function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <Modal title="Confirmer la suppression" onClose={onCancel}>
      <p className="text-sm text-gray-600 mb-5">{message}</p>
      <div className="flex justify-end gap-2">
        <button onClick={onCancel}
          className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
          Annuler
        </button>
        <button onClick={onConfirm}
          className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition">
          Supprimer
        </button>
      </div>
    </Modal>
  );
}

// ─── Composants génériques ────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, type = 'text', required, placeholder }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input type={type} name={name} value={value} onChange={onChange}
        required={required} placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
                   focus:ring-2 focus:ring-indigo-500 focus:outline-none"/>
    </div>
  );
}
