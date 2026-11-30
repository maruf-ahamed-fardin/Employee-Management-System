'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Laptop,
  Monitor,
  Smartphone,
  Headphones,
  Armchair,
  Box,
  Plus,
  Search,
  RefreshCw,
  Wrench,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AddAssetModal } from '@/components/assets/AddAssetModal';
import { AssignAssetModal } from '@/components/assets/AssignAssetModal';
import { toast } from 'sonner';
import { confirmDialog } from '@/components/ui/confirm';

interface AssetRecord {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  model: string | null;
  serialNumber: string | null;
  purchaseDate: string | null;
  purchaseCost: number;
  currency: string;
  condition: string;
  status: string;
  assignedToId: string | null;
  assignedAt: string | null;
  location: string | null;
  notes: string | null;
  employeeCode?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  departmentName?: string;
}

const CATEGORY_MAP: Record<string, { label: string; icon: any }> = {
  LAPTOP: { label: 'Laptops', icon: Laptop },
  MONITOR: { label: 'Monitors', icon: Monitor },
  MOBILE: { label: 'Mobile / Testing', icon: Smartphone },
  PERIPHERAL: { label: 'Peripherals', icon: Headphones },
  FURNITURE: { label: 'Furniture', icon: Armchair },
  OTHER: { label: 'Other', icon: Box },
};

export function AssetsClient({ employees = [] }: { employees: any[] }) {
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    assigned: 0,
    available: 0,
    maintenance: 0,
    retired: 0,
    valuation: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<AssetRecord | null>(null);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (categoryFilter !== 'ALL') params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/assets?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.data) {
        setAssets(data.data.items || []);
        if (data.data.summary) {
          setSummary(data.data.summary);
        }
      }
    } catch (err) {
      console.error('Failed to load assets', err);
      toast.error('Failed to load asset inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [statusFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAssets();
  };

  const handleReturnAsset = async (asset: AssetRecord) => {
    const confirmed = await confirmDialog({
      title: 'Return asset to inventory?',
      description: `${asset.name} (${asset.assetTag}) will be checked back in to inventory storage.`,
      confirmLabel: 'Return Asset',
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RETURN' }),
      });
      if (!res.ok) throw new Error('Failed to return asset');
      toast.success(`${asset.assetTag} checked into storage`);
      fetchAssets();
    } catch (err: any) {
      toast.error(err.message || 'Error returning asset');
    }
  };

  const handleMaintenance = async (asset: AssetRecord) => {
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MAINTENANCE' }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      toast.success(`${asset.assetTag} marked under maintenance`);
      fetchAssets();
    } catch (err: any) {
      toast.error(err.message || 'Error updating asset');
    }
  };

  const handleDelete = async (asset: AssetRecord) => {
    const confirmed = await confirmDialog({
      title: 'Delete this asset?',
      description: `${asset.name} (${asset.assetTag}) will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete Asset',
      tone: 'danger',
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete asset');
      toast.success('Asset deleted successfully');
      fetchAssets();
    } catch (err: any) {
      toast.error(err.message || 'Error deleting asset');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: 'BDT',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const conditionClass = (condition: string) =>
    condition === 'NEW'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
      : condition === 'GOOD'
      ? 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25'
      : condition === 'FAIR'
      ? 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
      : 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25';

  const statusClass = (status: string) =>
    status === 'AVAILABLE'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
      : status === 'ASSIGNED'
      ? 'bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/25'
      : status === 'MAINTENANCE'
      ? 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
      : 'bg-muted text-muted-foreground ring-border';

  const statusDot = (status: string) =>
    status === 'AVAILABLE'
      ? 'bg-emerald-500'
      : status === 'ASSIGNED'
      ? 'bg-indigo-500 dark:bg-indigo-400'
      : status === 'MAINTENANCE'
      ? 'bg-amber-500'
      : 'bg-slate-400';

  const kpis = [
    {
      label: 'Total inventory',
      value: summary.total,
      unit: 'items',
      meta: `Valuation: ${formatCurrency(summary.valuation)}`,
    },
    {
      label: 'Assigned to staff',
      value: summary.assigned,
      unit: `(${summary.total > 0 ? Math.round((summary.assigned / summary.total) * 100) : 0}% in use)`,
      meta: 'Actively issued & tracked',
    },
    {
      label: 'Available in stock',
      value: summary.available,
      unit: 'ready to deploy',
      meta: 'In IT lockers & storage',
    },
    {
      label: 'In repair / service',
      value: summary.maintenance,
      unit: 'units',
      meta: 'Hardware servicing & upgrades',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">
            Asset Inventory & Hardware Tracking
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage company-issued laptops, displays, mobile testing gear, and office assets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchAssets}>
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={() => setAddModalOpen(true)}>
            <Plus className="size-4" />
            Register Asset
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-4 sm:p-5 rounded-md bg-card border border-border shadow-xs">
            <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tabular-nums">{kpi.value}</span>
              <span className="text-xs text-muted-foreground">{kpi.unit}</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{kpi.meta}</div>
          </div>
        ))}
      </div>

      {/* Inventory panel: status tabs, filters, table */}
      <div className="rounded-md border border-border bg-card shadow-xs overflow-hidden">
        {/* Status Tabs (underline) & Search */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 px-4 pt-2 lg:pt-0 border-b border-border">
          <div className="flex items-center gap-4 overflow-x-auto scrollbar-none -mb-px" role="tablist">
            {[
              { id: 'ALL', label: 'All Equipment', count: summary.total },
              { id: 'AVAILABLE', label: 'Available', count: summary.available },
              { id: 'ASSIGNED', label: 'Assigned', count: summary.assigned },
              { id: 'MAINTENANCE', label: 'Maintenance', count: summary.maintenance },
              { id: 'RETIRED', label: 'Retired', count: summary.retired },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`h-11 border-b-2 text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    active
                      ? 'border-indigo-800 text-foreground dark:border-indigo-400'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-xs px-1.5 rounded-sm tabular-nums ${
                      active ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="w-full lg:w-72 pb-3 lg:pb-0">
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search by tag, name, serial, staff..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-3 h-9"
              />
            </div>
          </form>
        </div>

        {/* Category filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto px-4 py-3 border-b border-border scrollbar-none">
          <span className="text-xs font-medium text-muted-foreground shrink-0 mr-1">Category</span>
          {[['ALL', 'All Categories'] as const, ...Object.entries(CATEGORY_MAP).map(([key, item]) => [key, item.label] as const)].map(
            ([key, label]) => {
              const active = categoryFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setCategoryFilter(key)}
                  aria-pressed={active}
                  className={`h-7 px-2.5 rounded-sm text-xs font-medium whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'bg-card border-border text-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              );
            }
          )}
        </div>

        {/* Inventory Table */}
        {loading ? (
          <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
            <RefreshCw className="size-5 animate-spin" />
            <p className="text-sm">Loading hardware inventory...</p>
          </div>
        ) : assets.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Box className="size-8 text-muted-foreground" />
            <div>
              <p className="text-foreground font-medium">No assets found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Try modifying your search or filter criteria, or register a new asset.
              </p>
            </div>
            <Button onClick={() => setAddModalOpen(true)} variant="outline" size="sm" className="mt-2">
              <Plus className="size-4" /> Register Asset
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 border-b border-border text-xs text-muted-foreground uppercase font-medium tracking-wide">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Asset & Model</th>
                  <th className="py-2.5 px-4 font-medium">Tag & Serial</th>
                  <th className="py-2.5 px-4 font-medium">Condition</th>
                  <th className="py-2.5 px-4 font-medium">Current Assignee</th>
                  <th className="py-2.5 px-4 font-medium">Location / Value</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assets.map((asset) => {
                  const CategoryIcon = CATEGORY_MAP[asset.category]?.icon || Box;
                  const isAssigned = asset.status === 'ASSIGNED';
                  const isAvailable = asset.status === 'AVAILABLE';
                  const isMaintenance = asset.status === 'MAINTENANCE';

                  return (
                    <tr key={asset.id} className="hover:bg-muted/50 transition-colors">
                      {/* Asset & Model */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-sm bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                            <CategoryIcon className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-foreground">{asset.name}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                              {asset.model || CATEGORY_MAP[asset.category]?.label}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Tag & Serial */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="inline-block font-mono text-xs font-medium bg-muted text-foreground border border-border px-1.5 py-0.5 rounded-sm">
                            {asset.assetTag}
                          </div>
                          {asset.serialNumber && (
                            <div className="text-xs font-mono text-muted-foreground truncate max-w-[140px]">
                              SN: {asset.serialNumber}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Condition */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-sm text-xs font-medium ring-1 ring-inset ${conditionClass(
                            asset.condition
                          )}`}
                        >
                          {asset.condition}
                        </span>
                      </td>

                      {/* Current Assignee */}
                      <td className="py-3 px-4">
                        {asset.assignedToId && asset.firstName ? (
                          <div className="flex items-center gap-2">
                            <div className="size-7 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200 flex items-center justify-center font-semibold text-xs shrink-0">
                              {asset.firstName[0]}
                            </div>
                            <div>
                              <div className="font-medium text-foreground">
                                {asset.firstName} {asset.lastName}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {asset.employeeCode} • {asset.departmentName || 'Staff'}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">In Storage (Available)</span>
                        )}
                      </td>

                      {/* Location & Value */}
                      <td className="py-3 px-4">
                        <div className="text-foreground font-medium tabular-nums">
                          {formatCurrency(asset.purchaseCost || 0)}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 truncate max-w-[140px]">
                          {asset.location || 'Dhaka HQ'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-medium ring-1 ring-inset ${statusClass(
                            asset.status
                          )}`}
                        >
                          <span className={`size-1.5 rounded-full ${statusDot(asset.status)}`} />
                          {asset.status}
                        </span>
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {isAvailable && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedAsset(asset);
                                setAssignModalOpen(true);
                              }}
                            >
                              Assign
                            </Button>
                          )}

                          {isAssigned && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReturnAsset(asset)}
                              title="Check in / return asset back to IT storage"
                            >
                              <RotateCcw className="size-3.5 text-muted-foreground" />
                              Return
                            </Button>
                          )}

                          {!isMaintenance && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleMaintenance(asset)}
                              className="size-8 p-0 rounded-md text-muted-foreground hover:text-foreground"
                              title="Mark for repair/maintenance"
                              aria-label="Mark for repair/maintenance"
                            >
                              <Wrench className="size-4" />
                            </Button>
                          )}

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(asset)}
                            className="size-8 p-0 rounded-md text-muted-foreground hover:text-rose-700 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10"
                            title="Delete asset"
                            aria-label="Delete asset"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddAssetModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        employees={employees}
        onSuccess={fetchAssets}
      />

      <AssignAssetModal
        open={assignModalOpen}
        onOpenChange={setAssignModalOpen}
        asset={selectedAsset}
        employees={employees}
        onSuccess={fetchAssets}
      />
    </div>
  );
}
