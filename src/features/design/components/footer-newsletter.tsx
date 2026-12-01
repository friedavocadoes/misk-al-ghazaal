"use client";
import { useState } from "react";
import { useLocale } from "./providers";
export function FooterNewsletter() {
  const { locale, t } = useLocale();
  const [step, setStep] = useState(0),
    [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ar = locale === "ar";
  return (
    <>
      {step === 2 ? (
        <p role="status">{t.footer.subscribed}</p>
      ) : (
        <form
          className="footer-news"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (step === 0) {
              setStep(1);
              return;
            }
            setBusy(true);
            try {
              const r = await fetch("/api/newsletter", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, name }),
              });
              const d = await r.json();
              if (!r.ok) throw Error(d.error);
              setStep(2);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Please try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label htmlFor="footer-news-field" className="sr-only">
            {step === 0 ? t.footer.email : ar ? "الاسم" : "Your name"}
          </label>
          <input
            key={step}
            id="footer-news-field"
            type={step === 0 ? "email" : "text"}
            autoComplete={step === 0 ? "email" : "given-name"}
            required
            maxLength={step === 0 ? 254 : 150}
            value={step === 0 ? email : name}
            onChange={(e) =>
              step === 0 ? setEmail(e.target.value) : setName(e.target.value)
            }
            placeholder={
              step === 0 ? t.footer.email : ar ? "الاسم" : "Your name"
            }
          />
          <button className="btn btn-primary" disabled={busy}>
            {busy
              ? t.common.loading
              : step === 0
                ? ar
                  ? "متابعة"
                  : "Continue"
                : t.footer.subscribe}
          </button>
          {step === 1 && (
            <button type="button" className="link" onClick={() => setStep(0)}>
              {ar ? "تعديل البريد" : "Edit email"}
            </button>
          )}
          <p className="small footer-news-consent">
            {ar
              ? "إصدارات جديدة وعروض مختارة عبر البريد. يمكنك إلغاء الاشتراك في أي وقت."
              : "New arrivals and selected offers by email. Unsubscribe at any time."}
          </p>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
