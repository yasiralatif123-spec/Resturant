import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, RefreshCw, AlertOctagon, Inbox, Phone, User, Pencil, Trash2, AlertTriangle, X } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { AddRiderModal } from './AddRiderModal';

const RIDERS_TABLE = 'Riders';

function getRiderId(rider) {
  const id = rider?.id ?? rider?.ID ?? rider?.Id ?? rider?._id ?? rider?.uuid;
  return id === undefined ? null : id;
}

function getRiderName(rider) {
  const value = rider?.Name ?? rider?.name;
  return String(value ?? '').trim() || 'Unnamed Rider';
}

function getRiderPhone(rider) {
  const value = rider?.['Phone number'] ?? rider?.['phone_number'] ?? rider?.phone ?? rider?.Phone;
  return value === undefined || value === null ? '' : String(value);
}

export function RidersList() {
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRider, setEditingRider] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [riderToDelete, setRiderToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchRiders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);

    try {
      let query = supabase.from(RIDERS_TABLE).select('*').order('id', { ascending: false });
      let { data, error: fetchError } = await query;

      // Fallback if "id" column is unavailable
      if (fetchError && /id/i.test(fetchError.message || '')) {
        const fallback = await supabase.from(RIDERS_TABLE).select('*');
        data = fallback.data;
        fetchError = fallback.error;
      }

      if (fetchError) throw fetchError;
      setRiders(data || []);
    } catch (err) {
      console.error('Error fetching riders:', err);
      setError(err?.message || 'Could not load riders. Please try again.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        let query = supabase.from(RIDERS_TABLE).select('*').order('id', { ascending: false });
        let { data, error: fetchError } = await query;

        // Fallback if "id" column is unavailable
        if (fetchError && /id/i.test(fetchError.message || '')) {
          const fallback = await supabase.from(RIDERS_TABLE).select('*');
          data = fallback.data;
          fetchError = fallback.error;
        }

        if (fetchError) throw fetchError;
        if (!ignore) setRiders(data || []);
      } catch (err) {
        console.error('Error fetching riders:', err);
        if (!ignore) setError(err?.message || 'Could not load riders. Please try again.');
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const openAddModal = () => {
    setSubmitError('');
    setEditingRider(null);
    setIsModalOpen(true);
  };

  const openEditModal = (rider) => {
    setSubmitError('');
    setEditingRider(rider);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setSubmitError('');
    setIsModalOpen(false);
    setEditingRider(null);
  };

  const handleSaveRider = async ({ name, phone }) => {
    setSubmitting(true);
    setSubmitError('');

    const payload = {
      Name: name,
      'Phone number': phone,
    };

    try {
      const editingId = getRiderId(editingRider);
      if (editingId !== null) {
        const { data, error: updateError } = await supabase
          .from(RIDERS_TABLE)
          .update(payload)
          .eq('id', editingId)
          .select();

        if (updateError) {
          // Fallback for environments where returning rows is blocked
          const { error: retryError } = await supabase
            .from(RIDERS_TABLE)
            .update(payload)
            .eq('id', editingId);
          if (retryError) throw retryError;
        }

        const updated = Array.isArray(data) && data.length > 0 ? data[0] : { ...editingRider, ...payload };
        setRiders((prev) => prev.map((r) => (getRiderId(r) === editingId ? { ...r, ...updated } : r)));
      } else if (editingRider) {
        throw new Error('Could not update rider: missing rider ID.');
      } else {
        const { data, error: insertError } = await supabase
          .from(RIDERS_TABLE)
          .insert([payload])
          .select();

        if (insertError) throw insertError;

        const inserted = Array.isArray(data) && data.length > 0 ? data[0] : { ...payload, id: `temp-${Date.now()}` };
        setRiders((prev) => [inserted, ...prev]);
      }

      setIsModalOpen(false);
      setEditingRider(null);
      await fetchRiders(true);
      return true;
    } catch (err) {
      console.error('Error saving rider:', err);
      setSubmitError(err?.message || 'Failed to save rider.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRider = async () => {
    if (!riderToDelete) return;
    const deleteId = getRiderId(riderToDelete);
    if (deleteId === null) {
      setDeleteError('This rider cannot be deleted because no ID was found.');
      return;
    }

    setDeleting(true);
    setDeleteError('');

    try {
      const { error: deleteErr } = await supabase
        .from(RIDERS_TABLE)
        .delete()
        .eq('id', deleteId);

      if (deleteErr) throw deleteErr;

      setRiders((prev) => prev.filter((r) => getRiderId(r) !== deleteId));
      setRiderToDelete(null);
      await fetchRiders(true);
    } catch (err) {
      console.error('Error deleting rider:', err);
      setDeleteError(err?.message || 'Failed to delete rider.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 border-b border-[#E2E8F0] pb-6 dark:border-[#24364F] sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB] dark:bg-[#172B45] dark:border-[#2F4F7A] dark:text-[#7FB0F8]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6] sm:text-[30px] sm:leading-tight">
                  Riders
                </h2>
                <span className="inline-flex items-center rounded-md border border-[#D7E1EE] bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#475569] dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#B7C7D9]">
                  {riders.length} {riders.length === 1 ? 'rider' : 'riders'}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
                Manage delivery riders and their contact details.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => fetchRiders()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#D7E1EE] bg-white px-3.5 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
            title="Refresh riders"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#2563EB] dark:text-[#60A5FA]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Rider</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertOctagon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-100">Could not load riders</h4>
              <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200/80">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchRiders()}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:border-rose-500/20 dark:bg-transparent dark:text-rose-200 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {loading && riders.length === 0 ? (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238]">
          <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px] gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 dark:border-[#24364F] dark:bg-[#111C2F] sm:grid">
            <div className="h-3 w-14 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
            <div className="h-3 w-20 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
            <div className="h-3 w-16 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
          </div>
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#24364F]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px] sm:items-center sm:gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                  <div className="h-4 w-36 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                </div>
                <div className="h-4 w-32 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42] sm:ml-0 ml-12" />
                <div className="h-9 w-28 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42] sm:ml-auto" />
              </div>
            ))}
          </div>
        </div>
      ) : riders.length === 0 ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center dark:border-[#344C68] dark:bg-[#132033]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-[#2F4460] dark:bg-[#18283D] dark:text-[#9AACBF]">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold text-[#172B4D] dark:text-[#E8EEF6]">No riders yet</h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
            Add your first rider to keep contact details ready for deliveries.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Rider
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238]">
          <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px] gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:border-[#24364F] dark:bg-[#111C2F] dark:text-[#9AACBF] sm:grid">
            <span>Name</span>
            <span>Phone number</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-[#EDF2F7] dark:divide-[#24364F]">
            {riders.map((rider, index) => {
              const name = getRiderName(rider);
              const phone = getRiderPhone(rider) || 'No phone number';
              const riderId = getRiderId(rider);
              const key = riderId ?? `${name}-${phone}-${index}`;
              const canMutate = riderId !== null;

              return (
                <div
                  key={key}
                  className="grid grid-cols-1 gap-3 px-5 py-4 transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#18283D] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_180px] sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172B45] dark:text-[#7FB0F8]">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8] sm:hidden">Name</p>
                      <p className="truncate text-sm font-semibold text-[#172B4D] dark:text-[#E8EEF6]" title={name}>
                        {name}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 pl-12 sm:pl-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8] sm:hidden">Phone number</p>
                    <div className="flex items-center gap-2 text-sm text-[#475569] dark:text-[#C3D1E2]">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#8FA3BA]" />
                      <span className="truncate" title={phone}>{phone}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-12 sm:justify-end sm:pl-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(rider)}
                      disabled={!canMutate}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D7E1EE] bg-white px-3 text-xs font-semibold text-[#475569] transition-colors hover:border-[#93BDF8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#C3D1E2] dark:hover:border-[#3B82F6]/40 dark:hover:bg-[#172B45] dark:hover:text-[#93C5FD] cursor-pointer"
                      title={canMutate ? 'Edit rider' : 'Rider ID is required'}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setRiderToDelete(rider);
                      }}
                      disabled={!canMutate}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/20 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10 cursor-pointer"
                      title={canMutate ? 'Delete rider' : 'Rider ID is required'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isModalOpen && (
        <AddRiderModal
          key={editingRider ? `edit-${getRiderId(editingRider) ?? 'x'}` : 'add-rider'}
          isOpen={isModalOpen}
          onClose={closeModal}
          onSubmit={handleSaveRider}
          submitting={submitting}
          error={submitError}
          initialName={editingRider ? getRiderName(editingRider) : ''}
          initialPhone={editingRider ? getRiderPhone(editingRider) : ''}
          isEdit={Boolean(editingRider)}
        />
      )}

      {riderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70">
          <div
            className="relative w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-rider-title"
          >
            <button
              onClick={() => {
                if (deleting) return;
                setDeleteError('');
                setRiderToDelete(null);
              }}
              type="button"
              aria-label="Close dialog"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6] disabled:opacity-60"
              disabled={deleting}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-4 pr-8">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
                  Confirm delete
                </p>
                <h3 id="delete-rider-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
                  Delete rider?
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
                  This will remove <span className="font-medium text-[#172B4D] dark:text-[#E8EEF6]">{getRiderName(riderToDelete)}</span> from the riders list.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  if (deleting) return;
                  setDeleteError('');
                  setRiderToDelete(null);
                }}
                disabled={deleting}
                className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteRider}
                disabled={deleting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-rose-600 bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 hover:border-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? 'Deleting...' : 'Delete Rider'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
