import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  MapPin,
  Droplet,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CardActions } from '@/components/employee/CardActions';
import { ProfileLinks } from '@/components/employee/ProfileLinks';
import { SaveContactButton } from '@/components/employee/SaveContactButton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}): Promise<Metadata> {
  const { employeeId } = await params;
  const emp = await prisma.employee.findFirst({
    where: { OR: [{ id: employeeId }, { employeeCode: employeeId }], deletedAt: null },
    include: { position: true },
  });

  if (!emp) return { title: 'Card Not Found - SeloraX' };
  return {
    title: `${emp.firstName} ${emp.lastName} - Digital Profile Card | SeloraX`,
    description: `${emp.firstName} ${emp.lastName}, ${emp.position?.title || 'Team Member'} at SeloraX. Digital Business Card & Contact details.`,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.charAt(0) ?? ''}${parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : ''}`.toUpperCase();
}

export default async function TeamProfileCardPage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const { employeeId } = await params;

  const emp = await prisma.employee.findFirst({
    where: {
      OR: [{ id: employeeId }, { employeeCode: employeeId }],
      deletedAt: null,
    },
    include: {
      department: true,
      position: true,
      manager: true,
      teamProfile: {
        include: {
          links: true,
        },
      },
    },
  });

  if (!emp) {
    notFound();
  }

  const tp = emp.teamProfile;
  const fullName = `${emp.firstName} ${emp.lastName}`;
  const links = tp?.links.map((l) => ({ kind: l.kind, url: l.url })) || [];

  const cardData = {
    employeeCode: emp.employeeCode,
    fullName,
    department: emp.department?.name || 'General',
    position: emp.position?.title || 'Team Member',
    email: emp.email,
    businessPhone: tp?.businessPhone || emp.phone,
    personalPhone: tp?.showPersonalPhone !== false ? emp.phone : undefined,
    workLocation: emp.workLocation || 'Dhaka, Bangladesh',
    links,
  };

  return (
    <div className="mx-auto max-w-xl space-y-4 pb-12">
      {/* Back button */}
      <nav aria-label="Breadcrumb">
        <Link
          href="/team-profile"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Team Directory</span>
        </Link>
      </nav>

      {/* Main Digital Card Article */}
      <article className="overflow-hidden rounded-none border-y bg-card shadow-xs sm:rounded-md sm:border -mx-4 sm:mx-0">
        {/* SeloraX brand strip */}
        <div aria-hidden className="h-1.5 w-full bg-indigo-800 dark:bg-indigo-500" />

        <div className="flex flex-col items-center px-4 pt-8 pb-7 sm:px-8">
          {/* Avatar */}
          <div className="relative">
            <Avatar className="size-24 rounded-full ring-1 ring-border">
              {emp.photoUrl && <AvatarImage src={emp.photoUrl} alt={fullName} />}
              <AvatarFallback className="rounded-full font-semibold text-2xl">
                {getInitials(fullName)}
              </AvatarFallback>
            </Avatar>
            <span
              className="absolute bottom-1 right-1 size-4 rounded-full bg-emerald-500 ring-2 ring-card"
              title="Active Team Member"
            />
          </div>

          {/* Name & Headline */}
          <h1 className="mt-4 text-center text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {fullName}
          </h1>

          {(tp?.headline || emp.headline) && (
            <p className="mt-1 text-center text-sm text-muted-foreground max-w-md">
              {tp?.headline || emp.headline}
            </p>
          )}

          {/* Badge Pills */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
            <span className="rounded-sm border border-indigo-200 bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground dark:border-indigo-400/25">
              {emp.position?.title || 'Team Member'}
            </span>
            <span className="rounded-sm border bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
              {emp.employeeCode}
            </span>
            {emp.bloodGroup && (
              <span className="inline-flex items-center gap-1 rounded-sm border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                <Droplet className="size-3.5 text-muted-foreground" />
                {emp.bloodGroup}
              </span>
            )}
          </div>

          {/* Contact Information Block */}
          <div className="mt-6 w-full rounded-md border bg-card divide-y">
            {/* Email */}
            <div className="flex items-center gap-3.5 px-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                <Mail className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <a
                  href={`mailto:${emp.email}`}
                  className="block truncate text-sm font-medium text-foreground hover:text-brand-blue hover:underline transition-colors"
                >
                  {emp.email}
                </a>
                <span className="text-xs text-muted-foreground">Work Email</span>
              </div>
              <SaveContactButton card={cardData} variant="copy" />
            </div>

            {/* Business Phone */}
            {tp?.businessPhone && (
              <div className="flex items-center gap-3.5 px-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                  <Phone className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <a
                    href={`tel:${tp.businessPhone}`}
                    className="block truncate text-sm font-medium text-foreground hover:text-brand-blue hover:underline transition-colors"
                  >
                    {tp.businessPhone}
                  </a>
                  <span className="text-xs text-muted-foreground">Business Line</span>
                </div>
              </div>
            )}

            {/* Personal Phone (if allowed) */}
            {tp?.showPersonalPhone !== false && emp.phone && (
              <div className="flex items-center gap-3.5 px-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                  <Phone className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <a
                    href={`tel:${emp.phone}`}
                    className="block truncate text-sm font-medium text-foreground hover:text-brand-blue hover:underline transition-colors"
                  >
                    {emp.phone}
                  </a>
                  <span className="text-xs text-muted-foreground">Mobile Phone</span>
                </div>
              </div>
            )}

            {/* Department */}
            <div className="flex items-center gap-3.5 px-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                <Building2 className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {emp.department?.name || 'General'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {emp.manager
                    ? `Reports to ${emp.manager.firstName} ${emp.manager.lastName}`
                    : 'Department'}
                </span>
              </div>
            </div>

            {/* Location & Joining */}
            <div className="flex items-center gap-3.5 px-3 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                <MapPin className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {emp.workLocation || 'Dhaka, Bangladesh'}
                </span>
                <span className="text-xs text-muted-foreground">
                  Joined {emp.joiningDate}
                </span>
              </div>
            </div>
          </div>

          {/* Social Links */}
          {links.length > 0 && (
            <div className="mt-6 w-full text-center">
              <p className="text-xs font-medium text-muted-foreground mb-2.5">
                Profiles & Portfolio
              </p>
              <ProfileLinks links={links} />
            </div>
          )}

          {/* Card Actions (Save Contact, Show QR, Share) */}
          <div className="mt-6 w-full">
            <CardActions card={cardData} employeeId={emp.id} className="w-full" />
          </div>
        </div>
      </article>
    </div>
  );
}
