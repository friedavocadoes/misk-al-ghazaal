"use client";
import { useMemo, useRef, useState } from "react";
import { getDict } from "@/features/design/lib/i18n";
function entries(value: unknown, prefix = ""): Array<[string, string]> {
  if (typeof value === "string") return [[prefix, value]];
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([k, v]) =>
    entries(v, prefix ? `${prefix}.${k}` : k),
  );
}
export function DesignCopyEditor({
  initial,
}: {
  initial: Record<string, string>;
}) {
  const [values, setValues] = useState(initial),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const all = useMemo(() => {
    const en = new Map(entries(getDict("en"))),
      ar = new Map(entries(getDict("ar")));
    return [...en].map(([key, text]) => ({
      key,
      en: text,
      ar: ar.get(key) ?? "",
    }));
  }, []);
  const results = all.filter((row) =>
    [row.key, row.en, row.ar]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const change = (key: string, text: string) => {
    setValues((old) => ({ ...old, [key]: text }));
    requestAnimationFrame(() =>
      field.current?.dispatchEvent(new Event("input", { bubbles: true })),
    );
  };
  return (
    <>
      <input
        ref={field}
        type="hidden"
        name="content"
        value={JSON.stringify(values)}
      />
      <label className="mt-5 block text-sm">
        Find text to edit
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder="Search headings, page copy, buttons…"
          className="mt-2 w-full rounded border border-ink/20 p-3"
        />
      </label>
      <div className="mt-5 space-y-5">
        {results.slice(page * 20, page * 20 + 20).map((row) => (
          <fieldset key={row.key} className="rounded border border-ink/10 p-4">
            <legend className="px-2 text-xs text-ink/60">
              {row.key.replace(/\./g, " › ")}
            </legend>
            <div className="grid gap-4 md:grid-cols-2">
              {(["en", "ar"] as const).map((locale) => (
                <label key={locale} className="text-xs">
                  {locale === "en" ? "English" : "Arabic"}
                  <textarea
                    dir={locale === "ar" ? "rtl" : undefined}
                    className="mt-2 w-full rounded border border-ink/20 p-3 text-sm"
                    value={values[`${row.key}.${locale}`] ?? row[locale]}
                    onChange={(e) =>
                      change(`${row.key}.${locale}`, e.target.value)
                    }
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-5 text-sm">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>
        <span>
          {results.length ? Math.min(page * 20 + 1, results.length) : 0}–
          {Math.min(page * 20 + 20, results.length)} of {results.length}
        </span>
        <button
          type="button"
          disabled={(page + 1) * 20 >= results.length}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}
