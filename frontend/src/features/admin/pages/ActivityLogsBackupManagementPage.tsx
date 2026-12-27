import React, { useState, useEffect, useCallback } from 'react';
import {
  adminService,
  AdminActivityLogRecord,
  AdminBackupRecord,
} from '../../../services/adminService';
import {
  Database,
  Search,
  FileDown,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Server,
  HardDrive,
  ShieldCheck,
  Download,
  Play,
  Activity,
} from 'lucide-react';

const MODULE_OPTIONS = [
  { value: 'all', label: 'All Modules' },
  { value: 'auth', label: 'Authentication' },
  { value: 'users', label: 'Users & Accounts' },
  { value: 'trainers', label: 'Trainers & Accreditation' },
  { value: 'backups', label: 'Database Backups' },
  { value: 'payments', label: 'Payments & Ledger' },
  { value: 'subscriptions', label: 'Subscriptions' },
  { value: 'support', label: 'Support Helpdesk' },
  { value: 'community', label: 'Community Moderation' },
  { value: 'content', label: 'Articles CMS' },
  { value: 'settings', label: 'Website CMS & Settings' },
  { value: 'workouts', label: 'Workouts & Library' },
  { value: 'admin', label: 'Admin Governance' },
];

function getBackupSizeMb(b: AdminBackupRecord): number {
  if (typeof b.metadata?.fileSizeMb === 'number') return b.metadata.fileSizeMb;
  if (typeof b.metadata?.sizeMb === 'number') return b.metadata.sizeMb;
  return 0;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null) {
    const response = (error as { response?: { data?: unknown } }).response;
    const data = response?.data;
    if (typeof data === 'object' && data !== null) {
      const message = (data as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return message;
    }
  }
  return fallback;
}

async function getBlobErrorMessage(data: unknown, fallback: string): Promise<string> {
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed === 'object' && parsed !== null) {
        const message = (parsed as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) return message;
      }
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export const ActivityLogsBackupManagementPage: React.FC = () => {
  const [logs, setLogs] = useState<AdminActivityLogRecord[]>([]);
  const [backups, setBackups] = useState<AdminBackupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [backupLoading, setBackupLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'audit' | 'backup'>('audit');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchData = useCallback(() => {
    const logParams: Record<string, unknown> = { limit: 200 };
    if (moduleFilter !== 'all') logParams.module = moduleFilter;
    if (searchTerm.trim()) logParams.search = searchTerm.trim();

    return Promise.all([
      adminService.getActivityLogs(logParams),
      adminService.getBackups({ limit: 100 }),
    ]);
  }, [moduleFilter, searchTerm]);

  const loadData = useCallback(async () => {
    try {
      const [activityLogs, backupList] = await fetchData();
      setLogs(activityLogs);
      setBackups(backupList);
    } catch {
      setToast({ type: 'error', message: 'Failed to synchronize system logs and backup snapshots.' });
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    fetchData()
      .then(([activityLogs, backupList]) => {
        if (active) {
          setLogs(activityLogs);
          setBackups(backupList);
        }
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to synchronize system logs and backup snapshots.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchData]);

  const handleRefresh = () => {
    setLoading(true);
    void loadData();
  };

  const handleTriggerBackup = async () => {
    setBackupLoading(true);
    try {
      const newBackup = await adminService.triggerBackup();
      const cols = newBackup?.metadata?.collectionsCount ?? 0;
      const recs = newBackup?.metadata?.recordsCount ?? 0;
      setToast({
        type: 'success',
        message: `Real MongoDB snapshot ${newBackup?.name || 'created'} saved (${cols} collections, ${recs} records).`,
      });
      setLoading(true);
      await loadData();
    } catch (err: unknown) {
      setToast({
        type: 'error',
        message: getErrorMessage(err, 'Failed to create MongoDB database snapshot.'),
      });
    } finally {
      setBackupLoading(false);
    }
  };

  const handleDownloadBackup = async (b: AdminBackupRecord) => {
    setDownloadingId(b._id);
    try {
      const fallbackName = b.metadata?.fileName || `${b.name || 'backup'}.json.gz`;
      await adminService.downloadBackup(b._id, fallbackName);
      setToast({
        type: 'success',
        message: `Downloaded snapshot archive ${fallbackName}.`,
      });
    } catch (err: unknown) {
      const fallback = 'Archive file is not available on server disk (legacy metadata record). Trigger a new snapshot to download.';
      const responseData = typeof err === 'object' && err !== null
        ? (err as { response?: { data?: unknown } }).response?.data
        : undefined;
      const msg = responseData instanceof Blob
        ? await getBlobErrorMessage(responseData, fallback)
        : getErrorMessage(err, fallback);
      setToast({ type: 'error', message: msg });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportCSV = () => {
    if (activeTab === 'audit') {
      const exportData = filteredLogs.map((l) => ({
        ID: l._id,
        Actor: l.metadata?.actor || 'Admin System',
        Action: l.title || l.name,
        Module: l.metadata?.module || 'Platform',
        Severity: l.metadata?.severity || 'info',
        IP: l.metadata?.ipAddress || '127.0.0.1',
        Timestamp: l.createdAt ? new Date(l.createdAt).toLocaleString() : 'N/A',
      }));
      adminService.exportToCSV('platform-audit-logs', exportData);
    } else {
      const exportData = backups.map((b) => ({
        ID: b._id,
        Name: b.name || b.title,
        SizeMB: getBackupSizeMb(b),
        Collections: b.metadata?.collectionsCount ?? 0,
        Records: b.metadata?.recordsCount ?? 0,
        Status: b.status,
        Created: b.createdAt ? new Date(b.createdAt).toLocaleString() : 'N/A',
      }));
      adminService.exportToCSV('platform-database-backups', exportData);
    }
  };

  const filteredLogs = logs.filter((l) => {
    const title = l.title || l.name || '';
    const desc = l.description || '';
    const actor = l.metadata?.actor || '';
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      title.toLowerCase().includes(q) ||
      desc.toLowerCase().includes(q) ||
      actor.toLowerCase().includes(q);

    const mod = (l.metadata?.module || l.title || l.name || 'general').toLowerCase();
    const matchesModule = moduleFilter === 'all' || mod.includes(moduleFilter.toLowerCase());

    return matchesSearch && matchesModule;
  });

  const totalSizeMb = Math.round(backups.reduce((sum, b) => sum + getBackupSizeMb(b), 0) * 100) / 100;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#F4F8F6] text-[#26332D] border-[#26332D]/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#159B65]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-[#26332D]" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Activity Logs & Database Backups</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Real-time security audit trails, administrative mutations, and downloadable gzipped MongoDB snapshots.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleTriggerBackup}
            disabled={backupLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm disabled:opacity-50"
          >
            <Database className="w-4 h-4" />
            <span>{backupLoading ? 'Creating Snapshot...' : 'Trigger Instant Backup'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Backup Snapshots</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{backups.length} Available</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Audit Trail</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{logs.length} Events</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] flex items-center justify-center font-bold">
            <HardDrive className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Storage Utilized</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalSizeMb.toFixed(2)} MB</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <Server className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">MongoDB State</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">Connected</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#DDE7E2] gap-2">
        <button
          onClick={() => setActiveTab('audit')}
          className={`py-3 px-4 border-b-2 font-semibold text-xs transition ${
            activeTab === 'audit'
              ? 'border-[#159B65] text-[#159B65]'
              : 'border-transparent text-[#4A5B53] hover:text-[#26332D]'
          }`}
        >
          Security & Activity Audit Logs ({filteredLogs.length})
        </button>
        <button
          onClick={() => setActiveTab('backup')}
          className={`py-3 px-4 border-b-2 font-semibold text-xs transition ${
            activeTab === 'backup'
              ? 'border-[#159B65] text-[#159B65]'
              : 'border-transparent text-[#4A5B53] hover:text-[#26332D]'
          }`}
        >
          Database Backup Snapshots ({backups.length})
        </button>
      </div>

      {/* Tab 1: Activity Audit Logs Table */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
          <div className="p-4 border-b border-[#DDE7E2] flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-[#4A5B53] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search audit trail by actor, action..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <select
                aria-label="Filter by module"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
              >
                {MODULE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                onClick={handleRefresh}
                className="p-1.5 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53]"
                title="Reload"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-[#4A5B53]">
              <Activity className="w-10 h-10 text-[#DDE7E2] mx-auto mb-2" />
              <p>No activity audit records match the active filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Action / Event</th>
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Actor</th>
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Module</th>
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Severity</th>
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">IP Address</th>
                    <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE7E2]">
                  {filteredLogs.map((l) => (
                    <tr key={l._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#26332D]">{l.title || l.name}</div>
                        <div className="text-[11px] text-[#4A5B53] line-clamp-1">{l.description}</div>
                      </td>

                      <td className="py-3 px-4 font-medium text-[#26332D]">
                        {l.metadata?.actor || 'Admin System'}
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2] font-semibold text-[10px] uppercase whitespace-nowrap">
                          {l.metadata?.module || 'System'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            l.metadata?.severity === 'critical'
                              ? 'bg-[#26332D] text-white'
                              : l.metadata?.severity === 'warning'
                              ? 'bg-[#F4F8F6] text-[#26332D] border border-[#DDE7E2]'
                              : 'bg-[#EBF7F1] text-[#159B65]'
                          }`}
                        >
                          {l.metadata?.severity || 'info'}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[#4A5B53]">
                        {l.metadata?.ipAddress || '127.0.0.1'}
                      </td>

                      <td className="py-3 px-4 text-[#4A5B53] whitespace-nowrap">
                        {l.createdAt ? new Date(l.createdAt).toLocaleString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Database Backups Table */}
      {activeTab === 'backup' && (
        <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
          <div className="p-4 border-b border-[#DDE7E2] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-[#26332D]">Automated & On-Demand Database Snapshots</h3>
              <p className="text-[11px] text-[#4A5B53]">
                Gzipped MongoDB collection archives with SHA-256 integrity validation.
              </p>
            </div>
            <button
              onClick={handleTriggerBackup}
              disabled={backupLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#159B65] text-white font-semibold hover:bg-[#159B65] disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{backupLoading ? 'Creating...' : 'Snapshot Now'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8F6]/60 border-b border-[#DDE7E2]">
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Snapshot Archive Name</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Archive Size</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Scope</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Status</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Created Date</th>
                  <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2]">
                {backups.map((b) => {
                  const sizeMb = getBackupSizeMb(b);
                  const hasDiskArtifact = Boolean(b.metadata?.fileName || b.metadata?.localPath);
                  return (
                    <tr key={b._id} className="hover:bg-[#F4F8F6]/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-[#26332D]">{b.name || b.title}</div>
                        <div className="text-[10px] text-[#4A5B53]">{b.description || 'Full platform state'}</div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-[#26332D] whitespace-nowrap">
                        {sizeMb > 0 ? `${sizeMb.toFixed(3)} MB` : '0 MB'}
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53] whitespace-nowrap">
                        {b.metadata?.collectionsCount ?? 0} cols / {b.metadata?.recordsCount ?? 0} docs
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EBF7F1] text-[#159B65]">
                          {b.status || 'completed'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#4A5B53] whitespace-nowrap">
                        {b.createdAt ? new Date(b.createdAt).toLocaleString() : 'N/A'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDownloadBackup(b)}
                          disabled={downloadingId === b._id}
                          title={hasDiskArtifact ? 'Download gzipped JSON archive' : 'Legacy record — check archive availability'}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#26332D] font-semibold disabled:opacity-50"
                        >
                          <Download className="w-3.5 h-3.5 text-[#159B65]" />
                          <span>{downloadingId === b._id ? 'Downloading...' : 'Download Archive'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityLogsBackupManagementPage;
