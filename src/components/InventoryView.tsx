import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Boxes, PackagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { AccessoryCategory, ERPState, InventoryItem, RolePermissions } from '../types/erp';
import { TRANSLATIONS } from '../i18n/translations';
import { generateBarcodeValue } from '../utils/barcode';
import { BarcodeSvg } from './QrAndBarcode';

const ALL_CATEGORIES: AccessoryCategory[] = [
  'Chargers',
  'Cables',
  'Headphones',
  'Cases',
  'Screen Protectors',
  'Power Banks',
  'Speakers',
  'Other Accessories',
  'Spare Parts',
];

interface InventoryViewProps {
  state: ERPState;
  permissions: RolePermissions;
  onAddInventoryItem: (payload: Omit<InventoryItem, 'id' | 'updatedAt'>) => void;
  onUpdateInventoryItem?: (
    itemId: string,
    updates: Partial<Pick<InventoryItem, 'name' | 'category' | 'purchasePrice' | 'sellingPrice' | 'minStock'>>,
  ) => void;
  onRestockFromSupplier?: (payload: {
    itemId: string;
    quantity: number;
    unitCost: number;
    supplierId?: string;
    paidNow: number;
    note: string;
  }) => { ok: boolean; error?: string };
  onDeleteInventoryItem: (itemId: string) => void;
  onAdjustStock: (
    itemId: string,
    delta: number,
    type: 'purchase' | 'damaged' | 'adjustment',
    note: string,
  ) => { ok: boolean; error?: string };
  onTransferBranchStock: (itemId: string, toBranchId: string, qty: number) => { ok: boolean; error?: string };
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  state,
  permissions,
  onAddInventoryItem,
  onUpdateInventoryItem,
  onRestockFromSupplier,
  onDeleteInventoryItem,
  onAdjustStock,
  onTransferBranchStock,
}) => {
  const t = TRANSLATIONS[state.settings.language];
  const cur = state.settings.currency;
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'accessory' | 'spare_part' | 'low'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [transferItem, setTransferItem] = useState<InventoryItem | null>(null);
  const [transferBranch, setTransferBranch] = useState('');
  const [transferQty, setTransferQty] = useState('1');
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCat, setEditCat] = useState<AccessoryCategory>('Chargers');
  const [editCost, setEditCost] = useState('0');
  const [editSell, setEditSell] = useState('0');
  const [editMin, setEditMin] = useState('0');
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState('10');
  const [restockCost, setRestockCost] = useState('0');
  const [restockSupplierId, setRestockSupplierId] = useState('');
  const [restockPaid, setRestockPaid] = useState('0');
  const [restockNote, setRestockNote] = useState('');
  const [actionError, setActionError] = useState('');

  // New Product Form
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState(generateBarcodeValue('MOB'));
  const [category, setCategory] = useState<AccessoryCategory>('Chargers');
  const [itemType, setItemType] = useState<'accessory' | 'spare_part'>('accessory');
  const [branchId, setBranchId] = useState(
    state.activeBranchId === 'ALL' ? state.branches[0]?.id || '' : state.activeBranchId,
  );
  const [purchasePrice, setPurchasePrice] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [quantity, setQuantity] = useState('0');
  const [minStock, setMinStock] = useState('2');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter((i) => {
      if (state.activeBranchId !== 'ALL' && i.branchId !== state.activeBranchId) return false;
      if (typeFilter === 'accessory' && i.itemType !== 'accessory') return false;
      if (typeFilter === 'spare_part' && i.itemType !== 'spare_part') return false;
      if (typeFilter === 'low' && i.quantity > i.minStock) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q)
      );
    });
  }, [state.inventory, state.activeBranchId, typeFilter, search]);

  const totalValuation = items.reduce((s, i) => s + Math.max(0, i.quantity) * i.purchasePrice, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddInventoryItem({
      name: name.trim(),
      sku: sku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
      barcode: barcode.trim() || generateBarcodeValue('ACC'),
      category,
      itemType,
      branchId,
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      quantity: Math.max(0, Math.floor(Number(quantity) || 0)),
      minStock: Math.max(0, Math.floor(Number(minStock) || 0)),
      damagedCount: 0,
    });
    setShowAdd(false);
    setName('');
    setSku('');
    setBarcode(generateBarcodeValue('MOB'));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Boxes className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {t.nav.inventory}
            </h1>
            <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Valuation: {cur}
              {totalValuation.toFixed(2)} · {items.length} SKUs
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t.pos.addProduct}</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {actionError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, barcode, or product name..."
            aria-label="Search inventory"
            className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          {(
            [
              ['all', 'All Items'],
              ['accessory', 'Accessories'],
              ['spare_part', 'Spare Parts'],
              ['low', 'Low Stock Alerts'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTypeFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                typeFilter === key
                  ? 'bg-paper dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="text-start py-3 px-4 font-medium">Product / SKU</th>
                <th className="text-start py-3 px-4 font-medium">Barcode</th>
                <th className="text-start py-3 px-4 font-medium">{t.common.branch}</th>
                <th className="text-end py-3 px-4 font-medium">Cost / Sell</th>
                <th className="text-end py-3 px-4 font-medium">Stock</th>
                <th className="text-end py-3 px-4 font-medium">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const branch = state.branches.find((b) => b.id === item.branchId);
                  const isLow = item.quantity <= item.minStock;
                  return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.category} · <span className="font-mono">{item.sku}</span>
                        {item.damagedCount > 0 ? ` · Damaged: ${item.damagedCount}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <BarcodeSvg code={item.barcode} height={26} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {branch?.name || item.branchId}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums text-xs">
                      <div>
                        Cost {cur}
                        {item.purchasePrice.toFixed(2)}
                      </div>
                      <div className="font-semibold text-blue-700 dark:text-blue-400">
                        Sell {cur}
                        {item.sellingPrice.toFixed(2)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums">
                      <div
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isLow
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                        <span>{item.quantity}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">Min {item.minStock}</div>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center gap-1">
                        {onRestockFromSupplier && (
                          <button
                            type="button"
                            onClick={() => {
                              setRestockItem(item);
                              setRestockQty('10');
                              setRestockCost(String(item.purchasePrice));
                              setRestockSupplierId(item.supplierId || '');
                              setRestockPaid('0');
                              setRestockNote('');
                            }}
                            aria-label={`Restock ${item.name}`}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <PackagePlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onUpdateInventoryItem && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditItem(item);
                              setEditName(item.name);
                              setEditCat(item.category);
                              setEditCost(String(item.purchasePrice));
                              setEditSell(String(item.sellingPrice));
                              setEditMin(String(item.minStock));
                            }}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setActionError('');
                            const r = onAdjustStock(item.id, -1, 'damaged', 'Marked damaged');
                            if (!r.ok && r.error) setActionError(r.error);
                          }}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          Damaged
                        </button>
                        {state.branches.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setTransferItem(item);
                              setTransferBranch(
                                state.branches.find((b) => b.id !== item.branchId)?.id || '',
                              );
                            }}
                            aria-label={`Transfer ${item.name} to another branch`}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {permissions.allowNegativeStockOverride && (
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => onDeleteInventoryItem(item.id)}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement Log */}
      <div className="bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Stock Movement History
        </h2>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto text-xs">
          {state.stockMovements.length === 0 ? (
            <p className="py-4 text-center text-slate-500">{t.common.noData}</p>
          ) : (
            state.stockMovements.slice(0, 15).map((mov) => (
              <div key={mov.id} className="py-2 flex items-center justify-between gap-4">
                <div>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {mov.itemName}
                  </span>{' '}
                  <span className="text-slate-500">
                    · {mov.type} · {mov.referenceId} · {mov.employeeName}
                  </span>
                </div>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    mov.quantityDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {mov.quantityDelta > 0 ? `+${mov.quantityDelta}` : mov.quantityDelta}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold">{t.pos.addProduct}</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product Name *"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU"
                  className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="Barcode"
                  className="px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value as 'accessory' | 'spare_part')}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                >
                  <option value="accessory">Accessory</option>
                  <option value="spare_part">Spare Part</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AccessoryCategory)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                >
                  {ALL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Purchase</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Selling</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Min Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editItem && onUpdateInventoryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold">
              {t.common.edit} · {editItem.sku}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!editName.trim()) return;
                onUpdateInventoryItem(editItem.id, {
                  name: editName.trim(),
                  category: editCat,
                  purchasePrice: Math.max(0, Number(editCost) || 0),
                  sellingPrice: Math.max(0, Number(editSell) || 0),
                  minStock: Math.max(0, Math.floor(Number(editMin) || 0)),
                });
                setEditItem(null);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
              />
              <select
                value={editCat}
                onChange={(e) => setEditCat(e.target.value as AccessoryCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Purchase</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={editCost}
                    onChange={(e) => setEditCost(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Selling</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={editSell}
                    onChange={(e) => setEditSell(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Min Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={editMin}
                    onChange={(e) => setEditMin(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditItem(null)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {restockItem && onRestockFromSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold">Restock / PO · {restockItem.name}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActionError('');
                const res = onRestockFromSupplier({
                  itemId: restockItem.id,
                  quantity: Math.max(1, Math.floor(Number(restockQty) || 0)),
                  unitCost: Math.max(0, Number(restockCost) || 0),
                  supplierId: restockSupplierId || undefined,
                  paidNow: Math.max(0, Number(restockPaid) || 0),
                  note: restockNote.trim(),
                });
                if (!res.ok && res.error) setActionError(res.error);
                setRestockItem(null);
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-slate-500 mb-1">Supplier (Optional)</label>
                <select
                  value={restockSupplierId}
                  onChange={(e) => setRestockSupplierId(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                >
                  <option value="">-- Direct Stock Entry --</option>
                  {state.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.company || s.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={restockQty}
                    onChange={(e) => setRestockQty(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Unit Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={restockCost}
                    onChange={(e) => setRestockCost(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Paid Cash</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    disabled={!restockSupplierId}
                    value={restockPaid}
                    onChange={(e) => setRestockPaid(e.target.value)}
                    className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950 disabled:opacity-50"
                  />
                </div>
              </div>
              <input
                type="text"
                value={restockNote}
                onChange={(e) => setRestockNote(e.target.value)}
                placeholder="Invoice / PO Note"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockItem(null)}
                  className="px-4 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-emerald-600 text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {transferItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-paper dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold">Transfer Stock · {transferItem.name}</h3>
            <select
              value={transferBranch}
              onChange={(e) => setTransferBranch(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            >
              {state.branches
                .filter((b) => b.id !== transferItem.branchId)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    To: {b.name}
                  </option>
                ))}
            </select>
            <input
              type="number"
              min={1}
              max={transferItem.quantity}
              value={transferQty}
              onChange={(e) => setTransferQty(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-paper dark:bg-slate-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferItem(null)}
                className="px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = onTransferBranchStock(
                    transferItem.id,
                    transferBranch,
                    Math.max(1, Number(transferQty) || 1),
                  );
                  if (!res.ok && res.error) setActionError(res.error);
                  setTransferItem(null);
                }}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white"
              >
                Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
