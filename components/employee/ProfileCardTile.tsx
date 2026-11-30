'use client';

import React, { useState } from 'react';
import { Mail, MapPin, Phone, UserRound, ArrowRight, QrCode as QrIcon, RotateCw, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { CardActions } from './CardActions';
import { ProfileLinks } from './ProfileLinks';
import { QrCode } from './QRCode';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

export interface TeamProfilePerson {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  businessPhone?: string | null;
  position: string;
  department: string;
  workLocation: string;
  photoUrl?: string | null;
  headline?: string | null;
  managerName?: string | null;
  bloodGroup?: string | null;
  joiningDate?: string | null;
  links: { kind: string; url: string }[];
}

// Department is a label, not a status: one neutral tag style for every department.
function getDepartmentClass(_dept: string): string {
  return 'bg-accent text-accent-foreground border-indigo-200 dark:border-indigo-400/25';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.charAt(0) ?? ''}${parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : ''}`.toUpperCase();
}

export function ProfileCardTile({
  person,
  className = '',
}: {
  person: TeamProfilePerson;
  className?: string;
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const cardUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/team-profile/${person.employeeId}`
      : `/team-profile/${person.employeeId}`;

  return (
    <div className={`relative [perspective:1000px] h-full ${className}`}>
      <div
        className={`relative w-full h-full transition-transform duration-500 [transform-style:preserve-3d] ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        {/* ─── FRONT SIDE OF DIGITAL CARD ─────────────────────────────────────── */}
        <article className="relative flex h-full flex-col overflow-hidden rounded-md border bg-card shadow-xs transition-colors hover:border-input [backface-visibility:hidden]">
          {/* Brand header strip — solid SeloraX navy (ID card object, same in both themes) */}
          <div className="relative h-24 overflow-hidden bg-indigo-800 dark:bg-indigo-900">
            <div className="relative flex items-start justify-between px-4 pt-3 text-white">
              <span className="text-xs font-semibold tracking-wide text-white">
                SeloraX · Team
              </span>

              {/* 3D Flip Badge */}
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                title="Flip to view QR code"
                aria-label={`Show QR code for ${person.employeeCode}`}
                className="flex items-center gap-1 rounded-sm bg-white/15 px-2 py-0.5 font-mono text-xs font-medium text-white ring-1 ring-white/25 hover:bg-white/25 transition-colors cursor-pointer"
              >
                <QrIcon className="size-3.5 text-orange-300" />
                <span>{person.employeeCode}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col px-5 pb-5">
            {/* Avatar overlapping the brand strip */}
            <div className="relative z-10 -mt-10 flex justify-center">
              <div className="relative">
                <Avatar className="size-20 rounded-full ring-4 ring-card bg-card">
                  {person.photoUrl && <AvatarImage src={person.photoUrl} alt={person.fullName} />}
                  <AvatarFallback className="rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-100 font-semibold text-lg">
                    {getInitials(person.fullName)}
                  </AvatarFallback>
                </Avatar>
                <span className="absolute bottom-1 right-1 size-3.5 rounded-full bg-emerald-500 ring-2 ring-card" title="Verified Member" />
              </div>
            </div>

            {/* Name & Title */}
            <h2 className="mt-3 text-center text-base font-semibold tracking-tight text-foreground">
              <Link href={`/team-profile/${person.employeeId}`} className="hover:underline">
                {person.fullName}
              </Link>
            </h2>
            <p className="mt-0.5 truncate text-center text-sm text-muted-foreground">
              {person.position}
            </p>

            {/* Badges */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`rounded-sm border px-2 py-0.5 text-xs font-medium ${getDepartmentClass(
                  person.department
                )}`}
              >
                {person.department}
              </span>
              <span className="flex items-center gap-1 rounded-sm border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                <MapPin className="size-3.5 text-muted-foreground" />
                <span className="truncate max-w-[120px]">{person.workLocation}</span>
              </span>
            </div>

            {/* Headline */}
            {person.headline && (
              <p className="mt-3 line-clamp-2 text-center text-sm text-muted-foreground">
                {person.headline}
              </p>
            )}

            {/* Contact details */}
            <div className="mt-4 space-y-2 border-t pt-3 text-sm">
              <div className="flex items-center gap-2 text-foreground">
                <Mail className="size-4 text-muted-foreground shrink-0" />
                <a href={`mailto:${person.email}`} className="truncate hover:text-brand-blue hover:underline">
                  {person.email}
                </a>
              </div>

              {(person.businessPhone || person.phone) && (
                <div className="flex items-center gap-2 text-foreground">
                  <Phone className="size-4 text-muted-foreground shrink-0" />
                  <a
                    href={`tel:${person.businessPhone || person.phone}`}
                    className="truncate hover:text-brand-blue hover:underline"
                  >
                    {person.businessPhone || person.phone}
                  </a>
                </div>
              )}

              {person.managerName && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <UserRound className="size-4 text-muted-foreground shrink-0" />
                  <span className="truncate">Reports to {person.managerName}</span>
                </div>
              )}
            </div>

            {/* Social Links */}
            {person.links && person.links.length > 0 && (
              <div className="mt-3 pt-2">
                <ProfileLinks links={person.links} />
              </div>
            )}

            {/* Card Actions Bottom Bar */}
            <div className="mt-auto pt-4">
              <CardActions
                card={{
                  employeeCode: person.employeeCode,
                  fullName: person.fullName,
                  department: person.department,
                  position: person.position,
                  email: person.email,
                  businessPhone: person.businessPhone,
                  personalPhone: person.phone,
                  workLocation: person.workLocation,
                  links: person.links,
                }}
                employeeId={person.employeeId}
                className="border-t pt-3"
              />

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <RotateCw className="size-4" />
                  <span>Flip for QR</span>
                </button>

                <Link
                  href={`/team-profile/${person.employeeId}`}
                  className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-brand-blue hover:underline transition-colors"
                >
                  <span>View Card</span>
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* ─── BACK SIDE OF DIGITAL CARD (QR CODE & VERIFICATION) ─────────────── */}
        <article className="absolute inset-0 flex h-full flex-col overflow-hidden rounded-md border border-indigo-950 bg-indigo-900 text-white p-5 shadow-xs [transform:rotateY(180deg)] [backface-visibility:hidden]">
          {/* Card Top */}
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-300" />
              <span className="text-xs font-semibold text-white">Verified Corporate vCard</span>
            </div>
            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              className="rounded-md p-1.5 text-indigo-100 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title="Flip back to front"
              aria-label="Flip back to front"
            >
              <RotateCw className="size-4" />
            </button>
          </div>

          {/* QR Code on a white tile so it scans reliably */}
          <div className="flex-1 flex flex-col items-center justify-center py-4 text-center">
            <div className="rounded-sm bg-white p-2">
              <QrCode
                value={cardUrl}
                label={`${person.fullName} QR Code`}
                className="size-36"
                showLogo={true}
              />
            </div>

            <p className="mt-3 font-mono font-semibold text-sm text-white">
              {person.employeeCode}
            </p>
            <p className="text-sm font-medium text-white mt-0.5">
              {person.fullName}
            </p>
            <p className="text-xs text-indigo-100">
              {person.position} · {person.department}
            </p>

            <p className="mt-3 text-xs text-indigo-200 max-w-[220px]">
              Scan with phone camera to instantly save contact details into your address book.
            </p>
          </div>

          {/* Flip Back Action */}
          <div className="pt-3 border-t border-white/15">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFlipped(false)}
              className="w-full h-9 gap-1.5 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <RotateCw className="size-4" />
              <span>Flip Back to Front</span>
            </Button>
          </div>
        </article>
      </div>
    </div>
  );
}
