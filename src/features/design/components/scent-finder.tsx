"use client";
import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "./runtime";
import type { Product } from "@/features/design/lib/commerce/types";
import { useLocale, fmt } from "./providers";
import { ProductCard } from "./product-card";
import { familiesOf } from "@/features/design/lib/scent";
import { FINDER_ICONS, INTRO_ICONS } from "./finder-icons";

type Use = "skin" | "home" | "both";
type Who = "women" | "men" | "unisex";
type Mood = "warm" | "floral" | "fresh" | "any";
type Kind = "bakhoor" | "dukhoon" | "any";
type Budget = "under-100" | "100-150" | "over-150" | "any";
type Answers = {
  use?: Use;
  who?: Who;
  mood?: Mood;
  kind?: Kind;
  budget?: Budget;
};
type Key = keyof Answers;

/** Questions depend on the first answer: home scenting skips "who" and "mood" and asks bakhoor or dukhoon instead. */
const flow = (a: Answers): Key[] =>
  a.use === "home"
    ? ["use", "kind", "budget"]
    : ["use", "who", "mood", "budget"];

const isDukhoon = (p: Product) => /dukhoon|دخون/i.test(`${p.slug} ${p.name}`);
const isHome = (p: Product) => p.category === "bakhoor";
const inBudget = (p: Product, b?: Budget) =>
  !b || b === "any"
    ? true
    : b === "under-100"
      ? p.price < 100
      : b === "100-150"
        ? p.price >= 100 && p.price <= 150
        : p.price > 150;
const moodHit = (p: Product, m?: Mood) => {
  if (!m || m === "any") return true;
  const f = familiesOf(p);
  return m === "warm"
    ? f.includes("oud") || f.includes("amber")
    : f.includes(m);
};

function score(p: Product, a: Answers): number {
  let s = 0;
  const home = isHome(p);
  if (a.use === "skin") s += home ? -50 : 10;
  if (a.use === "home") s += home ? 10 : -50;
  if (a.kind === "dukhoon") s += isDukhoon(p) ? 8 : -4;
  if (a.kind === "bakhoor") s += isDukhoon(p) ? -4 : 8;
  if (!home && a.who) {
    if (a.who === "unisex") s += p.gender === "unisex" ? 8 : 0;
    else s += p.gender === a.who ? 10 : p.gender === "unisex" ? 3 : -30; // never her perfume for him
  }
  if (!home && a.mood && a.mood !== "any") s += moodHit(p, a.mood) ? 8 : -4;
  s += p.bestSellerRank ? Math.max(0, 2 - p.bestSellerRank / 6) : 0;
  return s;
}

/** Top 3 within budget. If the budget leaves fewer than 3, fill with the closest-priced matches and say so. */
function match(
  a: Answers,
  products: Product[],
): { items: Product[]; stretched: boolean } {
  const ranked = products
    .filter((p) => p.inStock)
    .map((p) => ({ p, s: score(p, a) }))
    .filter((x) => x.s > -20)
    .sort((x, y) => y.s - x.s);
  const inB = ranked.filter((x) => inBudget(x.p, a.budget));
  let items = inB.slice(0, 3).map((x) => x.p);
  if (a.use === "both" && items.length === 3 && !items.some(isHome)) {
    const h = inB.find((x) => isHome(x.p));
    if (h) items[2] = h.p;
  }
  let stretched = false;
  if (items.length < 3) {
    stretched = true;
    const rest = ranked.filter((x) => !items.includes(x.p)).map((x) => x.p);
    const mid =
      a.budget === "under-100" ? 100 : a.budget === "100-150" ? 125 : 150;
    rest.sort((x, y) => Math.abs(x.price - mid) - Math.abs(y.price - mid));
    items = [...items, ...rest].slice(0, 3);
  }
  return { items, stretched };
}

function push(event: string, data: Record<string, unknown>) {
  try {
    ((window as unknown as { dataLayer?: unknown[] }).dataLayer ??= []).push({
      event,
      ...data,
    });
  } catch {}
}

const VALID: Record<Key, readonly string[]> = {
  use: ["skin", "home", "both"],
  who: ["women", "men", "unisex"],
  mood: ["warm", "floral", "fresh", "any"],
  kind: ["bakhoor", "dukhoon", "any"],
  budget: ["under-100", "100-150", "over-150", "any"],
};

export function ScentFinder({ heading }: { heading?: string }) {
  const { products } = useCatalog();
  const { t, href } = useLocale();
  const f = t.finder;
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Answers>({});
  const legend = useRef<HTMLLegendElement>(null);
  const resultsHead = useRef<HTMLHeadingElement>(null);
  const order = flow(answers);
  const done = step >= order.length;
  const result = useMemo(
    () => (done ? match(answers, products) : { items: [], stretched: false }),
    [done, answers, products],
  );

  // Restore answers from the address bar, so a refresh or a shared link shows the same results.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const a: Answers = {};
    (Object.keys(VALID) as Key[]).forEach((k) => {
      const v = sp.get(k);
      if (v && VALID[k].includes(v)) (a as Record<string, string>)[k] = v;
    });
    if (a.use && flow(a).every((k) => a[k])) {
      setAnswers(a);
      setStep(flow(a).length);
    }
  }, []);
  // Keep the address bar in step with the answers once finished; clear it while answering.
  useEffect(() => {
    const url = new URL(window.location.href);
    (Object.keys(VALID) as Key[]).forEach((k) => url.searchParams.delete(k));
    if (done)
      order.forEach(
        (k) => answers[k] && url.searchParams.set(k, answers[k] as string),
      );
    window.history.replaceState(null, "", url);
    if (done)
      push("finder_complete", {
        ...answers,
        results: result.items.map((p) => p.slug),
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  // Move focus to each new question (and to the results) so keyboard and screen-reader users keep their place.
  useEffect(() => {
    if (step < 0) return;
    (done ? resultsHead.current : legend.current)?.focus({
      preventScroll: true,
    });
    const l = (
      window as unknown as {
        __lenis?: { scrollTo: (n: number, o?: object) => void };
      }
    ).__lenis;
    if (l) l.scrollTo(0, { duration: 0.5 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step, done]);

  const reason = () => {
    const parts: string[] = [];
    if (answers.use === "home")
      parts.push(
        answers.kind && answers.kind !== "any"
          ? f.why.kind[answers.kind]
          : f.why.home,
      );
    else {
      if (answers.mood && answers.mood !== "any")
        parts.push(f.why.mood[answers.mood]);
      if (answers.who) parts.push(f.why.who[answers.who]);
      if (answers.use === "both") parts.push(f.why.both);
    }
    if (answers.budget && answers.budget !== "any")
      parts.push(f.questions.budget.a[answers.budget]);
    return parts.join(" · ");
  };

  const shopLink = () => {
    const q = new URLSearchParams();
    if (answers.budget && answers.budget !== "any")
      q.set("price", answers.budget);
    if (answers.use === "home") {
      if (answers.kind === "dukhoon") q.set("q", "dukhoon");
      return href(`/shop/bakhoor${q.size ? `?${q}` : ""}`);
    }
    if (answers.who) q.set("gender", answers.who);
    if (answers.mood === "warm") q.set("family", "oud,amber");
    else if (answers.mood && answers.mood !== "any")
      q.set("family", answers.mood);
    return href(`/shop${q.size ? `?${q}` : ""}`);
  };

  const restart = () => {
    setAnswers({});
    setStep(0);
    push("finder_restart", {});
  };

  if (step < 0) {
    return (
      <div className="finder finder-intro">
        <div className="finder-intro-art" aria-hidden="true">
          {INTRO_ICONS.map((ic, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties}>
              {ic}
            </span>
          ))}
        </div>
        <h1 className="h1">{heading || f.title}</h1>
        <p className="lead muted">{f.lead}</p>
        <ul className="finder-promise">
          {f.promise.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setStep(0);
            push("finder_start", {});
          }}
        >
          {f.start}
        </button>
      </div>
    );
  }

  if (done) {
    const [best, ...others] = result.items;
    return (
      <div className="finder finder-done">
        <div className="finder-head">
          <h1 className="h2" ref={resultsHead} tabIndex={-1}>
            {f.resultTitle}
          </h1>
          <p className="finder-why">{fmt(f.because, { list: reason() })}</p>
          {result.stretched && (
            <p className="small muted" role="status">
              {f.stretched}
            </p>
          )}
        </div>
        <div className="grid-products finder-results">
          {best && (
            <div className="finder-best">
              <span className="finder-badge">{f.best}</span>
              <ProductCard product={best} priority />
            </div>
          )}
          {others.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
        <div className="finder-actions">
          <Link href={shopLink()} className="btn btn-primary">
            {f.seeAll}
          </Link>
          <button type="button" className="btn btn-secondary" onClick={restart}>
            {f.restart}
          </button>
        </div>
      </div>
    );
  }

  const key = order[step];
  const q = f.questions[key];
  const options = Object.entries(q.a) as [string, string][];
  const answered = order.slice(0, step).filter((k) => answers[k]);
  return (
    <div className="finder" key={key}>
      <div className="finder-progress" aria-hidden="true">
        {order.map((k, i) => (
          <span key={k} className={i <= step ? "on" : ""} />
        ))}
      </div>
      <p className="eyebrow">{fmt(f.step, { a: step + 1, b: order.length })}</p>
      {answered.length > 0 && (
        <ol className="finder-trail" aria-label={f.yourAnswers}>
          {answered.map((k) => (
            <li key={k}>
              <button
                type="button"
                className="finder-chip"
                onClick={() => setStep(order.indexOf(k))}
              >
                {
                  (f.questions[k].a as Record<string, string>)[
                    answers[k] as string
                  ]
                }
              </button>
            </li>
          ))}
        </ol>
      )}
      <fieldset className="finder-q">
        <legend className="h2" ref={legend} tabIndex={-1}>
          {q.q}
        </legend>
        <div className={`finder-options n${options.length}`}>
          {options.map(([value, label]) => {
            const icon = FINDER_ICONS[key]?.[value];
            return (
              <button
                key={value}
                type="button"
                className={`finder-option${answers[key] === value ? " is-on" : ""}${icon ? " has-img" : ""}`}
                aria-pressed={answers[key] === value}
                onClick={() => {
                  // Changing the first answer can change which questions follow, so drop answers that no longer apply.
                  const next: Answers = { ...answers, [key]: value };
                  const keep = flow(next);
                  (Object.keys(next) as Key[]).forEach((k) => {
                    if (!keep.includes(k)) delete next[k];
                  });
                  setAnswers(next);
                  push("finder_answer", {
                    question: key,
                    answer: value,
                    step: step + 1,
                  });
                  setStep(step + 1);
                }}
              >
                {icon && <span className="finder-option-img">{icon}</span>}
                <span className="finder-option-label">{label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <button
        type="button"
        className="link finder-back"
        onClick={() => setStep(step - 1)}
      >
        {f.back}
      </button>
    </div>
  );
}
