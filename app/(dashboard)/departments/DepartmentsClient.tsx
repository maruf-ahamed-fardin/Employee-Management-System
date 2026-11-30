'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Plus, Users } from 'lucide-react';
import { toast } from 'sonner';

export function DepartmentsClient({ initialDepartments = [] }: { initialDepartments: any[] }) {
  const [departments, setDepartments] = useState<any[]>(initialDepartments);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !code) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, code, description }),
      });
      const data = await res.json();
      if (data.success) {
        setDepartments([...departments, { ...data.data, _count: { employees: 0 } }]);
        toast.success(`Department "${name}" created`);
        setAddOpen(false);
        setName('');
        setCode('');
        setDescription('');
      } else {
        toast.error(data.error || 'Failed to create department');
      }
    } catch {
      toast.error('Network error creating department');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)} size="sm">
          <Plus className="size-4" />
          Add Department
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <Card key={dept.id} className="transition-colors hover:border-input">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-base text-foreground">
                  <Link href={`/departments/${dept.id}`} className="hover:text-brand-blue transition-colors hover:underline">
                    {dept.name}
                  </Link>
                </h3>
                <Badge variant="secondary" className="font-mono text-xs shrink-0">
                  {dept.code}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {dept.description || 'No division description provided.'}
                </p>
              </div>

              {/* Department Head */}
              {dept.head && (
                <div className="flex items-center gap-2 py-2.5 border-y">
                  <div className="size-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-xs font-semibold text-indigo-800 dark:text-indigo-200 shrink-0">
                    {`${dept.head.firstName[0]}${dept.head.lastName[0]}`}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {dept.head.firstName} {dept.head.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Head · {dept.head.position?.title || 'Manager'}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-1 flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 font-medium text-foreground">
                    <Users className="size-3.5 text-muted-foreground" />
                    {dept._count?.employees || 0} Staff
                  </span>
                  {dept._count?.positions != null && (
                    <span>
                      {dept._count.positions} positions
                    </span>
                  )}
                </div>
                <Link
                  href={`/departments/${dept.id}`}
                  className="font-medium text-sm text-brand-blue hover:underline inline-flex items-center gap-1"
                >
                  View →
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>


      {/* Add Department Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Department</DialogTitle>
            <DialogDescription>Define a new organizational department</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground">Department Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5"
                placeholder="e.g. Design & User Experience"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Department Code *</label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                className="mt-1.5 font-mono uppercase"
                placeholder="e.g. DUX"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Description</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5"
                placeholder="Short summary of responsibilities"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
