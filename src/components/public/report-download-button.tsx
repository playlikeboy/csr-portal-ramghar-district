'use client';

import {useState} from 'react';
import {RiDownload2Line} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Spinner} from '@/components/base/spinner/spinner';
import {toast} from '@/components/base/toast/toast';

export function ReportDownloadButton({
  href,
  label,
  variant = 'secondary',
}: {
  href: string;
  label: string;
  variant?: 'primary' | 'secondary';
}) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const cd = res.headers.get('content-disposition') ?? '';
      const match = cd.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] ?? 'ramgarh-csr-report';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Could not download report', {
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size="small"
      disabled={downloading}
      onClick={() => void handleDownload()}
      className="gap-1.5"
    >
      {downloading ? (
        <>
          <Spinner size="xs" aria-hidden className={variant === 'primary' ? 'text-white' : undefined} />
          <span>Preparing {label}…</span>
        </>
      ) : (
        <>
          <RiDownload2Line className="size-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </Button>
  );
}
