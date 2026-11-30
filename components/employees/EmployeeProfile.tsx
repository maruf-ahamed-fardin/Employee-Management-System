'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  MapPin,
  Droplet,
  Edit3,
  FileText,
  QrCode as QrIcon,
  Download,
  Plus,
  CheckCircle2,
  Circle,
  ChevronRight,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatDate, formatCurrency } from '@/lib/utils/date';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AssignTaskModal } from '@/components/employees/AssignTaskModal';
import { toast } from 'sonner';

export function EmployeeProfile({
  employee,
  assets = [],
}: {
  employee: any;
  assets?: any[];
}) {
  const [qrOpen, setQrOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [tasks, setTasks] = useState<any[]>(employee.tasks || []);
  const fullName = `${employee.firstName} ${employee.lastName}`;
  const initials = `${employee.firstName[0] || ''}${employee.lastName[0] || ''}`.toUpperCase();

  let address: any = {};
  let emergency: any = {};
  try {
    address = typeof employee.address === 'string' ? JSON.parse(employee.address) : employee.address || {};
    emergency = typeof employee.emergencyContact === 'string' ? JSON.parse(employee.emergencyContact) : employee.emergencyContact || {};
  } catch {}

  const handleDownloadVCard = () => {
    const vCardData = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${fullName}`,
      `N:${employee.lastName};${employee.firstName};;;`,
      `ORG:SeloraX;${employee.department?.name || 'Department'}`,
      `TITLE:${employee.position?.title || 'Staff'}`,
      `EMAIL;TYPE=WORK:${employee.email}`,
      `TEL;TYPE=WORK:${employee.businessPhone || employee.phone}`,
      `NOTE:SeloraX Employee Code: ${employee.employeeCode}`,
      'END:VCARD',
    ].join('\r\n');

    const blob = new Blob([vCardData], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${employee.employeeCode}-${fullName.replace(/\s+/g, '_')}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Contact saved for ${fullName}`);
  };

  return (
    <div className="space-y-6">
      {/* Profile Header Banner */}
      <div className="rounded-md border bg-card p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <Avatar initials={initials} src={employee.photoUrl} size="lg" className="ring-1 ring-border" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  {fullName}
                </h1>
                <Badge variant={employee.status === 'ACTIVE' ? 'success' : 'secondary'}>
                  {employee.status}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {employee.position?.title || 'Team Member'} · {employee.department?.name || 'Department'}
                <span className="mx-1.5">·</span>
                <span className="font-mono text-foreground">{employee.employeeCode}</span>
              </p>
              {employee.headline && (
                <p className="mt-1.5 max-w-lg text-sm text-muted-foreground">
                  {employee.headline}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start lg:justify-end">
            <Button variant="outline" size="sm" onClick={handleDownloadVCard}>
              <Download className="size-4" />
              vCard
            </Button>
            <Button variant="outline" size="sm" onClick={() => setQrOpen(true)}>
              <QrIcon className="size-4" />
              QR Code
            </Button>
            <Link href={`/employees/${employee.id}/documents`}>
              <Button variant="outline" size="sm">
                <FileText className="size-4" />
                Documents
              </Button>
            </Link>
            <Link href={`/employees/${employee.id}/edit`}>
              <Button size="sm">
                <Edit3 className="size-4" />
                Edit Profile
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Quick Contact & Metadata */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                  <Mail className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Work Email</p>
                  <a href={`mailto:${employee.email}`} className="block truncate font-medium text-foreground transition-colors hover:text-brand-blue hover:underline">
                    {employee.email}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                  <Phone className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Personal Phone</p>
                  <a href={`tel:${employee.phone}`} className="block truncate font-medium text-foreground transition-colors hover:text-brand-blue hover:underline">
                    {employee.phone}
                  </a>
                </div>
              </div>

              {employee.businessPhone && (
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                    <Phone className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Direct / Business</p>
                    <a href={`tel:${employee.businessPhone}`} className="block truncate font-medium text-foreground transition-colors hover:text-brand-blue hover:underline">
                      {employee.businessPhone}
                    </a>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">Work Location</p>
                  <p className="truncate font-medium text-foreground">
                    {employee.workLocation || 'Dhaka HQ, Bangladesh'}
                  </p>
                </div>
              </div>

              {employee.bloodGroup && (
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                    <Droplet className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Blood Group</p>
                    <p className="font-medium text-foreground">
                      {employee.bloodGroup}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Emergency Contact */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Emergency Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <p className="font-semibold text-foreground">
                {emergency.name || 'Not provided'}
              </p>
              <p className="text-muted-foreground">
                Relationship: <span className="font-medium text-foreground">{emergency.relationship || 'N/A'}</span>
              </p>
              <p className="text-muted-foreground">
                Phone: <span className="font-medium text-foreground">{emergency.phone || 'N/A'}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right 2 Columns: Employment, Department, Reports */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Employment Overview</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Department</span>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {employee.department?.name || 'General'}
                </p>
              </div>

              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Designation</span>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {employee.position?.title || 'Staff'}
                </p>
              </div>

              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Employment Type</span>
                <p className="mt-1 text-sm font-semibold text-foreground capitalize">
                  {employee.employmentType?.replace(/_/g, ' ') || 'Full Time'}
                </p>
              </div>

              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Date of Joining</span>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {formatDate(employee.joiningDate)}
                </p>
              </div>

              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Base Compensation</span>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {formatCurrency(employee.salary || 65000)} / mo
                </p>
              </div>

              <div className="rounded-sm border bg-muted/40 p-3">
                <span className="font-medium text-muted-foreground">Direct Reports</span>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {employee.directReports?.length || 0} direct reports
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Assigned Work & Tasks Card */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Assigned Tasks & Workload ({tasks.length})
                </CardTitle>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAssignOpen(true)}
                className="gap-1.5"
              >
                <Plus className="size-4" />
                <span>Assign Task</span>
              </Button>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No active tasks assigned to this employee.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {tasks.map((task) => {
                    const isDone = task.status === 'DONE';
                    return (
                      <div
                        key={task.id}
                        className={`flex items-start gap-2.5 rounded-sm border p-3 text-sm transition-colors ${
                          isDone
                            ? 'bg-muted/40'
                            : 'bg-card hover:border-input'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = isDone ? 'IN_PROGRESS' : 'DONE';
                            setTasks((prev) =>
                              prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
                            );
                            fetch(`/api/tasks/${task.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ status: nextStatus }),
                            }).then((r) => r.json()).then((d) => {
                              if (d.success) toast.success(`Task status updated`);
                            });
                          }}
                          className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                          aria-label={isDone ? 'Mark as In Progress' : 'Mark as Done'}
                          title={isDone ? 'Mark as In Progress' : 'Mark as Done'}
                        >
                          {isDone ? (
                            <CheckCircle2 className="size-4 text-emerald-700 dark:text-emerald-400" />
                          ) : (
                            <Circle className="size-4" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`font-medium ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                              {task.description}
                            </p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-sm bg-muted px-1.5 py-0.5 font-medium text-foreground">
                              {task.priority}
                            </span>
                            {task.category && (
                              <span className="text-muted-foreground font-mono">#{task.category}</span>
                            )}
                            {task.dueDate && (
                              <span className="text-muted-foreground">
                                Due {formatDate(task.dueDate)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Hardware & Assets */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Assigned Hardware & Assets ({assets.length})
                </CardTitle>
              </div>
              <Link
                href="/assets"
                className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
              >
                <span>Inventory Hub</span>
                <ChevronRight className="size-4" />
              </Link>
            </CardHeader>
            <CardContent>
              {assets.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No company hardware or devices currently issued to this employee.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {assets.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-sm border bg-muted/40 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-foreground">
                            {item.name}
                          </div>
                          {item.model && (
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              {item.model}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 rounded-sm border bg-card px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                          {item.assetTag}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                        <span className="font-mono">SN: {item.serialNumber || 'N/A'}</span>
                        <span className="font-medium text-foreground">{item.condition}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Reporting Line */}
          {employee.manager && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Reporting Manager</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar initials={`${employee.manager.firstName[0]}${employee.manager.lastName[0]}`} size="md" />
                  <div>
                    <Link
                      href={`/employees/${employee.manager.id}`}
                      className="text-sm font-semibold text-foreground transition-colors hover:text-brand-blue hover:underline"
                    >
                      {employee.manager.firstName} {employee.manager.lastName}
                    </Link>
                    <p className="text-xs text-muted-foreground">Department Lead / Manager</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Direct Reports */}
          {employee.directReports && employee.directReports.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Team Members Under Supervision</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {employee.directReports.map((report: any) => (
                  <div key={report.id} className="flex items-center gap-3 rounded-sm border p-2.5">
                    <Avatar initials={`${report.firstName[0]}${report.lastName[0]}`} size="sm" />
                    <div className="min-w-0">
                      <Link href={`/employees/${report.id}`} className="block truncate text-sm font-medium text-foreground hover:underline">
                        {report.firstName} {report.lastName}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">{report.position?.title || 'Associate'}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* QR Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-xs text-center">
          <DialogHeader>
            <DialogTitle>{fullName}</DialogTitle>
            <DialogDescription>SeloraX Digital ID QR</DialogDescription>
          </DialogHeader>
          <div className="my-2 flex flex-col items-center justify-center rounded-md border bg-white p-4">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                typeof window !== 'undefined' ? `${window.location.origin}/employees/${employee.id}` : ''
              )}`}
              alt="QR Code"
              className="size-44 object-contain"
            />
            <p className="mt-2 text-xs font-mono font-semibold text-slate-900">{employee.employeeCode}</p>
          </div>
          <Button variant="secondary" onClick={() => setQrOpen(false)} className="w-full">
            Done
          </Button>
        </DialogContent>
      </Dialog>

      {/* Assign Task Modal */}
      <AssignTaskModal
        open={assignOpen}
        onOpenChange={setAssignOpen}
        targetEmployee={{
          id: employee.id,
          employeeCode: employee.employeeCode,
          firstName: employee.firstName,
          lastName: employee.lastName,
          photoUrl: employee.photoUrl,
          department: employee.department,
          position: employee.position,
        }}
        onTaskAssigned={(newTask) => {
          setTasks((prev) => [newTask, ...prev]);
        }}
      />
    </div>
  );
}
