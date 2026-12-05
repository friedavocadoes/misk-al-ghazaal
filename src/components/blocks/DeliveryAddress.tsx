"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import {CheckoutField} from "./CheckoutField";
import {checkoutFieldMessage} from "@/lib/checkout-validation";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Home, Loader2, LocateFixed, MapPin, Briefcase } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { tx } from "@/lib/i18n";
import type { Locale } from "@/i18n/routing";
import type { DeliveryAnswer, DeliveryCountry } from "@/lib/types";
import type { PinnedPoint } from "./MapPicker";

const MapPicker = dynamic(() => import("./MapPicker").then((m) => m.MapPicker), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse border border-ink/15 bg-sand md:h-72" />,
});

interface NominatimAddress {
  country_code?: string;
  state?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  quarter?: string;
  road?: string;
  house_number?: string;
  postcode?: string;
}

async function reverse(lat: number, lng: number): Promise<NominatimAddress | null> {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2&addressdetails=1`,
      { headers: { Accept: "application/json" } },
    );
    if (!r.ok) return null;
    const j = (await r.json()) as { address?: NominatimAddress };
    return j.address ?? null;
  } catch {
    return null;
  }
}

export interface DeliveryInitial {
  line?: string;
  building?: string;
  flat?: string;
  countryCode?: string;
  state?: string;
  city?: string;
  postcode?: string;
  label?: string;
  lat?: number | null;
  lng?: number | null;
}

export function DeliveryAddress({
  locale,
  countries,
  onChange,
  initial,
  submitted = false,
}: {
  locale: Locale;
  countries: DeliveryCountry[];
  onChange: (answer: DeliveryAnswer, valid: boolean) => void;
  /** Last-used address: pre-fills every field once (still fully editable). */
  initial?: DeliveryInitial | null;
  submitted?: boolean;
}) {
  const t = useTranslations("Checkout");
  const [label, setLabel] = useState<"home" | "work">(
    initial?.label === "Work" || initial?.label === "work" ? "work" : "home",
  );
  const [line, setLine] = useState(initial?.line ?? "");
  const [building, setBuilding] = useState(initial?.building ?? "");
  const [flat,setFlat]=useState(initial?.flat??"");
  const [touched,setTouched]=useState<Record<string,boolean>>({});
  const fieldBase=useId();
  const reduced=useReducedMotion();
  const pinRequest=useRef(0);
  useEffect(()=>()=>{pinRequest.current++;},[]);
  const [countryCode, setCountryCode] = useState(
    initial?.countryCode ??
      countries.find((c) => c.code === "AE")?.code ?? countries[0]?.code ?? "",
  );
  const [state, setState] = useState(initial?.state ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [postcode, setPostcode] = useState(initial?.postcode ?? "");
  const [point, setPoint] = useState<PinnedPoint | null>(
    typeof initial?.lat === "number" && typeof initial?.lng === "number"
      ? { lat: initial.lat, lng: initial.lng }
      : null,
  );
  const [geoBusy, setGeoBusy] = useState(false);
  const [mapError, setMapError] = useState("");

  const country = countries.find((c) => c.code === countryCode);
  const stateWord = countryCode === "AE" ? t("emirate") : t("region");

  const countryOptions = useMemo(
    () =>
      countries.map((c) => ({
        value: c.code,
        label: tx(c.name, c.nameAr, locale),
        keywords: [c.name, c.nameAr ?? "", c.code],
      })),
    [countries, locale],
  );
  const stateOptions = useMemo(
    () =>
      (country?.states ?? []).map((s) => ({
        value: s.en,
        label: tx(s.en, s.ar, locale),
        keywords: [s.en, s.ar ?? ""],
      })),
    [country, locale],
  );

  const applyPin = async (p: PinnedPoint) => {
    const request=++pinRequest.current;
    setPoint(p);
    setMapError("");
    const addr = await reverse(p.lat, p.lng);
    if(request!==pinRequest.current)return;
    if (!addr?.country_code) return;
    const code = addr.country_code.toUpperCase();
    const match = countries.find((c) => c.code === code);
    if (!match) {
      setMapError(t("deliveryNo"));
      return;
    }
    setCountryCode(match.code);
    // Emirate/region: match admin states against every locality grain
    // the geocoder returns (state first, finer areas as fallback).
    const want = [
      addr.state ?? "", addr.city ?? "", addr.town ?? "",
      addr.suburb ?? "", addr.neighbourhood ?? "", addr.city_district ?? "",
    ]
      .join(" ")
      .toLowerCase();
    const hit = match.states.find(
      (s) => want.includes(s.en.toLowerCase()) || (s.ar && want.includes(s.ar)),
    );
    setState(hit?.en??(match.states.length?"":addr.state??""));
    // City = the finest grain available (Marina, Deira…) — the old
    // city-first order just echoed the emirate name back.
    setCity(
      addr.neighbourhood ??
        addr.suburb ??
        addr.city_district ??
        addr.quarter ??
        addr.town ??
        addr.village ??
        addr.municipality ??
        addr.city ??
        "",
    );
    // Street: road-level data when OSM has it (good inside cities,
    // sparse outskirts/building numbers in the UAE — the field stays
    // editable either way). Never wipes a typed line on empty results.
    const street = [addr.house_number ?? "", addr.road ?? ""].join(" ").trim();
    if (street) setLine(street);
    setPostcode(addr.postcode ?? "");
  };

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false);
        void applyPin({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => setGeoBusy(false),
      { timeout: 10000 },
    );
  };

  const answer: DeliveryAnswer = {
    label,
    line: line.trim(),
    building: building.trim(),
    flat: flat.trim(),
    countryCode,
    state,
    city: city.trim(),
    postcode: countryCode==="AE"?"":postcode.trim(),
    lat: point?.lat ?? null,
    lng: point?.lng ?? null,
  };
  const valid = !!line.trim() && !!countryCode && !!state && !!city.trim() && !mapError;

  useEffect(() => {
    onChange(answer, valid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, line, building, flat, countryCode, state, city, postcode, point, mapError]);

  const ar=locale==="ar";
  const touch=(key:string)=>setTouched(v=>({...v,[key]:true}));
  const issue=(key:string,value:string,label:string)=>submitted||touched[key]?checkoutFieldMessage(value.trim()?undefined:"required",label,ar):"";
  const errorProps=(key:string,error:string)=>({id:`${fieldBase}-${key}`,"aria-invalid":!!error,"aria-describedby":error?`${fieldBase}-${key}-error`:undefined});
  const change=(key:string,old:string,next:string,set:(value:string)=>void)=>{set(next);if(old&&!next.trim())touch(key);};
  const cityError=issue("city",city,t("city")),lineError=issue("line",line,t("address"));
  const countryError=issue("country",countryCode,t("addrCountry")),stateError=issue("state",state,stateWord);
  const transition={duration:reduced?0:.22};

  const inputCls =
    "w-full rounded-[2px] border border-ink/20 bg-white px-4 py-3 text-sm text-ink placeholder:text-fog focus:border-gold focus:outline-none";

  return (
    <div className="delivery-address-editor">
      {/* Home / Work */}
      <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("addrLabel")}>
        {(
          [
            { id: "home", label: t("home"), Icon: Home },
            { id: "work", label: t("work"), Icon: Briefcase },
          ] as const
        ).map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setLabel(o.id)}
            aria-pressed={label === o.id}
            className={`address-label-option flex cursor-pointer items-center justify-center gap-2 border px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.18em] transition ${
              label === o.id ? "border-gold bg-gold-wash/40 text-ink" : "border-ink/20 bg-white text-espresso hover:border-gold"
            }`}
          >
            <o.Icon className="size-4" />
            {o.label}
          </button>
        ))}
      </div>

      {/* Map pin */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-fog">{t("addrPin")}</p>
          <button
            type="button"
            onClick={locateMe}
            disabled={geoBusy}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold transition hover:text-ink disabled:opacity-50"
          >
            {geoBusy ? <Loader2 className="size-3.5 animate-spin" /> : <LocateFixed className="size-3.5" />}
            {t("addrLocate")}
          </button>
        </div>
        <MapPicker point={point} onPin={(p) => void applyPin(p)} />
        <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-fog">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold" />
          {point
            ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`
            : t("addrMapHint")}
        </p>
        {mapError && (
          <p className="mt-2 border border-[#9c2b2e]/40 bg-[#9c2b2e]/[0.06] p-3 text-[13px] text-[#9c2b2e]">
            {mapError}
          </p>
        )}
      </div>

      {/* The grid closes up and reflows when a country has no postal-code field. */}
      <motion.div layout transition={transition} className="delivery-fields-grid mt-4 grid gap-4 sm:grid-cols-2">
        <motion.div layout transition={transition}><CheckoutField id={`${fieldBase}-country`} label={t("addrCountry")} required error={countryError}><Combobox value={countryCode} onChange={v=>{touch("country");if(v===countryCode)return;pinRequest.current++;setPoint(null);setCountryCode(v);setState("");setMapError("");}} options={countryOptions} placeholder={t("addrCountry")} searchPlaceholder={t("addrSearch")} emptyText={t("addrEmpty")} ariaLabel={t("addrCountry")} {...errorProps("country",countryError)} /></CheckoutField></motion.div>
        <motion.div layout transition={transition}><CheckoutField id={`${fieldBase}-state`} label={stateWord} required error={stateError}>{stateOptions.length?<Combobox value={state} onChange={v=>{setState(v);touch("state");}} options={stateOptions} placeholder={stateWord} searchPlaceholder={t("addrSearch")} emptyText={t("addrEmpty")} ariaLabel={stateWord} {...errorProps("state",stateError)}/>:<input value={state} maxLength={100} onChange={e=>change("state",state,e.target.value,setState)} onBlur={()=>touch("state")} className={inputCls} autoComplete="address-level1" {...errorProps("state",stateError)}/>}</CheckoutField></motion.div>
        <motion.div layout transition={transition} className={countryCode==="AE"?"sm:col-span-2":""}><CheckoutField id={`${fieldBase}-city`} label={t("city")} required error={cityError}><input value={city} maxLength={200} onChange={e=>change("city",city,e.target.value,setCity)} onBlur={()=>touch("city")} className={inputCls} autoComplete="address-level2" {...errorProps("city",cityError)}/></CheckoutField></motion.div>
        <AnimatePresence initial={false} mode="popLayout">{countryCode!=="AE"&&<motion.div key="postcode" layout initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={transition}><CheckoutField id={`${fieldBase}-postcode`} label={t("addrPostcode")}><input id={`${fieldBase}-postcode`} value={postcode} maxLength={30} onChange={e=>setPostcode(e.target.value)} dir="ltr" className={inputCls} autoComplete="postal-code"/></CheckoutField></motion.div>}</AnimatePresence>
        <motion.div layout transition={transition} className="sm:col-span-2"><CheckoutField id={`${fieldBase}-line`} label={t("address")} required error={lineError}><input value={line} maxLength={250} onChange={e=>change("line",line,e.target.value,setLine)} onBlur={()=>touch("line")} placeholder={ar?"اسم الشارع أو معلم قريب":"Street name, number or nearby landmark"} className={inputCls} autoComplete="address-line1" {...errorProps("line",lineError)}/></CheckoutField></motion.div>
        <motion.div layout transition={transition}><CheckoutField id={`${fieldBase}-building`} label={ar?"اسم المبنى":"Building name"}><input id={`${fieldBase}-building`} value={building} maxLength={200} onChange={e=>setBuilding(e.target.value)} placeholder={ar?"اختياري":"Optional"} className={inputCls} autoComplete="address-line2"/></CheckoutField></motion.div>
        <motion.div layout transition={transition}><CheckoutField id={`${fieldBase}-flat`} label={ar?"رقم الشقة أو الفيلا":"Flat / villa number"}><input id={`${fieldBase}-flat`} value={flat} maxLength={120} onChange={e=>setFlat(e.target.value)} placeholder={ar?"اختياري":"Optional"} className={inputCls}/></CheckoutField></motion.div>
      </motion.div>
    </div>
  );
}
