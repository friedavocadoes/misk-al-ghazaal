'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useLocale } from '@/components/providers';
import { EmptyState } from '@/components/ui/empty-state';
import { waLink } from '@/components/whatsapp';

/** Designed error state for any page that fails to render. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t, href } = useLocale();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="container section">
      <EmptyState heading="h1" title={t.ux.errorTitle} line={t.ux.errorLine}>
        <button type="button" className="btn btn-primary" onClick={reset}>{t.ux.retry}</button>
        <Link href={href('/')} className="btn btn-secondary">{t.ux.backHome}</Link>
        <a href={waLink()} className="link" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </EmptyState>
    </div>
  );
}
