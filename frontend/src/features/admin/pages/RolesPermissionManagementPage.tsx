import React from 'react';
import { adminService } from '../../../services/adminService';
import {
  Lock,
  Shield,
  ShieldCheck,
  FileDown,
  Users,
  Award,
} from 'lucide-react';

export const RolesPermissionManagementPage: React.FC = () => {
  const permissionsMatrix = [
    { module: 'User Account Lifecycle', user: 'Self Only', trainer: 'Assigned Clients', admin: 'Full Platform' },
    { module: 'Coach Accreditation & Approval', user: 'No Access', trainer: 'Submit Application', admin: 'Approve / Deny / Revoke' },
    { module: 'Workout & Exercise Database', user: 'Read & Log', trainer: 'Create Plans for Clients', admin: 'Master CMS & Delete' },
    { module: 'Nutrition & Meal Database', user: 'Read & Track', trainer: 'Prescribe Diets', admin: 'Curate Food Items' },
    { module: 'Financials & Subscriptions', user: 'Subscribe / Purchase', trainer: 'View Earnings', admin: 'Refunds & Plan Tier CMS' },
    { module: 'Community Moderation', user: 'Post & Report', trainer: 'Post & Comment', admin: 'Censor, Hide & Delete' },
    { module: 'System Backups & Telemetry', user: 'No Access', trainer: 'No Access', admin: 'Trigger Snapshot & Audit' },
    { module: 'Platform Broadcasts', user: 'Receive Only', trainer: 'Receive Only', admin: 'Dispatch Universal Broadcasts' },
  ];

  const handleExportPDF = () => {
    adminService.exportToPDF('RBAC Governance & Platform Security Matrix', [
      {
        title: 'Platform Role Architecture Policy',
        lines: [
          'Governing Policy: Exactly Three Fixed Roles (User, Trainer, Admin)',
          'Administrative Cap: Exactly ONE Authorized Admin Account',
          'Super Admin Prohibition: Enforced (No elevation of privileges permitted)',
          'Role Hierarchy: Strict RBAC with token signature verification on all mutating endpoints',
        ],
      },
      {
        title: 'Module Access Privileges',
        lines: permissionsMatrix.map((p) => `${p.module}: User [${p.user}] | Trainer [${p.trainer}] | Admin [${p.admin}]`),
      },
    ]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Roles & RBAC Governance</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Enforce role-based access control policies, privilege boundaries and architectural role caps.
          </p>
        </div>
        <button
          onClick={handleExportPDF}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm w-fit"
        >
          <FileDown className="w-4 h-4" />
          <span>Export Governance PDF</span>
        </button>
      </div>

      {/* Role Architecture Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* User Role Card */}
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F4F8F6] text-[#26332D] flex items-center justify-center font-bold">
              <Users className="w-5 h-5 text-[#159B65]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#26332D]">Role: User (Athlete)</h2>
              <span className="text-[11px] text-[#4A5B53] font-medium">Standard Consumer Tier</span>
            </div>
          </div>
          <p className="text-xs text-[#4A5B53] leading-relaxed">
            Registered fitness members tracking personal workouts, monitoring nutritional intake, participating in community challenges and booking accredited trainers.
          </p>
          <div className="pt-2 border-t border-[#DDE7E2] text-[11px] font-semibold text-[#159B65]">
            Scope: Private profile data, client telemetry
          </div>
        </div>

        {/* Trainer Role Card */}
        <div className="bg-white rounded-2xl border border-[#DDE7E2] p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#26332D]">Role: Trainer (Coach)</h2>
              <span className="text-[11px] text-[#4A5B53] font-medium">Accredited Professional Tier</span>
            </div>
          </div>
          <p className="text-xs text-[#4A5B53] leading-relaxed">
            Certified personal trainers and coaches verified by platform administration. Granted permissions to author training regimens, manage client appointments and earn consultation payouts.
          </p>
          <div className="pt-2 border-t border-[#DDE7E2] text-[11px] font-semibold text-[#159B65]">
            Scope: Assigned client rosters, trainer schedule
          </div>
        </div>

        {/* Admin Role Card */}
        <div className="bg-white rounded-2xl border-2 border-[#159B65] p-5 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#26332D] text-white flex items-center justify-center font-bold">
              <Lock className="w-5 h-5 text-[#159B65]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#26332D]">Role: Admin</h2>
              <span className="text-[11px] font-semibold text-[#159B65]">Single Authorized Account</span>
            </div>
          </div>
          <p className="text-xs text-[#4A5B53] leading-relaxed">
            Universal platform governor possessing exclusive authorization for financial settlements, database snapshots, coach approvals, and user moderation.
          </p>
          <div className="pt-2 border-t border-[#DDE7E2] text-[11px] font-semibold text-[#26332D]">
            Policy: Exactly ONE account authorized
          </div>
        </div>
      </div>

      {/* Strict Policy Banner */}
      <div className="bg-white p-5 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="space-y-1 text-xs">
          <h3 className="font-bold text-[#26332D]">Architectural Role Protection Guardrails Enforced</h3>
          <p className="text-[#4A5B53] leading-relaxed">
            Platform governance mandates exactly three roles (User, Trainer, Admin). No Super Admin role exists or can be provisioned. All sensitive mutations require Admin role verification in backend middleware (<code className="bg-[#F4F8F6] px-1 py-0.5 rounded font-mono text-[10px]">authenticate, requireRole('admin')</code>).
          </p>
        </div>
      </div>

      {/* Permission Access Matrix Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden text-xs">
        <div className="p-4 border-b border-[#DDE7E2] bg-[#F4F8F6]/60 flex items-center justify-between">
          <h3 className="font-bold text-[#26332D]">Platform Module Authorization Matrix (RBAC)</h3>
          <span className="text-[11px] font-semibold text-[#159B65]">All 8 System Domains Protected</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DDE7E2] bg-white text-[11px]">
                <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Platform Subsystem</th>
                <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Athlete (User) Role</th>
                <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Coach (Trainer) Role</th>
                <th className="py-3 px-4 font-bold text-[#4A5B53] uppercase">Admin Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE7E2]">
              {permissionsMatrix.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F4F8F6]/50 transition">
                  <td className="py-3.5 px-4 font-semibold text-[#26332D]">
                    {row.module}
                  </td>
                  <td className="py-3.5 px-4 text-[#4A5B53]">
                    <span className="px-2 py-0.5 rounded-md bg-[#F4F8F6] border border-[#DDE7E2] font-medium text-[11px]">
                      {row.user}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[#4A5B53]">
                    <span className="px-2 py-0.5 rounded-md bg-[#EBF7F1] text-[#159B65] font-medium text-[11px]">
                      {row.trainer}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-md bg-[#26332D] text-white font-bold text-[11px] flex items-center gap-1.5 w-fit">
                      <Shield className="w-3 h-3 text-[#159B65]" />
                      {row.admin}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RolesPermissionManagementPage;
