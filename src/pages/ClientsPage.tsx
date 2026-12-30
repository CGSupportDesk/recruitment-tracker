import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { Badge } from '../components/Badge';
import { ClientForm, RoleForm } from '../components/Forms';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CommunicationNotes } from '../components/CommunicationNotes';
import { formatDate, statsForClient } from '../lib/domain';
import type { CandidateSubmission, Client, ClientStats, Role } from '../types/recruitment';

interface ClientsPageProps {
  clients: Client[];
  roles: Role[];
  candidates: CandidateSubmission[];
  clientStats?: Record<string, ClientStats>;
  actions: {
    createClient: (payload: Omit<Client, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
    updateClient: (id: string, payload: Partial<Omit<Client, 'id' | 'created_at' | 'updated_at'>>) => Promise<void>;
    deleteClient: (id: string) => Promise<void>;
    createRole: (payload: Omit<Role, 'id' | 'completion_date' | 'created_at' | 'updated_at'>) => Promise<void>;
  };
}

export function ClientsPage({ clients, roles, candidates, clientStats, actions }: ClientsPageProps) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [selectedClient, setSelectedClient] = useState<Client | null>(clients[0] ?? null);
  const [clientModal, setClientModal] = useState<Client | null | 'new'>(null);
  const [roleModal, setRoleModal] = useState<Client | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setSelectedClient((current) => {
      if (!clients.length) return null;
      if (current && clients.some((client) => client.id === current.id)) return clients.find((client) => client.id === current.id) ?? current;
      return clients[0];
    });
  }, [clients]);

  const filtered = useMemo(
    () =>
      clients.filter((client) => {
        const matchesQuery = [client.client_name, client.contact_person, client.contact_email].some((value) =>
          (value ?? '').toLowerCase().includes(query.toLowerCase()),
        );
        const matchesStatus = status === 'All' || client.client_status === status;
        return matchesQuery && matchesStatus;
      }),
    [clients, query, status],
  );

  const activeClient = selectedClient && clients.find((client) => client.id === selectedClient.id);
  const clientRoles = activeClient ? roles.filter((role) => role.client_id === activeClient.id) : [];
  const statsForView = (clientId: string) => clientStats?.[clientId] ?? statsForClient(clientId, roles, candidates);

  async function deleteClient() {
    if (!pendingDelete) return;
    setDeleting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      await actions.deleteClient(pendingDelete.id);
      setSelectedClient(null);
      setActionMessage(`Client ${pendingDelete.client_name} deleted.`);
      setPendingDelete(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : 'Unable to delete client.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      {actionError && <div role="alert" className="xl:col-span-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">{actionError}</div>}
      {actionMessage && <div role="status" className="xl:col-span-2 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">{actionMessage}</div>}
      <section className="glass-panel min-w-0 overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Clients</h2>
            <p className="mt-1 text-sm text-slate-500">Search, filter, and manage client accounts.</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setClientModal('new')}>
            <Plus size={16} />
            Add Client
          </button>
        </div>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input aria-label="Search clients" className="field pl-9" placeholder="Search clients" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <select aria-label="Filter clients by status" className="field md:w-44" value={status} onChange={(event) => setStatus(event.target.value)}>
            {['All', 'Active', 'Inactive', 'On Hold'].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="responsive-table-container overflow-x-auto">
          <table className="responsive-table w-full min-w-[860px]">
            <caption className="sr-only">Client recruitment overview</caption>
            <thead className="table-head">
              <tr>
                {['Client', 'Onboarded', 'Active Roles', 'Total Roles', 'Candidates Shared', 'Status', 'Actions'].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((client) => {
                const stats = statsForView(client.id);
                return (
                  <tr
                    key={client.id}
                    className="cursor-pointer hover:bg-slate-50"
                    tabIndex={0}
                    onClick={() => setSelectedClient(client)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setSelectedClient(client);
                      }
                    }}
                  >
                    <td data-label="Client" className="table-cell font-semibold">{client.client_name}</td>
                    <td data-label="Onboarded" className="table-cell">{formatDate(client.onboarding_date)}</td>
                    <td data-label="Active roles" className="table-cell">{stats.activeRoles}</td>
                    <td data-label="Total roles" className="table-cell">{stats.totalRoles}</td>
                    <td data-label="Candidates shared" className="table-cell">{stats.candidatesShared}</td>
                    <td data-label="Status" className="table-cell">
                      <Badge label={client.client_status} />
                    </td>
                    <td data-label="Actions" className="table-cell">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                          onClick={(event) => {
                            event.stopPropagation();
                            setClientModal(client);
                          }}
                          aria-label={`Edit ${client.client_name}`}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-2 text-brand-600 hover:bg-brand-50"
                          onClick={(event) => {
                            event.stopPropagation();
                            setPendingDelete(client);
                          }}
                          aria-label={`Delete ${client.client_name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <p className="text-sm font-semibold text-ink">{clients.length ? 'No clients match these filters' : 'No clients yet'}</p>
                    <p className="mt-1 text-xs text-slate-500">{clients.length ? 'Try a different search or status.' : 'Add your first client to start tracking roles and submissions.'}</p>
                    {!clients.length && <button type="button" className="btn-primary mt-4" onClick={() => setClientModal('new')}><Plus size={15} />Add your first client</button>}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="glass-panel p-5">
        {activeClient ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Client detail</p>
                <h2 className="mt-2 text-xl font-semibold">{activeClient.client_name}</h2>
                <p className="mt-1 text-sm text-slate-500">{activeClient.contact_person || 'No contact person'}</p>
              </div>
              <Badge label={activeClient.client_status} />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                ['Roles', statsForView(activeClient.id).totalRoles],
                ['Active', statsForView(activeClient.id).activeRoles],
                ['Shared', statsForView(activeClient.id).candidatesShared],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-100 bg-gradient-to-br from-white to-brand-50/60 p-3">
                  <div className="text-lg font-semibold">{value}</div>
                  <div className="text-[11px] uppercase tracking-[0.08em] text-slate-500">{label}</div>
                </div>
              ))}
            </div>
            <button type="button" className="btn-primary mt-5 w-full" onClick={() => setRoleModal(activeClient)}>
              <BriefcaseBusiness size={16} />
              Add Role
            </button>
            <div className="mt-5 border-t border-slate-100 pt-5">
              <CommunicationNotes clientId={activeClient.id} title="Client notes" />
            </div>
            <div className="mt-5 space-y-3">
              {clientRoles.map((role) => (
                <div key={role.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="font-semibold">{role.job_title}</div>
                  <div className="mt-1 text-xs text-slate-500">{formatDate(role.role_received_date)}</div>
                  <div className="mt-3">
                    <Badge label={role.role_status} />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">Select a client to view roles and contact details.</div>
        )}
      </aside>

      <Modal title={clientModal === 'new' ? 'Add Client' : 'Edit Client'} open={Boolean(clientModal)} onClose={() => setClientModal(null)} width="lg">
        <ClientForm
          client={clientModal === 'new' ? null : clientModal}
          onSubmit={async (payload) => {
            setActionError(null);
            setActionMessage(null);
            if (clientModal && clientModal !== 'new') {
              await actions.updateClient(clientModal.id, payload);
              setActionMessage(`Client ${payload.client_name} updated.`);
            } else {
              await actions.createClient(payload);
              setActionMessage(`Client ${payload.client_name} created.`);
            }
          }}
          onDone={() => setClientModal(null)}
        />
      </Modal>

      <Modal title="Add Role" open={Boolean(roleModal)} onClose={() => setRoleModal(null)} width="lg">
        <RoleForm
          clients={clients}
          defaultClientId={roleModal?.id}
          onSubmit={async (payload) => {
            setActionError(null);
            setActionMessage(null);
            await actions.createRole(payload);
            setActionMessage(`Role ${payload.job_title} created.`);
          }}
          onDone={() => setRoleModal(null)}
        />
      </Modal>
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete client?"
        message={pendingDelete ? `Delete ${pendingDelete.client_name} and its roles? This cannot be undone.` : ''}
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void deleteClient()}
      />
    </div>
  );
}
