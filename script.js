/* =========================================================
   ATMOS — logic (advanced)
   Weather + Air quality, autocomplete search, hourly chart,
   favourites, dynamic themes and live weather effects.
   ========================================================= */
const $ = (id) => document.getElementById(id);

/* ---------- state ---------- */
const state = {
  mode: "auto",      // light | auto | dark
  unit: "c",         // c | f
  family: "cloud",   // weather family -> palette
  isDay: false,
  variant: "dark",
  place: null,       // { lat, lon, name, cur, daily, hourly }
  air: null,         // air-quality payload
  favs: [],          // [{ lat, lon, name }]
  suggest: [],
  active: -1
};

/* ---------- WMO code -> {label, glyph, family} ---------- */
function decodeWeather(code, isDay) {
  const map = {
    0:  ["Clear sky",        isDay ? "☀️" : "🌙", isDay ? "clear" : "clearNight"],
    1:  ["Mainly clear",     isDay ? "🌤️" : "🌙", isDay ? "clear" : "clearNight"],
    2:  ["Partly cloudy",     "⛅", "cloud"],
    3:  ["Overcast",          "☁️", "cloud"],
    45: ["Fog",               "🌫️", "fog"],
    48: ["Rime fog",          "🌫️", "fog"],
    51: ["Light drizzle",     "🌦️", "rain"],
    53: ["Drizzle",           "🌦️", "rain"],
    55: ["Dense drizzle",     "🌧️", "rain"],
    61: ["Light rain",        "🌦️", "rain"],
    63: ["Rain",              "🌧️", "rain"],
    65: ["Heavy rain",        "🌧️", "rain"],
    66: ["Freezing rain",     "🌧️", "rain"],
    67: ["Freezing rain",     "🌧️", "rain"],
    71: ["Light snow",        "🌨️", "snow"],
    73: ["Snow",              "❄️", "snow"],
    75: ["Heavy snow",        "❄️", "snow"],
    77: ["Snow grains",       "🌨️", "snow"],
    80: ["Rain showers",      "🌦️", "rain"],
    81: ["Rain showers",      "🌧️", "rain"],
    82: ["Violent showers",   "⛈️", "storm"],
    85: ["Snow showers",      "🌨️", "snow"],
    86: ["Snow showers",      "❄️", "snow"],
    95: ["Thunderstorm",      "⛈️", "storm"],
    96: ["Storm with hail",   "⛈️", "storm"],
    99: ["Storm with hail",   "⛈️", "storm"]
  };
  const e = map[code] || ["Unknown", "❔", "cloud"];
  return { label: e[0], glyph: e[1], family: e[2] };
}

/* ---------- palettes: family x {light, dark} ---------- */
const THEMES = {
  clear: {
    light: { bg1: "#eaf4fc", bg2: "#c8e2f8", ink: "#0f2b45", inkDim: "rgba(15,43,69,.62)", accent: "#c2892a", accentInk: "#ffffff" },
    dark:  { bg1: "#0a2740", bg2: "#12507d", ink: "#f6fbff", inkDim: "rgba(246,251,255,.62)", accent: "#e8c37a", accentInk: "#1c1608" }
  },
  clearNight: {
    light: { bg1: "#edeeFB", bg2: "#cfd6f0", ink: "#1b2148", inkDim: "rgba(27,33,72,.62)", accent: "#4b5cb8", accentInk: "#ffffff" },
    dark:  { bg1: "#05070f", bg2: "#131b38", ink: "#eef2ff", inkDim: "rgba(238,242,255,.56)", accent: "#b9c6ff", accentInk: "#0a0e22" }
  },
  cloud: {
    light: { bg1: "#f1f3f6", bg2: "#d8dee6", ink: "#26313c", inkDim: "rgba(38,49,60,.62)", accent: "#a17f37", accentInk: "#ffffff" },
    dark:  { bg1: "#1b232e", bg2: "#34414f", ink: "#f3f6fa", inkDim: "rgba(243,246,250,.62)", accent: "#d9c8a8", accentInk: "#201b10" }
  },
  fog: {
    light: { bg1: "#f4f6f8", bg2: "#dee4e9", ink: "#2b333b", inkDim: "rgba(43,51,59,.62)", accent: "#5f7280", accentInk: "#ffffff" },
    dark:  { bg1: "#20262e", bg2: "#48525d", ink: "#f5f7f9", inkDim: "rgba(245,247,249,.6)", accent: "#cfd8e0", accentInk: "#1a2026" }
  },
  rain: {
    light: { bg1: "#e8f1f7", bg2: "#c9e1ee", ink: "#123040", inkDim: "rgba(18,48,64,.62)", accent: "#14707f", accentInk: "#ffffff" },
    dark:  { bg1: "#0f1a24", bg2: "#24404f", ink: "#e8f2f8", inkDim: "rgba(232,242,248,.6)", accent: "#7fd4dd", accentInk: "#062026" }
  },
  storm: {
    light: { bg1: "#ebeBF7", bg2: "#d2d3ec", ink: "#1c1c3c", inkDim: "rgba(28,28,60,.62)", accent: "#5546ab", accentInk: "#ffffff" },
    dark:  { bg1: "#080a12", bg2: "#1d2640", ink: "#eef0ff", inkDim: "rgba(238,240,255,.6)", accent: "#b9a3ff", accentInk: "#0d0a1e" }
  },
  snow: {
    light: { bg1: "#f6fafd", bg2: "#dfeaf4", ink: "#22303f", inkDim: "rgba(34,48,63,.62)", accent: "#38709c", accentInk: "#ffffff" },
    dark:  { bg1: "#1d2937", bg2: "#58708c", ink: "#ffffff", inkDim: "rgba(255,255,255,.64)", accent: "#cfe8ff", accentInk: "#12202e" }
  }
};

/* ---------- palette ---------- */
function resolveVariant() {
  if (state.mode === "auto") return state.isDay ? "light" : "dark";
  return state.mode;
}
function applyPalette() {
  const fam = THEMES[state.family] || THEMES.cloud;
  const variant = resolveVariant();
  state.variant = variant;
  const p = fam[variant];
  const root = document.documentElement.style;
  root.setProperty("--bg-1", p.bg1);
  root.setProperty("--bg-2", p.bg2);
  root.setProperty("--ink", p.ink);
  root.setProperty("--ink-dim", p.inkDim);
  root.setProperty("--accent", p.accent);
  root.setProperty("--accent-ink", p.accentInk);
  document.body.dataset.variant = variant;
}

/* ---------- celestial arc ---------- */
const ARC = $("arcPath");
const ARC_LEN = ARC.getTotalLength();
function pointOnArc(f) {
  const c = Math.min(1, Math.max(0, f));
  const p = ARC.getPointAtLength(ARC_LEN * c);
  return { x: p.x, y: p.y };
}
function positionOrb(f) {
  const { x, y } = pointOnArc(f);
  $("orb").setAttribute("cx", x); $("orb").setAttribute("cy", y);
  $("orbHalo").setAttribute("cx", x); $("orbHalo").setAttribute("cy", y);
}
function setArcProgress(f) {
  const c = Math.min(1, Math.max(0, f));
  $("arcProgress").style.strokeDasharray = `${ARC_LEN}`;
  $("arcProgress").style.strokeDashoffset = `${ARC_LEN * (1 - c)}`;
}

/* ---------- units ---------- */
const toF = (c) => c * 9 / 5 + 32;
const conv = (c) => (state.unit === "f" ? toF(c) : c);
const tRound = (c) => Math.round(conv(c));
const tLabel = (c) => `${Math.round(conv(c))}°`;

/* ---------- misc helpers ---------- */
const pad2 = (n) => String(n).padStart(2, "0");
const hhmm = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

function flagEmoji(cc) {
  if (!cc) return "🌐";
  return cc.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}
function compass(deg) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
}
function uvWord(v) {
  if (v == null) return "—";
  if (v < 3) return "Low";
  if (v < 6) return "Moderate";
  if (v < 8) return "High";
  if (v < 11) return "Very high";
  return "Extreme";
}
function moonPhase(date) {
  const syn = 29.530588853;
  const known = Date.UTC(2000, 0, 6, 18, 14);
  const days = (date.getTime() - known) / 86400000;
  const ph = ((days % syn) + syn) % syn;
  const frac = ph / syn;                       // 0 new .. .5 full .. 1 new
  const illum = Math.round((1 - Math.cos(2 * Math.PI * frac)) / 2 * 100);
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous",
                 "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  const idx = Math.round(frac * 8) % 8;
  return { name: names[idx], illum };
}
function aqiInfo(v) {
  if (v == null) return { cat: "Unavailable", color: "#8a94a3" };
  if (v <= 20) return { cat: "Good", color: "#5ec26a" };
  if (v <= 40) return { cat: "Fair", color: "#b7c94a" };
  if (v <= 60) return { cat: "Moderate", color: "#e0a63a" };
  if (v <= 80) return { cat: "Poor", color: "#e2683a" };
  if (v <= 100) return { cat: "Very poor", color: "#c04a86" };
  return { cat: "Extremely poor", color: "#8e3b5e" };
}
function showStatus(msg, ms = 3200) {
  const el = $("status");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), ms);
}
function storageGet(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
function storageSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* =========================================================
   Networking
   ========================================================= */
async function fetchWeather(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m` +
    `&hourly=temperature_2m,weather_code,precipitation_probability,is_day,uv_index,visibility,dew_point_2m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration,uv_index_max,precipitation_probability_max` +
    `&timezone=auto&forecast_days=7`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("weather " + res.status);
  return res.json();
}
async function fetchAir(lat, lon) {
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}` +
    `&current=european_aqi,us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
    `&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("air " + res.status);
  return res.json();
}
async function geocode(name) {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&format=json`
  );
  if (!res.ok) throw new Error("geo " + res.status);
  const data = await res.json();
  return data.results || [];
}

/* =========================================================
   Load + render
   ========================================================= */
async function loadPlace(lat, lon, name, opts = {}) {
  lat = Number(lat); lon = Number(lon);
  $("hero").classList.add("loading");
  try {
    const [w, a] = await Promise.all([
      fetchWeather(lat, lon),
      fetchAir(lat, lon).catch(() => null)
    ]);
    const cur = w.current;
    state.isDay = cur.is_day === 1;
    state.family = decodeWeather(cur.weather_code, state.isDay).family;
    state.place = {
      lat, lon, name: name || "Location",
      cur, daily: w.daily, hourly: w.hourly, tz: w.timezone
    };
    state.air = a ? a.current : null;

    applyPalette();
    render();
    fx.setForWeather(cur.weather_code, state.isDay, state.family);
    if (!opts.silent) {
      savePlace({ lat, lon, name: state.place.name });
      updateHash(lat, lon, state.place.name);
    }
    renderFavs();
    renderStar();
  } catch (err) {
    showStatus("Could not load data — check your connection.");
    $("condition").textContent = "Unavailable";
  } finally {
    $("hero").classList.remove("loading");
  }
}

function render() {
  renderHero();
  renderLedger();
  renderDetails();
  renderHourly();
  renderAqi();
  renderForecast();
  $("updatedAt").textContent = "Updated " + hhmm(new Date());
}

/* ---------- hero ---------- */
function renderHero() {
  const p = state.place;
  if (!p) return;
  const cur = p.cur;
  const info = decodeWeather(cur.weather_code, state.isDay);

  $("placeName").textContent = p.name;
  $("coords").textContent =
    `${Math.abs(p.lat).toFixed(2)}°${p.lat >= 0 ? "N" : "S"}, ${Math.abs(p.lon).toFixed(2)}°${p.lon >= 0 ? "E" : "W"}`;
  $("eyebrow").textContent = state.isDay ? "Daylight readings" : "Night readings";

  const now = new Date(cur.time);
  $("localTime").textContent = hhmm(now);
  $("condition").textContent = info.label;
  $("temp").textContent = tRound(cur.temperature_2m);
  $("tempUnit").textContent = state.unit === "f" ? "°F" : "°C";
  $("feelsLike").textContent = tLabel(cur.apparent_temperature);

  // sun arc
  const sunrise = new Date(p.daily.sunrise[0]);
  const sunset = new Date(p.daily.sunset[0]);
  const frac = sunFraction(now, sunrise, sunset, state.isDay);
  positionOrb(frac);
  setArcProgress(frac);
  $("sunriseLbl").textContent = hhmm(sunrise);
  $("sunsetLbl").textContent = hhmm(sunset);
  $("arcMidLabel").textContent = state.isDay ? "noon" : "midnight";
}
function sunFraction(now, sunrise, sunset, isDay) {
  const total = sunset - sunrise;
  if (total <= 0) return .5;
  if (isDay) return (now - sunrise) / total;
  const half = 12 * 3600 * 1000;
  return ((now - sunset + half) % (2 * half)) / (2 * half);
}

/* ---------- ledger ---------- */
function renderLedger() {
  const p = state.place;
  if (!p) return;
  const cur = p.cur;
  const nearest = nearestHourIndex(p.hourly, new Date(cur.time));
  const uvNow = p.hourly.uv_index ? p.hourly.uv_index[nearest] : null;

  $("humidity").textContent = `${cur.relative_humidity_2m}%`;
  $("wind").innerHTML = `${Math.round(windVal(cur.wind_speed_10m))}<small> ${windUnit()}</small>`;
  $("uv").innerHTML = `${uvNow == null ? "—" : Math.round(uvNow)}<small> ${uvWord(uvNow)}</small>`;

  const aqi = state.air ? state.air.european_aqi : null;
  const info = aqiInfo(aqi);
  $("aqiMini").innerHTML = `${aqi == null ? "—" : aqi}<small> ${info.cat}</small>`;
}

/* ---------- details grid ---------- */
function renderDetails() {
  const p = state.place;
  if (!p) return;
  const cur = p.cur;
  const idx = nearestHourIndex(p.hourly, new Date(cur.time));
  const dew = p.hourly.dew_point_2m ? p.hourly.dew_point_2m[idx] : null;
  const vis = p.hourly.visibility ? p.hourly.visibility[idx] : null;
  const uvMax = p.daily.uv_index_max ? p.daily.uv_index_max[0] : null;
  const sunrise = new Date(p.daily.sunrise[0]);
  const sunset = new Date(p.daily.sunset[0]);
  const hours = p.daily.daylight_duration[0] / 3600;
  const daylight = `${Math.floor(hours)}h ${Math.round((hours - Math.floor(hours)) * 60)}m`;
  const moon = moonPhase(new Date());

  const visTxt = vis == null ? "—" : state.unit === "f"
    ? `${(vis / 1609.34).toFixed(1)} mi`
    : `${(vis / 1000).toFixed(1)} km`;
  const gustTxt = `${Math.round(windVal(cur.wind_gusts_10m))} ${windUnit()}`;

  const items = [
    ["Pressure", `${Math.round(cur.surface_pressure)} <small>hPa</small>`, ""],
    ["Dew point", tLabel(dew == null ? cur.temperature_2m : dew), ""],
    ["Visibility", visTxt, ""],
    ["Cloud cover", `${cur.cloud_cover}<small> %</small>`, ""],
    ["Wind gusts", gustTxt, ""],
    ["Wind direction", `${compass(cur.wind_direction_10m)}`, `${Math.round(cur.wind_direction_10m)}°`],
    ["Precipitation", precipTxt(cur.precipitation), "last hour"],
    ["UV index max", uvMax == null ? "—" : `${Math.round(uvMax)}`, uvWord(uvMax)],
    ["Sunrise", hhmm(sunrise), ""],
    ["Sunset", hhmm(sunset), ""],
    ["Daylight", daylight, ""],
    ["Moon", `${moon.illum}<small>%</small>`, moon.name]
  ];

  $("details").innerHTML = items.map(([k, v, sub]) => `
    <div class="detail">
      <div class="k">${k}</div>
      <div class="v">${v}</div>
      ${sub ? `<div class="sub">${sub}</div>` : ""}
    </div>`).join("");
}

function windVal(kmh) { return state.unit === "f" ? kmh * 0.621371 : kmh; }
function windUnit() { return state.unit === "f" ? "mph" : "km/h"; }
function precipTxt(mm) { return state.unit === "f" ? `${(mm / 25.4).toFixed(2)} in` : `${mm} mm`; }

function nearestHourIndex(hourly, date) {
  const t = date.getTime();
  let best = 0, bd = Infinity;
  for (let i = 0; i < hourly.time.length; i++) {
    const d = Math.abs(new Date(hourly.time[i]).getTime() - t);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/* ---------- hourly (chart + strip) ---------- */
function slice24() {
  const p = state.place;
  if (!p) return null;
  const h = p.hourly;
  const t0 = new Date(p.cur.time).getTime();
  let start = h.time.findIndex((t) => new Date(t).getTime() >= t0);
  if (start < 0) start = 0;
  const n = Math.min(24, h.time.length - start);
  return Array.from({ length: n }, (_, i) => {
    const k = start + i;
    return {
      time: new Date(h.time[k]),
      temp: h.temperature_2m[k],
      code: h.weather_code[k],
      pop: h.precipitation_probability ? h.precipitation_probability[k] : 0,
      isDay: h.is_day ? h.is_day[k] === 1 : true
    };
  });
}

function renderHourly() {
  const data = slice24();
  if (!data) return;
  state._hourly = data;
  drawHourly(data);

  $("hourlyStrip").innerHTML = data.map((d, i) => {
    const info = decodeWeather(d.code, d.isDay);
    const t = i === 0 ? "Now" : `${pad2(d.time.getHours())}:00`;
    return `
      <div class="hour" title="${info.label}">
        <div class="t">${t}</div>
        <div class="g">${info.glyph}</div>
        <div class="v">${tRound(d.temp)}°</div>
        <div class="p">${d.pop >= 15 ? d.pop + "%" : ""}</div>
      </div>`;
  }).join("");
}

function drawHourly(data) {
  const cv = $("hourlyChart");
  const g = cv.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || cv.parentElement.clientWidth;
  const H = 180;
  if (!W) return;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.height = H + "px";
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);

  const cs = getComputedStyle(document.body);
  const accent = cs.getPropertyValue("--accent").trim() || "#e8c37a";
  const inkDim = cs.getPropertyValue("--ink-dim").trim() || "rgba(255,255,255,.6)";
  const line = cs.getPropertyValue("--line").trim() || "rgba(255,255,255,.14)";

  const padL = 22, padR = 22, padT = 34, padB = 54;
  const barH = 34;                       // precipitation bars live at the bottom
  const plotTop = padT;
  const plotBottom = H - padB;           // temperature band
  const barBase = H - 14;

  const temps = data.map((d) => d.temp);
  const lo = Math.min(...temps), hi = Math.max(...temps);
  const range = (hi - lo) || 1;
  const xOf = (i) => padL + i * (W - padL - padR) / Math.max(1, data.length - 1);
  const yOf = (t) => plotBottom - ((t - lo) / range) * (plotBottom - plotTop);

  // precipitation bars
  g.fillStyle = hexA(accent, 0.18);
  for (let i = 0; i < data.length; i++) {
    const bh = (data[i].pop / 100) * barH;
    if (bh <= 0.5) continue;
    const bw = Math.max(3, (W - padL - padR) / data.length - 6);
    g.fillRect(xOf(i) - bw / 2, barBase - bh, bw, bh);
  }

  // temperature area + line
  const pts = data.map((d, i) => ({ x: xOf(i), y: yOf(d.temp) }));
  const path = () => {
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    let i;
    for (i = 1; i < pts.length - 2; i++) {
      const xc = (pts[i].x + pts[i + 1].x) / 2;
      const yc = (pts[i].y + pts[i + 1].y) / 2;
      g.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
    }
    g.quadraticCurveTo(pts[i].x, pts[i].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
  };

  path();
  g.lineTo(pts[pts.length - 1].x, barBase);
  g.lineTo(pts[0].x, barBase);
  g.closePath();
  const grad = g.createLinearGradient(0, plotTop, 0, barBase);
  grad.addColorStop(0, hexA(accent, 0.30));
  grad.addColorStop(1, hexA(accent, 0.02));
  g.fillStyle = grad;
  g.fill();

  path();
  g.lineWidth = 2.4;
  g.lineJoin = "round";
  g.strokeStyle = accent;
  g.shadowColor = hexA(accent, 0.6);
  g.shadowBlur = 10;
  g.stroke();
  g.shadowBlur = 0;

  // min / max markers
  const minI = temps.indexOf(lo), maxI = temps.indexOf(hi);
  [minI, maxI].forEach((i) => {
    g.beginPath();
    g.arc(pts[i].x, pts[i].y, 3.2, 0, Math.PI * 2);
    g.fillStyle = accent;
    g.fill();
    g.font = "500 11px Inter, sans-serif";
    g.fillStyle = inkDim;
    g.textAlign = "center";
    g.fillText(`${tRound(temps[i])}°`, pts[i].x, pts[i].y - 10);
  });

  // hour labels
  g.font = "400 10px Inter, sans-serif";
  g.fillStyle = inkDim;
  g.textAlign = "center";
  for (let i = 0; i < data.length; i += 6) {
    g.fillText(i === 0 ? "now" : `${pad2(data[i].time.getHours())}:00`, xOf(i), H - 20);
  }

  // baseline hairline
  g.strokeStyle = line;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(padL, barBase);
  g.lineTo(W - padR, barBase);
  g.stroke();
}

/* convert #rrggbb (or rgb/rgba) to rgba with alpha */
function hexA(color, a) {
  const c = color.trim();
  if (c.startsWith("rgb")) {
    const nums = c.replace(/[^0-9.,]/g, "").split(",").slice(0, 3).join(",");
    return `rgba(${nums},${a})`;
  }
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(c.replace("#", ""));
  if (!m) return c;
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`;
}

/* ---------- air quality ---------- */
function renderAqi() {
  const a = state.air;
  const box = document.querySelector(".aqi");
  const C = 2 * Math.PI * 52;
  const ring = $("aqiRing");
  ring.style.strokeDasharray = C;
  ring.style.strokeDashoffset = C;

  if (!a || a.european_aqi == null) {
    $("aqiNum").textContent = "—";
    $("aqiCat").textContent = "Unavailable";
    $("aqiUs").textContent = "";
    $("pollutants").innerHTML = `<div class="hint" style="color:var(--ink-dim);font-size:12px">Air quality data unavailable for this location.</div>`;
    return;
  }
  const v = a.european_aqi;
  const info = aqiInfo(v);
  box.style.setProperty("--aqi-color", info.color);

  $("aqiNum").textContent = v;
  $("aqiCat").textContent = info.cat;
  $("aqiUs").textContent = a.us_aqi != null ? `US AQI ${a.us_aqi}` : "";
  requestAnimationFrame(() => { ring.style.strokeDashoffset = C * (1 - Math.min(v / 100, 1)); });

  const pollutants = [
    ["PM2.5", a.pm2_5, 50],
    ["PM10", a.pm10, 100],
    ["O₃", a.ozone, 180],
    ["NO₂", a.nitrogen_dioxide, 200],
    ["SO₂", a.sulphur_dioxide, 350],
    ["CO", a.carbon_monoxide, 4000]
  ];
  $("pollutants").innerHTML = pollutants.map(([k, val, max]) => {
    const v2 = val == null ? 0 : val;
    const pct = Math.min(v2 / max, 1) * 100;
    return `
      <div class="pollutant">
        <div class="pk">${k}</div>
        <div class="bar"><i data-w="${pct}"></i></div>
        <div class="pv">${val == null ? "—" : Math.round(v2)} <small>µg/m³</small></div>
      </div>`;
  }).join("");
  // animate bars after paint
  requestAnimationFrame(() => {
    document.querySelectorAll("#pollutants .bar > i").forEach((el) => { el.style.width = el.dataset.w + "%"; });
  });
}

/* ---------- forecast ---------- */
function renderForecast() {
  const p = state.place;
  if (!p) return;
  const d = p.daily;
  const wrap = $("forecast");
  wrap.innerHTML = "";
  for (let i = 0; i < d.time.length; i++) {
    const date = new Date(d.time[i] + "T12:00:00");
    const info = decodeWeather(d.weather_code[i], true);
    const dow = i === 0 ? "Today" : date.toLocaleDateString([], { weekday: "short" });
    const pop = d.precipitation_probability_max ? d.precipitation_probability_max[i] : 0;
    const el = document.createElement("div");
    el.className = "day";
    el.style.animationDelay = `${i * 0.055}s`;
    el.title = info.label;
    el.innerHTML = `
      <div class="dow">${dow}</div>
      <div class="glyph">${info.glyph}</div>
      <div class="hi">${tRound(d.temperature_2m_max[i])}°</div>
      <div class="lo">${tRound(d.temperature_2m_min[i])}°</div>
      <div class="rain">${pop >= 15 ? pop + "% rain" : "&nbsp;"}</div>`;
    wrap.appendChild(el);
  }
}

/* =========================================================
   Favourites
   ========================================================= */
function loadFavs() { state.favs = storageGet("atmos:favs", []); }
function saveFavs() { storageSet("atmos:favs", state.favs); }

function favKey(lat, lon) { return `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`; }
function isFav(lat, lon) {
  const k = favKey(lat, lon);
  return state.favs.some((f) => favKey(f.lat, f.lon) === k);
}
function toggleFav() {
  const p = state.place;
  if (!p) return;
  const k = favKey(p.lat, p.lon);
  if (isFav(p.lat, p.lon)) {
    state.favs = state.favs.filter((f) => favKey(f.lat, f.lon) !== k);
    showStatus("Removed from saved places");
  } else {
    state.favs.push({ lat: p.lat, lon: p.lon, name: p.name });
    showStatus("Saved to your places");
  }
  saveFavs();
  renderFavs();
  renderStar();
}
function renderStar() {
  const p = state.place;
  const on = p && isFav(p.lat, p.lon);
  const b = $("favBtn");
  b.classList.toggle("on", !!on);
  b.textContent = on ? "★" : "☆";
}
function renderFavs() {
  const wrap = $("favorites");
  const p = state.place;
  wrap.innerHTML = state.favs.map((f) => {
    const active = p && favKey(p.lat, p.lon) === favKey(f.lat, f.lon);
    return `<span class="chip${active ? " active" : ""}" data-lat="${f.lat}" data-lon="${f.lon}" data-name="${escapeAttr(f.name)}">
      ${escapeHtml(f.name)}<span class="x" data-remove="1" title="Remove">✕</span>
    </span>`;
  }).join("");
}
function escapeAttr(s) { return String(s).replace(/"/g, "&quot;"); }
function escapeHtml(s) { return String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

/* =========================================================
   Autocomplete search
   ========================================================= */
let suggestTimer = null;
const input = $("cityInput");
const suggestBox = $("suggest");

input.addEventListener("input", () => {
  const q = input.value.trim();
  clearTimeout(suggestTimer);
  if (q.length < 2) { closeSuggest(); return; }
  suggestTimer = setTimeout(() => runSuggest(q), 220);
});

input.addEventListener("keydown", (e) => {
  if (suggestBox.hidden) return;
  const n = state.suggest.length;
  if (!n) return;
  if (e.key === "ArrowDown") { e.preventDefault(); moveActive(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moveActive(-1); }
  else if (e.key === "Enter") {
    if (state.active >= 0) { e.preventDefault(); chooseSuggestion(state.suggest[state.active]); }
  } else if (e.key === "Escape") { closeSuggest(); }
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrap")) closeSuggest();
});

async function runSuggest(q) {
  try {
    const results = await geocode(q);
    if (input.value.trim() !== q) return;      // stale response
    state.suggest = results;
    state.active = -1;
    if (!results.length) {
      suggestBox.hidden = false;
      suggestBox.innerHTML = `<li class="hint">No matches for “${escapeHtml(q)}”.</li>`;
      return;
    }
    suggestBox.innerHTML = results.map((r, i) => {
      const region = [r.admin1, r.country].filter(Boolean).join(", ");
      const pop = r.population ? shorten(r.population) : "";
      return `<li role="option" data-i="${i}">
        <span class="flag">${flagEmoji(r.country_code)}</span>
        <span><span class="nm">${escapeHtml(r.name)}</span><span class="rg">${escapeHtml(region)}</span></span>
        <span class="pp">${pop}</span>
      </li>`;
    }).join("");
    suggestBox.hidden = false;
    input.setAttribute("aria-expanded", "true");
  } catch (e) {
    closeSuggest();
  }
}
function shorten(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}
function moveActive(dir) {
  const items = [...suggestBox.querySelectorAll("li[data-i]")];
  if (!items.length) return;
  state.active = (state.active + dir + items.length) % items.length;
  items.forEach((el, i) => el.classList.toggle("active", i === state.active));
  items[state.active].scrollIntoView({ block: "nearest" });
}
function chooseSuggestion(r) {
  input.value = r.name;
  closeSuggest();
  loadPlace(r.latitude, r.longitude, r.name);
}
suggestBox.addEventListener("click", (e) => {
  const li = e.target.closest("li[data-i]");
  if (!li) return;
  chooseSuggestion(state.suggest[Number(li.dataset.i)]);
});
function closeSuggest() {
  suggestBox.hidden = true;
  suggestBox.innerHTML = "";
  state.active = -1;
  input.setAttribute("aria-expanded", "false");
}

/* ---------- search submit (no suggestion) ---------- */
$("searchForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q) return;
  if (state.active >= 0 && state.suggest[state.active]) { chooseSuggestion(state.suggest[state.active]); return; }
  try {
    const results = await geocode(q);
    if (!results.length) { showStatus(`No place found for “${q}”.`); return; }
    closeSuggest();
    chooseSuggestion(results[0]);
  } catch (err) { showStatus("Search failed. Try again."); }
});

/* ---------- location ---------- */
function useMyLocation() {
  if (!navigator.geolocation) { showStatus("Geolocation isn't supported here."); return; }
  showStatus("Locating…", 1500);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      loadPlace(latitude, longitude, "Your location");
    },
    () => showStatus("Location denied — search a city instead."),
    { timeout: 10000 }
  );
}

/* ---------- favourites events ---------- */
$("favBtn").addEventListener("click", toggleFav);
$("favorites").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  if (e.target.dataset.remove) {
    const k = favKey(chip.dataset.lat, chip.dataset.lon);
    state.favs = state.favs.filter((f) => favKey(f.lat, f.lon) !== k);
    saveFavs(); renderFavs(); renderStar();
    return;
  }
  loadPlace(chip.dataset.lat, chip.dataset.lon, chip.dataset.name);
});

/* =========================================================
   Weather effects canvas
   ========================================================= */
const fx = (() => {
  const canvas = $("fx");
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let kind = "none", tint = "255,255,255", stormy = false, parts = [], raf = null, flash = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    seed();
  }
  function make() {
    if (kind === "rain") return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, len: 10 + Math.random() * 16, sp: 7 + Math.random() * 10, o: .08 + Math.random() * .22 };
    if (kind === "snow") return { x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: .7 + Math.random() * 2.3, sp: .35 + Math.random() * 1.1, drift: Math.random() * Math.PI * 2, o: .25 + Math.random() * .5 };
    return { x: Math.random() * canvas.width, y: Math.random() * canvas.height * .7, r: .4 + Math.random() * 1.4, tw: Math.random() * Math.PI * 2, ts: .4 + Math.random() * 1.6, o: .2 + Math.random() * .7 };
  }
  function seed() {
    const counts = { rain: 150, snow: 110, stars: 95, none: 0 };
    parts = Array.from({ length: counts[kind] || 0 }, make);
  }
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const W = canvas.width, H = canvas.height;
    if (kind === "rain") {
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(${tint},.5)`;
      for (const p of parts) {
        ctx.globalAlpha = p.o;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 1.2, p.y + p.len); ctx.stroke();
        p.y += p.sp;
        if (p.y > H) { p.y = -p.len; p.x = Math.random() * W; }
      }
      if (stormy) {
        if (Math.random() < 0.004) flash = 0.55;
        if (flash > 0) { ctx.globalAlpha = flash; ctx.fillStyle = "#dfe6ff"; ctx.fillRect(0, 0, W, H); flash -= 0.045; }
      }
    } else if (kind === "snow") {
      ctx.fillStyle = `rgba(${tint},.9)`;
      for (const p of parts) {
        ctx.globalAlpha = p.o;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        p.drift += 0.01; p.y += p.sp; p.x += Math.sin(p.drift) * 0.5;
        if (p.y > H) { p.y = -4; p.x = Math.random() * W; }
      }
    } else if (kind === "stars") {
      ctx.fillStyle = `rgba(${tint},1)`;
      for (const p of parts) {
        p.tw += 0.02 * p.ts;
        ctx.globalAlpha = p.o * (0.55 + 0.45 * Math.sin(p.tw));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(step);
  }
  function start() { if (!raf && kind !== "none" && !reduce) raf = requestAnimationFrame(step); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, canvas.width, canvas.height); } }

  function setForWeather(code, isDay, family) {
    stormy = family === "storm";
    let next = "none";
    if (family === "rain" || family === "storm") next = "rain";
    else if (family === "snow") next = "snow";
    else if (family === "clearNight") next = "stars";
    kind = reduce ? "none" : next;

    const variant = document.body.dataset.variant || "dark";
    if (kind === "rain") tint = variant === "light" ? "46,96,126" : "168,214,236";
    else if (kind === "snow") tint = variant === "light" ? "120,150,180" : "255,255,255";
    else tint = "255,255,255";

    seed(); stop(); start();
  }

  window.addEventListener("resize", resize);
  resize();
  return { setForWeather };
})();

/* =========================================================
   Chrome: theme, units, cursor, persistence
   ========================================================= */
window.addEventListener("mousemove", (e) => {
  document.body.style.setProperty("--mx", e.clientX + "px");
  document.body.style.setProperty("--my", e.clientY + "px");
});

function setMode(mode) {
  state.mode = mode;
  storageSet("atmos:mode", mode);
  document.querySelectorAll("#modeCtrl button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  applyPalette();
  if (state.place) { fx.setForWeather(state.place.cur.weather_code, state.isDay, state.family); drawHourly(state._hourly || slice24()); }
}
function setUnit(unit) {
  state.unit = unit;
  storageSet("atmos:unit", unit);
  document.querySelectorAll("#unitCtrl button").forEach((b) => b.classList.toggle("active", b.dataset.unit === unit));
  render();
}

$("modeCtrl").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setMode(b.dataset.mode); });
$("unitCtrl").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setUnit(b.dataset.unit); });
$("locateBtn").addEventListener("click", useMyLocation);

window.addEventListener("resize", () => { if (state._hourly) drawHourly(state._hourly); });

function savePlace(p) { storageSet("atmos:last", p); }
function updateHash(lat, lon, name) {
  history.replaceState(null, "", "#" + new URLSearchParams({ lat, lon, name }).toString());
}
function readHash() {
  if (!location.hash) return null;
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.get("lat")) return null;
  return { lat: p.get("lat"), lon: p.get("lon"), name: p.get("name") || "Location" };
}

/* ---------- boot ---------- */
(function init() {
  const savedMode = storageGet("atmos:mode", "auto");
  const savedUnit = storageGet("atmos:unit", "c");
  const h = new Date().getHours();
  state.isDay = h >= 6 && h < 18;
  setMode(savedMode);
  setUnit(savedUnit);
  loadFavs();
  renderFavs();

  const fromHash = readHash();
  if (fromHash) { loadPlace(fromHash.lat, fromHash.lon, fromHash.name); return; }

  const saved = storageGet("atmos:last", null);
  if (saved && saved.lat) { loadPlace(saved.lat, saved.lon, saved.name); return; }

  loadPlace(51.5072, -0.1276, "London");
})();
