import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { leadsApi } from './services/api';
import AuthPage from './components/AuthPage';
import Navbar from './components/Navbar';
import KpiCards from './components/KpiCards';
import LeadFilters from './components/LeadFilters';
import LeadTable from './components/LeadTable';
import LeadModal from './components/LeadModal';
import LeadDetailDrawer from './components/LeadDetailDrawer';
import ConfirmDeleteModal from './components/ConfirmDeleteModal';

function Dashboard() {
  const { user, logout } = useAuth();
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [viewMode, setViewMode] = useState('table');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [drawerLeadId, setDrawerLeadId] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await leadsApi.list({
        search,
        status: statusFilter,
        source: sourceFilter,
      });
      setLeads(res.data.leads);
      setStats(res.data.stats);
    } catch (err) {
      setError(err.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  const handleOpenCreate = () => {
    setEditingLead(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (lead) => {
    setDrawerLeadId(null);
    setEditingLead(lead);
    setModalOpen(true);
  };

  const handleSaveLead = async (formData, leadId) => {
    if (leadId) {
      await leadsApi.update(leadId, formData);
      showToast('Lead updated successfully.');
    } else {
      await leadsApi.create(formData);
      showToast('New lead added to pipeline.');
    }
    await fetchLeads();
  };

  const handleStatusChange = async (leadId, newStatus) => {
    setUpdatingStatusId(leadId);
    setError('');
    try {
      await leadsApi.updateStatus(leadId, newStatus);
      showToast(`Status updated to ${newStatus}.`);
      await fetchLeads();
    } catch (err) {
      setError(err.message || 'Could not update lead status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingLead) return;
    setIsDeleting(true);
    setError('');
    try {
      await leadsApi.remove(deletingLead.id);
      if (drawerLeadId === deletingLead.id) setDrawerLeadId(null);
      setDeletingLead(null);
      showToast('Lead deleted.');
      await fetchLeads();
    } catch (err) {
      setError(err.message || 'Failed to delete lead.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setSourceFilter('All');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar user={user} onAddLead={handleOpenCreate} onLogout={logout} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lead Pipeline</h1>
            <p className="text-sm text-slate-500">
              Monitor potential customers, update statuses, and organize timely follow-ups.
            </p>
          </div>
          {toast && (
            <div className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold shadow-sm self-start sm:self-auto">
              {toast}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <KpiCards
          stats={stats}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />

        <LeadFilters
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          source={sourceFilter}
          onSourceChange={setSourceFilter}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onReset={handleResetFilters}
          totalCount={leads.length}
        />

        <LeadTable
          leads={leads}
          viewMode={viewMode}
          loading={loading}
          updatingId={updatingStatusId}
          onStatusChange={handleStatusChange}
          onView={(lead) => setDrawerLeadId(lead.id)}
          onEdit={handleOpenEdit}
          onDelete={setDeletingLead}
          onAddLead={handleOpenCreate}
        />
      </main>

      <LeadModal
        isOpen={modalOpen}
        initialLead={editingLead}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveLead}
      />

      <LeadDetailDrawer
        leadId={drawerLeadId}
        onClose={() => setDrawerLeadId(null)}
        onEdit={handleOpenEdit}
        onLeadUpdated={fetchLeads}
      />

      <ConfirmDeleteModal
        lead={deletingLead}
        deleting={isDeleting}
        onCancel={() => setDeletingLead(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

function AppShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Restoring session...
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
