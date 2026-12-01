'use client';
import { useEffect, useState } from 'react';
import { useLocale } from './providers';

export function CookieBar() {
  const { t } = useLocale();
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem('mag-consent'));
    } catch {
      /* storage unavailable */
    }
  }, []);
  if (!show) return null;
  const choose = (v: 'all' | 'essential') => {
    try {
      localStorage.setItem('mag-consent', v);
    } catch {}
    window.dispatchEvent(new Event('mag:consent'));
    setShow(false);
  };
  return (
    <div className="cookie" role="region" aria-label="Cookies">
      <span>{t.cookie.text}</span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => choose('all')}>{t.cookie.accept}</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => choose('essential')}>{t.cookie.decline}</button>
      </div>
    </div>
  );
}
