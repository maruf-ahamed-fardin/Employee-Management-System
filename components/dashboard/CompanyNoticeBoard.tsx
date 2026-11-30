'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Bell, Pin, Plus, Send, Cake, PartyPopper, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: string;
  isPinned: boolean;
  authorName: string;
  category: string;
  createdAt: string;
}

interface HolidayItem {
  id: string;
  date: string;
  name: string;
}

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

export function CompanyNoticeBoard({ employees = [] }: { employees?: any[] }) {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Right Rail Tab state: HOLIDAYS, CELEBRATIONS, KUDOS
  const [pulseTab, setPulseTab] = useState<'HOLIDAYS' | 'CELEBRATIONS' | 'KUDOS'>('HOLIDAYS');
  const [kudosList, setKudosList] = useState<any[]>([]);
  const [kudosModalOpen, setKudosModalOpen] = useState(false);
  const [selectedReceiverId, setSelectedReceiverId] = useState(employees[0]?.id || '');
  const [selectedBadge, setSelectedBadge] = useState('Team Player');
  const [kudosMessage, setKudosMessage] = useState('');
  const [submittingKudos, setSubmittingKudos] = useState(false);

  // New announcement form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('NORMAL');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [annRes, holRes, kudosRes] = await Promise.all([
        fetch('/api/announcements'),
        fetch('/api/holidays').catch(() => null),
        fetch('/api/kudos').catch(() => null),
      ]);

      if (annRes.ok) {
        const annData = await annRes.json();
        setAnnouncements(annData.data || []);
      }

      if (holRes && holRes.ok) {
        const holData = await holRes.json();
        setHolidays(holData.data || []);
      } else {
        // High quality fallback public holidays if endpoint not seeded
        setHolidays([
          { id: 'h1', date: '2026-12-16', name: 'Victory Day' },
          { id: 'h2', date: '2027-01-01', name: "New Year's Day" },
          { id: 'h3', date: '2027-02-21', name: 'International Mother Language Day' },
          { id: 'h4', date: '2027-03-26', name: 'Independence Day' },
          { id: 'h5', date: '2027-04-14', name: 'Bengali New Year (Pohela Boishakh)' },
          { id: 'h6', date: '2027-05-01', name: 'May Day' },
        ]);
      }

      if (kudosRes && kudosRes.ok) {
        const kData = await kudosRes.json();
        setKudosList(kData.data || []);
      }
    } catch (err) {
      console.error('Failed to load notice board data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Compute upcoming birthdays and work anniversaries
  const celebrations: CelebrationItem[] = useMemo(() => {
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

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error('Title and message body are required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category,
          priority,
          isPinned,
          authorName: 'HR & Leadership',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to post');

      toast.success('Announcement published to company board');
      setTitle('');
      setContent('');
      setIsPinned(false);
      setModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Error publishing notice');
    } finally {
      setSubmitting(false);
    }
  };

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
    if (!selectedReceiverId || !kudosMessage.trim()) {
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
          message: kudosMessage.trim(),
        }),
      });

      if (!res.ok) throw new Error('Failed to send kudos');
      toast.success('Kudos published to the company wall!');
      setKudosMessage('');
      setKudosModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Error sending kudos');
    } finally {
      setSubmittingKudos(false);
    }
  };

  // Find next upcoming holiday
  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingHolidays = holidays
    .filter((h) => h.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextHoliday = upcomingHolidays[0];

  const getDaysUntil = (dateStr: string) => {
    const target = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today!';
    if (diff === 1) return 'Tomorrow';
    return `in ${diff} days`;
  };

  const formatHolidayDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return {
      day: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'short' }),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
    };
  };

  const pulseTabClass = (active: boolean) =>
    `flex-1 h-7 px-2 rounded-sm text-xs font-medium transition-colors text-center whitespace-nowrap cursor-pointer ${
      active
        ? 'bg-card text-foreground shadow-xs ring-1 ring-inset ring-border'
        : 'text-muted-foreground hover:text-foreground'
    }`;

  const fieldClass =
    'w-full rounded-md border border-input bg-card text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* 1. Notice Board & Announcements */}
      <div className="col-span-12 lg:col-span-8 flex flex-col rounded-md border bg-card text-card-foreground shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b p-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">Company Notice Board</h2>
            <p className="text-sm text-muted-foreground">Official corporate communications & town halls</p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="size-3.5" />
            <span>Post Notice</span>
          </Button>
        </div>

        {/* Notices Feed */}
        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading announcements...
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-12 text-center">
            <Bell className="size-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No notices posted yet.</p>
          </div>
        ) : (
          <div className="divide-y flex-1">
            {announcements.map((item) => (
              <div key={item.id} className="relative px-4 sm:px-5 py-4">
                {item.isPinned && (
                  <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary dark:bg-indigo-400" aria-hidden />
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium bg-accent text-accent-foreground">
                        <Pin className="size-3" />
                        Pinned
                      </span>
                    )}
                    <span className="rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                      #{item.category}
                    </span>
                    {item.priority === 'HIGH' && (
                      <span className="rounded-sm px-1.5 py-0.5 text-xs font-medium bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
                        Important
                      </span>
                    )}
                  </div>

                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {item.authorName}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-foreground mt-2 leading-snug">{item.title}</h3>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {item.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Company Pulse Hub: Holidays, Birthdays, Kudos */}
      <div className="col-span-12 lg:col-span-4 flex flex-col rounded-md border bg-card text-card-foreground p-4 sm:p-5 shadow-xs">
        {/* Segmented Switcher */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-muted mb-4">
          <button onClick={() => setPulseTab('HOLIDAYS')} className={pulseTabClass(pulseTab === 'HOLIDAYS')}>
            Holidays
          </button>
          <button onClick={() => setPulseTab('CELEBRATIONS')} className={pulseTabClass(pulseTab === 'CELEBRATIONS')}>
            Birthdays ({celebrations.length})
          </button>
          <button onClick={() => setPulseTab('KUDOS')} className={pulseTabClass(pulseTab === 'KUDOS')}>
            Kudos
          </button>
        </div>

        {/* Tab 1: Holidays Content */}
        {pulseTab === 'HOLIDAYS' && (
          <div className="space-y-3 flex-1">
            {/* Next Holiday Highlight */}
            {nextHoliday && (
              <div className="rounded-sm border border-indigo-200 bg-accent p-4 dark:border-indigo-400/25">
                <span className="text-xs font-medium text-accent-foreground">
                  Upcoming public holiday
                </span>
                <h3 className="text-base font-semibold tracking-tight mt-1 text-foreground">{nextHoliday.name}</h3>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-mono text-muted-foreground">{nextHoliday.date}</span>
                  <span className="rounded-sm bg-card px-1.5 py-0.5 font-medium text-foreground ring-1 ring-inset ring-border">
                    {getDaysUntil(nextHoliday.date)}
                  </span>
                </div>
              </div>
            )}

            {/* Holiday Chronological List */}
            <div className="divide-y max-h-72 overflow-y-auto">
              {holidays.slice(0, 5).map((h) => {
                const dateObj = formatHolidayDate(h.date);
                const isPast = h.date < todayStr;

                return (
                  <div key={h.id} className="flex items-center gap-3 py-2.5">
                    {/* Date Chip */}
                    <div className="flex flex-col items-center justify-center size-10 rounded-sm border bg-card text-center shrink-0">
                      <span className="text-xs text-muted-foreground leading-none">
                        {dateObj.month}
                      </span>
                      <span className="text-sm font-semibold text-foreground leading-none mt-0.5 tabular-nums">{dateObj.day}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${isPast ? 'text-muted-foreground' : 'text-foreground'}`}>
                        {h.name}
                      </p>
                      <p className="text-xs text-muted-foreground">{dateObj.weekday} · Paid Corporate Leave</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Celebrations Content */}
        {pulseTab === 'CELEBRATIONS' && (
          <div className="divide-y max-h-80 overflow-y-auto flex-1">
            {celebrations.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No birthdays or work milestones in the next 45 days.
              </div>
            ) : (
              celebrations.map((item) => {
                const isBday = item.type === 'BIRTHDAY';
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 py-3">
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
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 flex-wrap">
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

        {/* Tab 3: Kudos Content */}
        {pulseTab === 'KUDOS' && (
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b">
              <span className="text-sm font-medium text-foreground">Recent appreciations</span>
              <Button size="sm" onClick={() => setKudosModalOpen(true)}>
                <Plus className="size-3.5" />
                Give Kudos
              </Button>
            </div>

            <div className="divide-y max-h-72 overflow-y-auto flex-1">
              {kudosList.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No kudos posted yet. Be the first to applaud a colleague!
                </div>
              ) : (
                kudosList.map((k) => (
                  <div key={k.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="font-medium text-sm text-foreground">
                          {k.receiverFirstName} {k.receiverLastName}
                        </span>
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
          </div>
        )}
      </div>

      {/* Post Notice Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">Post Company Announcement</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Broadcast critical company updates, policy adjustments, and town hall invites.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateAnnouncement} className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium text-foreground">Announcement Title *</label>
              <Input
                type="text"
                required
                placeholder="e.g. Q4 Quarterly Performance Review..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-foreground">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`mt-1.5 h-9 px-3 ${fieldClass}`}
                >
                  <option value="General">General</option>
                  <option value="Event">Event</option>
                  <option value="Policy">Policy</option>
                  <option value="HR">HR & Culture</option>
                  <option value="Engineering">Engineering</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className={`mt-1.5 h-9 px-3 ${fieldClass}`}
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High / Important</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">Announcement Body *</label>
              <textarea
                rows={3}
                required
                placeholder="Write message details..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className={`mt-1.5 p-2.5 resize-none ${fieldClass}`}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="pinNotice"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="size-4 rounded-sm border-input accent-indigo-800 dark:accent-indigo-400"
              />
              <label htmlFor="pinNotice" className="text-sm text-foreground cursor-pointer">
                Pin to top of company board
              </label>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                <Send className="size-4" />
                {submitting ? 'Publishing...' : 'Publish Notice'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Give Kudos Dialog */}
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
                className={`h-9 px-3 ${fieldClass}`}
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
                value={kudosMessage}
                onChange={(e) => setKudosMessage(e.target.value)}
                placeholder="e.g. Thanks for helping troubleshoot the production deployment yesterday!"
                className={`p-2.5 resize-none ${fieldClass}`}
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
