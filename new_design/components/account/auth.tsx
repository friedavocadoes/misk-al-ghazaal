'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useLocale, fmt } from '../providers';
import { Logo } from '../ui/logo';
import { useAccount, signIn, register, sendCode, verifyCode, requestReset, resetPassword } from '@/lib/account';
import { config } from '@/lib/config';
import { DialCode } from '@/components/ui/dial-code';
import { DEFAULT_DIAL, isValidPhone, localDigits, toE164 } from '@/lib/phone';

const EMAIL = /^\S+@\S+\.\S+$/;

/** Labelled field with hint and inline error (errors are announced and linked to the input). */
export function Field({ id, label, error, hint, ...input }: { id: string; label: string; error?: string | null; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = [error ? `${id}-err` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field${error ? ' is-invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" aria-invalid={!!error} aria-describedby={describedBy} {...input} />
      {hint && !error && <span id={`${id}-hint`} className="small muted">{hint}</span>}
      {error && <span id={`${id}-err`} className="field-error" role="alert">{error}</span>}
    </div>
  );
}

function PasswordField({ id, label, value, onChange, error, hint, autoComplete }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string; autoComplete: string }) {
  const { t } = useLocale();
  const [show, setShow] = useState(false);
  return (
    <div className={`field${error ? ' is-invalid' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="password-wrap">
        <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} />
        <button type="button" className="password-toggle link small" aria-pressed={show} onClick={() => setShow(!show)}>
          {show ? t.more.acct.hidePassword : t.more.acct.showPassword}
        </button>
      </div>
      {hint && !error && <span id={`${id}-hint`} className="small muted">{hint}</span>}
      {error && <span id={`${id}-err`} className="field-error" role="alert">{error}</span>}
    </div>
  );
}

/** The quiet, centred card every auth page sits in. */
export function AuthCard({ title, line, children, foot }: { title: string; line?: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-card">
        <Logo variant="mark" alt="" className="auth-mark" />
        <h1 className="h2 auth-title">{title}</h1>
        {line && <p className="muted auth-line">{line}</p>}
        {children}
        {config.showDrafts && <DemoNote />}
      </div>
      {foot && <div className="auth-foot">{foot}</div>}
    </div>
  );
}
function DemoNote() {
  const { t } = useLocale();
  return <p className="small muted demo-note"><span className="draft-flag">DEMO</span> {t.more.acct.demoNote}</p>;
}

function FormError({ msg }: { msg: string | null }) {
  return msg ? <p className="form-error" role="alert">{msg}</p> : null;
}

export function SignIn() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const router = useRouter();
  const setUser = useAccount((s) => s.setUser);
  const [mode, setMode] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [dial, setDial] = useState(DEFAULT_DIAL);
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [formErr, setFormErr] = useState<string | null>(null);

  const done = (u: Parameters<typeof setUser>[0]) => {
    setUser(u);
    router.push(href('/account'));
  };

  return (
    <AuthCard
      title={a.welcome}
      line={a.welcomeLine}
      foot={<>{a.newHere} <Link href={href('/account/register')} className="link">{a.register}</Link></>}
    >
      <div className="segmented" role="tablist" aria-label={a.signIn}>
        {(['email', 'phone'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'is-on' : ''} onClick={() => { setMode(m); setFormErr(null); }}>
            {m === 'email' ? a.withEmail : a.withPhone}
          </button>
        ))}
      </div>

      {mode === 'email' ? (
        <form
          className="auth-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const next = { email: !email ? a.errors.required : !EMAIL.test(email) ? a.errors.email : null, password: !password ? a.errors.required : null };
            setErr(next);
            setFormErr(null);
            if (next.email || next.password) return;
            setBusy(true);
            const r = await signIn(email, password);
            setBusy(false);
            if (r.ok && r.data) done(r.data);
            else setFormErr(!r.ok && r.error === 'unavailable' ? a.errors.unavailable : a.errors.wrong);
          }}
        >
          <FormError msg={formErr} />
          <Field id="si-email" label={a.email} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={err.email} />
          <PasswordField id="si-pass" label={a.password} value={password} onChange={setPassword} autoComplete="current-password" error={err.password} />
          <Link href={href('/account/forgot')} className="link small auth-forgot">{a.forgot}</Link>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : a.signIn}</button>
        </form>
      ) : (
        <form
          className="auth-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            setFormErr(null);
            if (!codeSent) {
              if (!isValidPhone(phone)) return setErr({ phone: t.checkout.errors.phone });
              setErr({});
              setBusy(true);
              const r = await sendCode(toE164(dial, phone));
              setBusy(false);
              if (r.ok) setCodeSent(true);
              else setFormErr(a.errors.unavailable);
              return;
            }
            setBusy(true);
            const r = await verifyCode(toE164(dial, phone), code);
            setBusy(false);
            if (r.ok && r.data) done(r.data);
            else setErr({ code: !r.ok && r.error === 'unavailable' ? a.errors.unavailable : a.errors.code });
          }}
        >
          <FormError msg={formErr} />
          <div className="field">
            <label htmlFor="si-phone">{a.phone}</label>
            <div className="phone-wrap" dir="ltr">
              <DialCode value={dial} onChange={setDial} label={t.common.countryCode} disabled={codeSent} />
              <input id="si-phone" className="input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err.phone} disabled={codeSent} />
            </div>
            {err.phone && <span className="field-error" role="alert">{err.phone}</span>}
          </div>
          {codeSent && (
            <>
              <p className="small muted" role="status" style={{ margin: 0 }}>{fmt(a.codeSent, { phone: `${dial} ${phone}` })}</p>
              <Field id="si-code" label={a.code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} error={err.code} />
              <button type="button" className="link small auth-forgot" onClick={() => { setCode(''); sendCode(toE164(dial, phone)); }}>{a.resend}</button>
            </>
          )}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : codeSent ? a.verify : a.sendCode}</button>
        </form>
      )}
      <Link href={href('/checkout')} className="link small auth-guest">{a.guest}</Link>
    </AuthCard>
  );
}

export function Register() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const router = useRouter();
  const setUser = useAccount((s) => s.setUser);
  const [v, setV] = useState({ name: '', email: '', phone: '', password: '', marketing: true });
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <AuthCard title={a.registerTitle} line={a.registerLine} foot={<>{a.haveAccount} <Link href={href('/account/sign-in')} className="link">{a.signIn}</Link></>}>
      <form
        className="auth-form"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const digits = v.phone.trim().startsWith('+') ? v.phone.replace(/[^\d+]/g, '') : toE164(DEFAULT_DIAL, v.phone);
          const next = {
            name: v.name.trim() ? null : a.errors.required,
            email: !v.email ? a.errors.required : !EMAIL.test(v.email) ? a.errors.email : null,
            phone: v.phone && !/^\+?\d{7,15}$/.test(digits) ? t.checkout.errors.phone : null,
            password: v.password.length < 8 ? a.errors.password : null,
          };
          setErr(next);
          setFormErr(null);
          if (Object.values(next).some(Boolean)) return;
          setBusy(true);
          const r = await register({ ...v, phone: digits });
          setBusy(false);
          if (r.ok && r.data) {
            setUser(r.data);
            router.push(href('/account'));
          } else if (!r.ok && r.error === 'exists') setErr({ ...next, email: a.errors.exists });
          else setFormErr(a.errors.unavailable);
        }}
      >
        <FormError msg={formErr} />
        <Field id="rg-name" label={a.name} autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} error={err.name} />
        <Field id="rg-email" label={a.email} type="email" inputMode="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} error={err.email} />
        <Field id="rg-phone" label={a.phone} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} error={err.phone} />
        <PasswordField id="rg-pass" label={a.password} value={v.password} onChange={(p) => setV({ ...v, password: p })} autoComplete="new-password" hint={a.passwordHint} error={err.password} />
        <label className="check-row">
          <input type="checkbox" className="check" checked={v.marketing} onChange={(e) => setV({ ...v, marketing: e.target.checked })} />
          <span>{a.marketing}</span>
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : a.register}</button>
        <p className="small muted" style={{ margin: 0 }}>{a.terms}</p>
      </form>
    </AuthCard>
  );
}

export function Forgot() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <AuthCard title={a.forgotTitle} line={sent ? undefined : a.forgotLine} foot={<Link href={href('/account/sign-in')} className="link">{a.backToSignIn}</Link>}>
      {sent ? (
        <p className="auth-success" role="status">{fmt(a.linkSent, { email })}</p>
      ) : (
        <form
          className="auth-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const e1 = !email ? a.errors.required : !EMAIL.test(email) ? a.errors.email : null;
            setErr(e1);
            if (e1) return;
            setBusy(true);
            await requestReset(email);
            setBusy(false);
            setSent(true);
          }}
        >
          <Field id="fg-email" label={a.email} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={err} />
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : a.sendLink}</button>
        </form>
      )}
    </AuthCard>
  );
}

export function Reset() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <AuthCard title={a.resetTitle} foot={<Link href={href('/account/sign-in')} className="link">{a.backToSignIn}</Link>}>
      {done ? (
        <div className="auth-form">
          <p className="auth-success" role="status">{a.passwordSaved}</p>
          <Link href={href('/account/sign-in')} className="btn btn-primary btn-block">{a.signIn}</Link>
        </div>
      ) : (
        <form
          className="auth-form"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const next = { p1: p1.length < 8 ? a.errors.password : null, p2: p1 !== p2 ? a.errors.match : null };
            setErr(next);
            if (next.p1 || next.p2) return;
            setBusy(true);
            const r = await resetPassword(p1);
            setBusy(false);
            if (r.ok) setDone(true);
            else setFormErr(a.errors.unavailable);
          }}
        >
          <FormError msg={formErr} />
          <PasswordField id="rs-1" label={a.newPassword} value={p1} onChange={setP1} autoComplete="new-password" hint={a.passwordHint} error={err.p1} />
          <PasswordField id="rs-2" label={a.confirmPassword} value={p2} onChange={setP2} autoComplete="new-password" error={err.p2} />
          <button className="btn btn-primary btn-block" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : a.savePassword}</button>
        </form>
      )}
    </AuthCard>
  );
}
