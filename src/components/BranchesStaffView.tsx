import React, { useState } from 'react';
import { Building2, Plus, UserCheck } from 'lucide-react';
import type { EmployeeRole, ERPState, RolePermissions } from '../types/erp';
import type { FinancialSnapshot } from '../utils/accounting';
import { TRANSLATIONS } from '../i18n/translations';
import { ROLE_PERMISSION_PRESETS } from '../data/seedData';

const ROLES: EmployeeRole[] = [
  'Owner',
  'Administrator',
  'Branch Manager',
  'Accountant',
  'Repair Technician',
  'Software Technician',
  'Sales Employee',
];

interface BranchesStaffViewProps {
  state: ERPState;
  snapshot: FinancialSnapshot;
  onAddBranch: (name: string, city: string, phone: string, address: string) => void;
  onAddEmployee: (
    name: string,
    email: string,
    phone: string,
    role: EmployeeRole,
    branchId: string,
    commissionRate: number,
  ) => void;
  onTogglePermission: (employeeId: string, key: keyof RolePermissions) => void;
  onSwitchActiveEmployee: (employeeId: string) => void;
}

export const BranchesStaffView: React.FC<BranchesStaffViewProps> = ({
  state,
  snapshot,
  onAddBranch,
  onAddEmployee,
  onTogglePermission,
  onSwitchActiveEmployee,
}) => {
  const t = TRANSLATIONS[state.settings.language];
  const cur = state.settings.currency;

  const [bName, setBName] = useState('');
  const [bCity, setBCity] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bAddr, setBAddr] = useState('');

  const [eName, setEName] = useState('');
  const [eEmail, setEEmail] = useState('');
  const [ePhone, setEPhone] = useState('');
  const [eRole, setERole] = useState<EmployeeRole>('Sales Employee');
  const [eBranch, setEBranch] = useState(state.branches[0]?.id || '');
  const [eComm, setEComm] = useState('5');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Building2 className="w-5 h-5 text-blue-700 dark:text-blue-400" />
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {t.nav.branches}
        </h1>
      </div>

      {/* Multi-Branch Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Branch Performance Comparison</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="text-start py-3 px-4 font-medium">{t.common.branch}</th>
                  <th className="text-end py-3 px-4 font-medium">Revenue</th>
                  <th className="text-end py-3 px-4 font-medium">Costs & Expenses</th>
                  <th className="text-end py-3 px-4 font-medium">Net Profit</th>
                  <th className="text-end py-3 px-4 font-medium">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {snapshot.branchComparison.map((bc) => (
                  <tr key={bc.branchId}>
                    <td className="py-3 px-4 font-medium">{bc.branchName}</td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums">
                      {cur}
                      {bc.revenue.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums text-amber-600">
                      {cur}
                      {bc.expenses.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums font-semibold text-emerald-600">
                      {cur}
                      {bc.netProfit.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-end font-mono text-xs text-slate-500">
                      {bc.repairsCount} rep · {bc.salesCount} pos
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Branch */}
        <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold">Create Store Branch</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bName.trim() || !bCity.trim()) return;
              onAddBranch(bName.trim(), bCity.trim(), bPhone.trim(), bAddr.trim());
              setBName('');
              setBCity('');
              setBPhone('');
              setBAddr('');
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="Branch Name *"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            />
            <input
              type="text"
              required
              value={bCity}
              onChange={(e) => setBCity(e.target.value)}
              placeholder="City *"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            />
            <input
              type="text"
              value={bPhone}
              onChange={(e) => setBPhone(e.target.value)}
              placeholder="Phone"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            />
            <input
              type="text"
              value={bAddr}
              onChange={(e) => setBAddr(e.target.value)}
              placeholder="Address"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Branch</span>
            </button>
          </form>
        </div>
      </div>

      {/* Employee Accounts & RBAC */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-blue-700" />
            <h2 className="text-sm font-semibold">Employees & Role Permissions</h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Simulate / Active Staff View:</span>
            <select
              aria-label="Active employee role preview"
              value={state.activeEmployeeId}
              onChange={(e) => onSwitchActiveEmployee(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            >
              {state.employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="text-start py-2.5 px-3 font-medium">Employee</th>
                <th className="text-start py-2.5 px-3 font-medium">Role / Branch</th>
                <th className="text-center py-2.5 px-2 font-medium">Sales</th>
                <th className="text-center py-2.5 px-2 font-medium">Profits</th>
                <th className="text-center py-2.5 px-2 font-medium">Expenses</th>
                <th className="text-center py-2.5 px-2 font-medium">Debts</th>
                <th className="text-center py-2.5 px-2 font-medium">Inventory</th>
                <th className="text-center py-2.5 px-2 font-medium">Reports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.employees.map((emp) => {
                const branch = state.branches.find((b) => b.id === emp.branchId);
                const permKeys: (keyof RolePermissions)[] = [
                  'viewSales',
                  'viewProfits',
                  'viewExpenses',
                  'viewCustomerDebts',
                  'viewInventory',
                  'viewReports',
                ];
                return (
                  <tr key={emp.id}>
                    <td className="py-2.5 px-3 font-medium">
                      {emp.name}
                      <div className="text-[11px] text-slate-500">{emp.email}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      {emp.role} · {branch?.name}
                    </td>
                    {permKeys.map((pk) => (
                      <td key={pk} className="py-2.5 px-2 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${emp.name} ${pk}`}
                          checked={emp.permissions[pk]}
                          onChange={() => onTogglePermission(emp.id, pk)}
                          className="w-4 h-4 accent-blue-700"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add Employee */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!eName.trim()) return;
            onAddEmployee(
              eName.trim(),
              eEmail.trim() || 'staff@kurdmobile.local',
              ePhone.trim(),
              eRole,
              eBranch || state.branches[0]?.id || '',
              Math.max(0, Number(eComm) || 0),
            );
            setEName('');
            setEEmail('');
            setEPhone('');
          }}
          className="grid grid-cols-1 sm:grid-cols-6 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800"
        >
          <input
            type="text"
            required
            value={eName}
            onChange={(e) => setEName(e.target.value)}
            placeholder="Staff Name *"
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
          />
          <input
            type="email"
            value={eEmail}
            onChange={(e) => setEEmail(e.target.value)}
            placeholder="Email"
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
          />
          <select
            value={eRole}
            onChange={(e) => setERole(e.target.value as EmployeeRole)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={eBranch}
            onChange={(e) => setEBranch(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
          >
            {state.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            max={100}
            value={eComm}
            onChange={(e) => setEComm(e.target.value)}
            placeholder="Comm %"
            className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
          >
            Add Staff
          </button>
        </form>
      </div>

      {/* Activity Audit Log */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold">Activity Audit Log</h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto text-xs">
          {state.activityLogs.length === 0 ? (
            <div className="py-4 text-center text-slate-500">{t.common.noData}</div>
          ) : (
            state.activityLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between gap-4">
                <div>
                  <span className="font-medium">{log.employeeName}</span>{' '}
                  <span className="text-slate-500">
                    ({log.role}) · {log.action} · {log.details}
                  </span>
                </div>
                <span className="font-mono text-slate-400 shrink-0">
                  {log.createdAt.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export { ROLE_PERMISSION_PRESETS };
