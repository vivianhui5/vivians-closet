"use client";

import { useEffect, useRef, useState } from "react";
import { addDays, iso } from "@/lib/dates";

// Weather from Open-Meteo (free, no key). The place lives in this browser:
// your current location by default, or a city you pick.

export type Place = { name: string; lat: number; lon: number; auto?: boolean };
export type DayWeather = { code: number; hi: number; lo: number };

const KEY = "closet-weather-place";
const fahrenheit = () => typeof navigator !== "undefined" && /^en-US|^en$/i.test(navigator.language);

// The city for a position (free, no key), e.g. "Charlottesville" rather than a small area like "Rio". Rounded so only the rough area is sent.
async function townAt(lat: number, lon: number): Promise<string> {
  try {
    const q = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&localityLanguage=en`;
    const j = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${q}`).then((r) => r.json());
    return j.city || j.locality || "Current location";
  } catch {
    return "Current location";
  }
}

export async function here(lat: number, lon: number): Promise<Place> {
  return { name: await townAt(lat, lon), lat, lon, auto: true };
}

export function usePlace() {
  const [place, setPlaceState] = useState<Place | null>(null);
  const [asked, setAsked] = useState(false); // finished trying to find one

  const setPlace = (p: Place) => {
    localStorage.setItem(KEY, JSON.stringify(p));
    setPlaceState(p);
  };

  useEffect(() => {
    let saved: Place | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) || "null");
    } catch {}
    if (saved) setPlaceState(saved);
    // A picked city stays put; otherwise follow the browser's location.
    if (saved && !saved.auto) return setAsked(true);
    if (!navigator.geolocation) return setAsked(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        // Only look the town up again if we've moved (or never had a name).
        const near = saved && saved.name !== "Current location" && Math.abs(saved.lat - lat) < 0.05 && Math.abs(saved.lon - lon) < 0.05;
        const p = near ? { ...saved!, lat, lon } : await here(lat, lon);
        localStorage.setItem(KEY, JSON.stringify(p));
        setPlaceState(p);
        setAsked(true);
      },
      () => setAsked(true),
      { maximumAge: 60 * 60 * 1000, timeout: 10000 },
    );
  }, []);

  return { place, setPlace, asked };
}

// Daily weather for the 7 days from start. Forecasts reach about 16 days ahead; later days stay blank.
export function useWeather(place: Place | null, start: string) {
  const [days, setDays] = useState<Record<string, DayWeather>>({});
  useEffect(() => {
    setDays({});
    if (!place) return;
    const today = iso(new Date());
    const from = start < addDays(today, -90) ? addDays(today, -90) : start;
    const end = addDays(start, 6);
    const to = end > addDays(today, 15) ? addDays(today, 15) : end;
    if (from > to) return;
    const q = new URLSearchParams({
      latitude: place.lat.toFixed(3),
      longitude: place.lon.toFixed(3),
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      timezone: "auto",
      start_date: from,
      end_date: to,
      ...(fahrenheit() ? { temperature_unit: "fahrenheit" } : {}),
    });
    const ctl = new AbortController();
    fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j?.daily) return;
        const out: Record<string, DayWeather> = {};
        j.daily.time.forEach((d: string, i: number) => {
          const hi = j.daily.temperature_2m_max[i];
          const lo = j.daily.temperature_2m_min[i];
          if (hi != null && lo != null) out[d] = { code: j.daily.weather_code[i], hi: Math.round(hi), lo: Math.round(lo) };
        });
        setDays(out);
      })
      .catch(() => {});
    return () => ctl.abort();
  }, [place, start]);
  return days;
}

/* ---------- icons: thin line drawings, one per kind of weather ---------- */

type Kind = "sun" | "part" | "cloud" | "fog" | "rain" | "snow" | "storm";
const kindOf = (code: number): Kind =>
  code <= 1 ? "sun" : code === 2 ? "part" : code === 3 ? "cloud" : code <= 48 ? "fog"
  : (code >= 71 && code <= 77) || code === 85 || code === 86 ? "snow" : code >= 95 ? "storm" : "rain";
const words: Record<Kind, string> = {
  sun: "Clear", part: "Partly cloudy", cloud: "Cloudy", fog: "Fog", rain: "Rain", snow: "Snow", storm: "Thunderstorm",
};

const cloud = "M7 18h10a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 6.7 11.1 3.5 3.5 0 0 0 7 18z";
function Icon({ kind }: { kind: Kind }) {
  const sun = (
    <>
      <circle cx="12" cy="12" r="4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="12" y1="3" x2="12" y2="5" transform={`rotate(${a} 12 12)`} />
      ))}
    </>
  );
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "sun" && sun}
      {kind === "part" && (
        <>
          <g transform="translate(-3 -3) scale(.8)">{sun}</g>
          <path d={cloud} fill="var(--white)" transform="translate(2 1) scale(.9)" />
        </>
      )}
      {kind === "cloud" && <path d={cloud} />}
      {kind === "fog" && (
        <>
          <line x1="4" y1="9" x2="20" y2="9" />
          <line x1="6" y1="13" x2="18" y2="13" />
          <line x1="4" y1="17" x2="20" y2="17" />
        </>
      )}
      {(kind === "rain" || kind === "snow" || kind === "storm") && <path d={cloud} transform="translate(0 -4)" />}
      {kind === "rain" && [8, 12, 16].map((x) => <line key={x} x1={x} y1="17" x2={x - 1} y2="20" />)}
      {kind === "snow" && [8, 12, 16].map((x) => <circle key={x} cx={x} cy="18.5" r=".6" fill="currentColor" />)}
      {kind === "storm" && <path d="M12.5 15l-2 3h3l-2 3" />}
    </svg>
  );
}

export function Weather({ w }: { w?: DayWeather }) {
  if (!w) return null;
  const kind = kindOf(w.code);
  return (
    <span className="wx" title={words[kind]} aria-label={`${words[kind]}, high ${w.hi}°, low ${w.lo}°`}>
      <Icon kind={kind} />
      <span>{w.hi}°</span>
      <span className="g">{w.lo}°</span>
    </span>
  );
}

/* ---------- "Weather for Boston" with a city search to change it ---------- */

type Hit = { name: string; admin1?: string; country?: string; latitude: number; longitude: number };

export function PlacePicker({ place, setPlace, asked }: ReturnType<typeof usePlace>) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const q = text.trim();
    if (q.length < 2) return setHits([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`https://geocoding-api.open-meteo.com/v1/search?count=5&name=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((j) => setHits(j.results ?? []))
        .catch(() => {});
    }, 250);
    return () => (clearTimeout(t), ctl.abort());
  }, [text]);

  useEffect(() => {
    if (!editing) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setEditing(false);
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [editing]);

  const pick = (p: Place) => {
    setPlace(p);
    setEditing(false);
    setText("");
  };

  const useHere = () =>
    navigator.geolocation?.getCurrentPosition(
      async (pos) => pick(await here(pos.coords.latitude, pos.coords.longitude)),
      () => setEditing(false),
    );

  if (!editing)
    return (
      <button className="g link place" onClick={() => setEditing(true)}>
        {place ? `Weather for ${place.name}` : asked ? "Set a location for weather" : "Finding weather…"}
      </button>
    );

  return (
    <span className="place-edit" ref={box}>
      <label className="field">
        <input
          autoFocus
          value={text}
          placeholder="City"
          aria-label="City for weather"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setEditing(false);
            if (e.key === "Enter" && hits[0]) pick(toPlace(hits[0]));
          }}
        />
      </label>
      <span className="place-list">
        {hits.map((h, i) => (
          <button key={i} onClick={() => pick(toPlace(h))}>
            {h.name}
            <span className="g">{[h.admin1, h.country].filter(Boolean).join(", ")}</span>
          </button>
        ))}
        <button onClick={useHere}>
          <span className="g">Use my current location</span>
        </button>
      </span>
    </span>
  );
}

const toPlace = (h: Hit): Place => ({ name: h.name, lat: h.latitude, lon: h.longitude });
