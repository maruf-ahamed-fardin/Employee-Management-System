'use client';

import React, { useState } from 'react';
import { QrCode as QrIcon, Share2, Download, Copy, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { QrCode, downloadQrPng } from './QRCode';
import { SaveContactButton } from './SaveContactButton';
import { VCardSource } from '@/lib/vcard';
import { toast } from 'sonner';

export function CardActions({
  card,
  employeeId,
  className = '',
  layout = 'stack',
}: {
  card: VCardSource;
  employeeId: string;
  className?: string;
  layout?: 'stack' | 'grid';
}) {
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const getCardUrl = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/team-profile/${employeeId}`;
    }
    return `/team-profile/${employeeId}`;
  };

  const handleShare = async () => {
    const url = getCardUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${card.fullName} - SeloraX Team Profile`,
          text: `Digital business card of ${card.fullName} (${card.position}) at SeloraX`,
          url,
        });
      } catch {
        // User cancelled or share failed, fallback to copy
        copyUrl(url);
      }
    } else {
      copyUrl(url);
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success('Card link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <>
      {layout === 'grid' ? (
        <div className={`grid grid-cols-3 gap-2 ${className}`}>
          <SaveContactButton card={card} size="sm" className="w-full px-2 truncate" />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setQrOpen(true)}
            className="gap-1.5 px-2"
          >
            <QrIcon className="size-4 shrink-0" />
            <span className="truncate">Show QR</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="gap-1.5 px-2"
          >
            {copiedLink ? (
              <Check className="size-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            ) : (
              <Share2 className="size-4 shrink-0" />
            )}
            <span className="truncate">{copiedLink ? 'Copied' : 'Share'}</span>
          </Button>
        </div>
      ) : (
        <div className={`space-y-2 ${className}`}>
          <SaveContactButton
            card={card}
            size="sm"
            className="w-full h-9 justify-center"
          />

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQrOpen(true)}
              className="h-9 gap-1.5 justify-center"
            >
              <QrIcon className="size-4 shrink-0" />
              <span>Show QR</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="h-9 gap-1.5 justify-center"
            >
              {copiedLink ? (
                <Check className="size-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              ) : (
                <Share2 className="size-4 shrink-0" />
              )}
              <span>{copiedLink ? 'Copied' : 'Share'}</span>
            </Button>
          </div>
        </div>
      )}

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-[380px] sm:max-w-md text-center p-6">
          <DialogHeader className="space-y-1.5 sm:text-center">
            <p className="text-xs font-medium text-muted-foreground">
              Digital Business Card
            </p>
            <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
              {card.fullName}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Scan with a smartphone camera to view this SeloraX Digital Profile
            </DialogDescription>
          </DialogHeader>

          {/* QR Code on a white tile so it scans reliably in both themes */}
          <div className="relative my-5 flex flex-col items-center justify-center">
            <div className="rounded-md border bg-white p-3">
              <QrCode
                value={getCardUrl()}
                label={`QR Code for ${card.fullName}`}
                className="w-48 h-48 sm:w-56 sm:h-56 max-w-full"
                showLogo={true}
              />
            </div>

            {/* Employee ID & Department Badge */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs">
              <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-muted text-foreground font-mono font-medium border">
                {card.employeeCode}
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="font-medium text-foreground">
                {card.department}
              </span>
            </div>
          </div>

          <div className="flex flex-col-reverse items-stretch justify-center gap-2 sm:flex-row sm:items-center sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyUrl(getCardUrl())}
              className="gap-2 h-10 px-4"
            >
              {copiedLink ? <Check className="size-4 text-emerald-700 dark:text-emerald-400" /> : <Copy className="size-4" />}
              Copy Link
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => downloadQrPng(getCardUrl(), `${card.employeeCode}-qr.png`)}
              className="gap-2 h-10 px-4 cursor-pointer"
            >
              <Download className="size-4" />
              Download PNG
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

