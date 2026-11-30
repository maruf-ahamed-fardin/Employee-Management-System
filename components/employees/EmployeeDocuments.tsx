'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { UploadDocumentModal } from '@/components/documents/UploadDocumentModal';
import { FileText, Trash2, Download, AlertCircle, FileWarning } from 'lucide-react';
import { formatDate } from '@/lib/utils/date';
import { toast } from 'sonner';
import { confirmDialog } from '@/components/ui/confirm';

export function EmployeeDocuments({
  employee,
  initialDocuments = [],
  documentTypes = [],
  canManage = false,
}: {
  employee: { id: string; firstName: string; lastName: string; employeeCode: string };
  initialDocuments: any[];
  documentTypes?: { id: string; name: string; code: string; isSensitive?: boolean }[];
  canManage?: boolean;
}) {
  const [documents, setDocuments] = useState<any[]>(initialDocuments);

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete this document?',
      description: `"${title}" will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete Document',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete document');
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      toast.success('Document deleted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete document');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Employee Documents</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Contracts, IDs, certificates, and confidential compliance records
          </p>
        </div>
        <UploadDocumentModal
          size="sm"
          employees={[employee]}
          currentEmployeeId={employee.id}
          documentTypes={documentTypes}
          onUploaded={(doc) => setDocuments((prev) => [doc, ...prev])}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {documents.length === 0 ? (
          <Card className="col-span-full py-12 text-center">
            <FileText className="size-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No documents uploaded yet</p>
            <p className="text-sm text-muted-foreground mt-1">Upload official agreements, government IDs or passports</p>
          </Card>
        ) : (
          documents.map((doc) => (
            <Card key={doc.id} className="relative transition-colors hover:border-input">
              <CardContent className="p-4 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                      <FileText className="size-4" />
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {doc.isSensitive && (
                        <Badge variant="destructive" className="text-xs">
                          Confidential
                        </Badge>
                      )}
                      <Badge variant="secondary" className="text-xs">
                        {doc.documentTypeRef?.name || doc.documentType}
                      </Badge>
                    </div>
                  </div>

                  <h3 className="font-semibold text-sm text-foreground mt-3 line-clamp-1">
                    {doc.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Uploaded {formatDate(doc.createdAt)}
                  </p>
                  {doc.expiresAt && (
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-1 flex items-center gap-1">
                      <AlertCircle className="size-3.5" />
                      Expires: {formatDate(doc.expiresAt)}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t flex items-center justify-between">
                  {doc.hasFile ? (
                    <a
                      href={`/api/documents/${doc.id}/file?download=1`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-blue hover:underline transition-colors"
                    >
                      <Download className="size-4" />
                      Download
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                      <FileWarning className="size-3.5" />
                      No file stored
                    </span>
                  )}
                  {canManage && (
                    <button
                      onClick={() => handleDelete(doc.id, doc.title)}
                      aria-label={`Delete ${doc.title}`}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
