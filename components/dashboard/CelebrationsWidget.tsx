'use client';

import React, { useState, useEffect } from 'react';
import { Cake, Heart, Send, Plus, PartyPopper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface CelebrationItem {
  id: string;
  name: string;
  type: 'BIRTHDAY' | 'ANNIVERSARY';
  dateStr: string;
  detail: string;
  daysUntil: number;
}

const KUDOS_BADGES = [
  { label: 'Problem Solver', icon: '🧠' },
  { label: 'Team Player', icon: '🤝' },
  { label: 'Code Wizard', icon: '⚡' },
  { label: 'Culture Champion', icon: '🌟' },
  { label: 'Customer Hero', icon: '🎯' },
];

export function CelebrationsWidget({ employees = [] }: { employees: any[] }) {
  const [activeTab, setActiveTab] = useState<'CELEBRATIONS' | 'KUDOS'>('CELEBRATIONS');
  const [kudosList, setKudosList] = useState<any[]>([]);
  const [kudosModalOpen, setKudosModalOpen] = useState(false);
  const [selectedReceiverId, setSelectedReceiverId] = useState(employees[0]?.id || '');
  const [selectedBadge, setSelectedBadge] = useState('Team Player');
  const [message, setMessage] = useState('');
  const [submittingKudos, setSubmittingKudos] = useState(false);

  // Compute upcoming birthdays and work anniversaries
  const celebrations: CelebrationItem[] = React.useMemo(() => {
    const list: CelebrationItem[] = [];
    const today = new Date();
    const currentYear = today.getFullYear();

    employees.forEach((emp) => {
      const fullName = `${emp.firstName} ${emp.lastName}`;

      // 1. Birthday
      if (emp.dateOfBirth) {
        try {
          const dob = new Date(emp.dateOfBirth);
          let bdayThisYear = new Date(currentYear, dob.getMonth(), dob.getDate());
          if (bdayThisYear < today) {
            bdayThisYear = new Date(currentYear + 1, dob.getMonth(), dob.getDate());
          }
          const diffTime = bdayThisYear.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

          if (diffDays <= 45) {
            list.push({
              id: `bday-${emp.id}`,
              name: fullName,
              type: 'BIRTHDAY',
              dateStr: bdayThisYear.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              detail: diffDays === 0 ? 'Today' : `in ${diffDays} days`,
              daysUntil: diffDays,
            });
          }
        } catch {}
      }

      // 2. Work Anniversary
      if (emp.joiningDate) {
        try {
          const join = new Date(emp.joiningDate);
          const years = currentYear - join.getFullYear();
          if (years > 0) {
            let annivThisYear = new Date(currentYear, join.getMonth(), join.getDate());
            if (annivThisYear < today) {
              annivThisYear = new Date(currentYear + 1, join.getMonth(), join.getDate());
            }
            const diffTime = annivThisYear.getTime() - today.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays <= 45) {
              list.push({
                id: `anniv-${emp.id}`,
                name: fullName,
                type: 'ANNIVERSARY',
                dateStr: annivThisYear.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                detail: `${years} Year${years > 1 ? 's' : ''} at SeloraX`,
                daysUntil: diffDays,
              });
            }
          }
        } catch {}
      }
    });

    return list.sort((a, b) => a.daysUntil - b.daysUntil);
  }, [employees]);

  const fetchKudos = async () => {
    try {
      const res = await fetch('/api/kudos');
      const data = await res.json();
      if (res.ok && data.data) {
        setKudosList(data.data);
      }
    } catch {}
  };

  useEffect(() => {
    fetchKudos();
  }, []);

  const handleLikeKudos = async (id: string) => {
    setKudosList((prev) =>
      prev.map((k) => (k.id === id ? { ...k, likesCount: k.likesCount + 1 } : k))
    );
    try {
      await fetch('/api/kudos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      toast.success('Applauded!');
    } catch {}
  };

  const handleSendKudos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceiverId || !message.trim()) {
      toast.error('Please pick a teammate and enter an appreciation note');
      return;
    }

    setSubmittingKudos(true);
    try {
      const res = await fetch('/api/kudos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: selectedReceiverId,
          badge: selectedBadge,
          message: message.trim(),
        }),
      });

      if (!res.ok) throw new Error('Failed to send kudos');
      toast.success('Kudos published to the company wall!');
      setMessage('');
      setKudosModalOpen(false);
      fetchKudos();
    } catch (err: any) {
      toast.error(err.message || 'Error sending kudos');
    } finally {
      setSubmittingKudos(false);
    }
  };

  const tabClass = (active: boolean) =>
    `h-7 px-2.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-card text-foreground shadow-xs ring-1 ring-inset ring-border'
        : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <div className="rounded-md border bg-card text-card-foreground shadow-xs overflow-hidden">
      {/* Header with Segmented Switcher */}
      <div className="flex items-center justify-between gap-2 p-4 border-b">
        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-muted">
          <button onClick={() => setActiveTab('CELEBRATIONS')} className={tabClass(activeTab === 'CELEBRATIONS')}>
            Celebrations ({celebrations.length})
          </button>
          <button onClick={() => setActiveTab('KUDOS')} className={tabClass(activeTab === 'KUDOS')}>
            Peer Recognition
          </button>
        </div>

        {activeTab === 'KUDOS' && (
          <Button size="sm" onClick={() => setKudosModalOpen(true)}>
            <Plus className="size-3.5" />
            Give Kudos
          </Button>
        )}
      </div>

      {/* Tab 1: Celebrations Content */}
      {activeTab === 'CELEBRATIONS' && (
        <div className="max-h-72 overflow-y-auto divide-y">
          {celebrations.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No birthdays or work milestones in the next 45 days.
            </div>
          ) : (
            celebrations.map((item) => {
              const isBday = item.type === 'BIRTHDAY';
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-full flex items-center justify-center shrink-0 bg-muted text-muted-foreground">
                      {isBday ? <Cake className="size-4" /> : <PartyPopper className="size-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-foreground flex items-center gap-1.5">
                        <span className="truncate">{item.name}</span>
                        {item.daysUntil === 0 && (
                          <span className="px-1.5 py-0.5 rounded-sm text-xs font-medium bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/25">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <span>{isBday ? 'Birthday' : 'Work Milestone'}</span>
                        <span>·</span>
                        <span className="font-medium text-foreground">
                          {item.dateStr} ({item.detail})
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toast.success(`Wishes sent to ${item.name}!`)}
                  >
                    Wish
                  </Button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Kudos Wall Content */}
      {activeTab === 'KUDOS' && (
        <div className="max-h-72 overflow-y-auto divide-y">
          {kudosList.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No kudos posted yet. Be the first to applaud a colleague!
            </div>
          ) : (
            kudosList.map((k) => (
              <div key={k.id} className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="font-medium text-sm text-foreground">
                      {k.receiverFirstName} {k.receiverLastName}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">{k.receiverCode}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded-sm font-medium bg-accent text-accent-foreground">
                      {k.badge}
                    </span>
                  </div>

                  <button
                    onClick={() => handleLikeKudos(k.id)}
                    className="flex items-center gap-1 h-8 px-2 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                    aria-label="Applaud"
                  >
                    <Heart className="size-3.5" />
                    <span className="tabular-nums">{k.likesCount}</span>
                  </button>
                </div>

                <p className="text-sm text-foreground">&ldquo;{k.message}&rdquo;</p>

                <div className="text-xs text-muted-foreground flex items-center justify-between">
                  <span>From: {k.senderName}</span>
                  <span>{new Date(k.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Give Kudos Modal */}
      <Dialog open={kudosModalOpen} onOpenChange={setKudosModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">Give Peer Kudos</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Recognize and appreciate a teammate&apos;s hard work.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSendKudos} className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Select Colleague
              </label>
              <select
                value={selectedReceiverId}
                onChange={(e) => setSelectedReceiverId(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-input bg-card text-foreground text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Kudos Badge
              </label>
              <div className="grid grid-cols-2 gap-2">
                {KUDOS_BADGES.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setSelectedBadge(b.label)}
                    className={`h-9 px-3 rounded-sm border text-sm font-medium transition-colors text-left cursor-pointer ${
                      selectedBadge === b.label
                        ? 'border-primary bg-accent text-accent-foreground dark:border-indigo-400'
                        : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <span className="truncate block">{b.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Appreciation Message
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. Thanks for helping troubleshoot the production deployment yesterday!"
                className="w-full p-2.5 rounded-md border border-input bg-card text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setKudosModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingKudos}>
                <Send className="size-4" />
                <span>{submittingKudos ? 'Publishing...' : 'Publish Kudos'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
