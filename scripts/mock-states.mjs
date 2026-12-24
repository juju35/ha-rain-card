// Mock Home Assistant registries and states shaped like the Météo-France integration (its next rain sensor, with the
// 60-minute forecast in 5- then 10-minute steps) and a met.no weather entity, used to render the screenshots and by
// the tests. Entity ids are in French on purpose (the cards never rely on them); the names shown are in English.
// Every time is relative to NOW (14:22 in Paris), which the screenshot script freezes the page clock at.
export const NOW = Date.UTC(2026, 10, 10, 13, 22, 0);
export const TIME_ZONE = "Europe/Paris";
export const states = {};
export const entities = {};
export const devices = {};

const iso = (ms) => new Date(ms).toISOString();
const MIN = 60e3;
// Reference time of the Météo-France forecast: the 5-minute step before NOW (14:20).
export const REF = NOW - 2 * MIN;

const OFFSETS = ["0 min", "5 min", "10 min", "15 min", "20 min", "25 min", "35 min", "45 min", "55 min"];
const S = "Temps sec";
const F = "Pluie faible";
const M = "Pluie modérée";
const H = "Pluie forte";

// The attributes of the next rain sensor for nine labels, and its state: the time of the first rain, else unknown.
const rain = (labels, ref = REF) => {
  const first = labels.findIndex((l) => l !== S);
  const off = first < 0 ? null : Number.parseInt(OFFSETS[first], 10);
  return {
    state: off === null ? "unknown" : iso(ref + off * MIN),
    attributes: {
      forecast_time_ref: iso(ref),
      "1_hour_forecast": Object.fromEntries(OFFSETS.map((o, i) => [o, labels[i]])),
      attribution: "Data provided by Météo-France",
      device_class: "timestamp",
      friendly_name: "Météo-France forecast for city Lyon - Rhône (69) - FR Lyon Next rain",
    },
    last_changed: iso(ref - 3 * MIN),
    last_updated: iso(ref - MIN),
  };
};

export const MF = "sensor.meteo_france_prevision_lyon_prochaine_pluie";
export const WX = "weather.prevision_maison";

devices.mf = { id: "mf", name: "Météo-France forecast for city Lyon - Rhône (69) - FR", manufacturer: "Météo-France", model: "Météo-France mobile API", name_by_user: null };
entities[MF] = { entity_id: MF, device_id: "mf", platform: "meteo_france", translation_key: "next_rain" };
// Rain at 14:35, light then moderate, dry again from 15:00.
states[MF] = { entity_id: MF, ...rain([S, S, S, F, M, M, F, S, S]) };

devices.met = { id: "met", name: "Home", manufacturer: "Met.no", model: "Forecast", name_by_user: null };
entities[WX] = { entity_id: WX, device_id: "met", platform: "met", translation_key: null };
states[WX] = {
  entity_id: WX,
  state: "cloudy",
  attributes: { temperature: 11, supported_features: 3, friendly_name: "Home", attribution: "Weather forecast from met.no" },
  last_changed: iso(NOW - 40 * MIN),
  last_updated: iso(NOW - 10 * MIN),
};

// Hourly forecast of the weather entity (weather.get_forecasts, type hourly): dry, then rain building up.
const HOUR = 60 * MIN;
const hour0 = Math.floor(NOW / HOUR) * HOUR;
export const hourly = [
  [-1, 0, "cloudy"],
  [0, 0, "cloudy"],
  [1, 3.2, "rainy"],
  [2, 6.4, "pouring"],
  [3, 1.1, "rainy"],
].map(([h, precipitation, condition]) => ({ datetime: iso(hour0 + h * HOUR), condition, precipitation, precipitation_probability: precipitation ? 80 : 10, temperature: 11 }));

// The answer of the call_service message for weather.get_forecasts.
export const forecastResponse = (msg) => ({ context: {}, response: { [msg.target.entity_id]: { forecast: hourly } } });

// Overrides of the next rain sensor for the other states.
export const dry = { [MF]: rain([S, S, S, S, S, S, S, S, S]) };
export const raining = { [MF]: rain([F, M, M, H, H, M, M, F, F]) };
export const stopping = { [MF]: rain([H, M, M, F, F, S, S, S, S]) };
export const stale = { [MF]: rain([S, F, M, M, F, S, S, S, S], REF - 2 * HOUR) };

// ---- JMA Weather (https://github.com/glockpete/ha-jma) -----------------------------------------------------------
// Builders for the tests only: not added to `states`, so the screenshots stay as they are. The next hour sensor has a
// `series` of 13 entries (minutes 0 to 60) whose `band` is JMA's colour band (0 none … 8 80+ mm/h, null when the frame
// could not be read); the rain outlook sensor next to it is hourly and has no `minutes`.
export const JMA = "sensor.jma_tokyo_rain_next_hour";
export const JMA_OUTLOOK = "sensor.jma_tokyo_rain_outlook";
const MMH_UPPER = [0, 1, 5, 10, 20, 30, 50, 80, 80];

export const jmaDevices = { jma: { id: "jma", name: "JMA Tokyo", manufacturer: "glockpete", model: "JMA Weather", name_by_user: null } };
export const jmaEntities = {
  [JMA]: { entity_id: JMA, device_id: "jma", platform: "jma", translation_key: "rain_next_hour" },
  [JMA_OUTLOOK]: { entity_id: JMA_OUTLOOK, device_id: "jma", platform: "jma", translation_key: "rain_outlook" },
};

// The next hour sensor for the bands of minutes 0, 5 … 60 (13 values, a missing tail is left out), the frame at
// `ref` being the first one.
export const jmaNextHour = (bands, ref = REF) => {
  const series = bands.map((band, i) => ({ time: iso(ref + i * 5 * MIN), minutes: i * 5, band, mmh_upper: band === null ? null : MMH_UPPER[band] }));
  const max = Math.max(0, ...series.map((e) => e.mmh_upper ?? 0));
  const first = series.find((e) => e.band > 0);
  return {
    entity_id: JMA,
    state: String(max),
    attributes: {
      state_class: "measurement",
      series,
      minutes_to_rain: first ? first.minutes : null,
      raining_now: series[0]?.band > 0,
      basetime: iso(ref).replace(/[-:T]|\.\d+Z$/g, ""),
      unit_of_measurement: "mm/h",
      device_class: "precipitation_intensity",
      friendly_name: "JMA Tokyo Rain next hour",
    },
    last_changed: iso(ref - 3 * MIN),
    last_updated: iso(ref + MIN),
  };
};

// The hourly rain outlook: a `series` of {time, band, mmh_upper} without `minutes`, which the card must not take
// for the next hour sensor.
export const jmaOutlook = () => ({
  entity_id: JMA_OUTLOOK,
  state: "1",
  attributes: {
    series: [0, 1, 2].map((band, i) => ({ time: iso(REF + i * 60 * MIN), band, mmh_upper: MMH_UPPER[band] })),
    friendly_name: "JMA Tokyo Rain outlook",
  },
  last_changed: iso(REF),
  last_updated: iso(REF),
});

export const jmaDry = jmaNextHour(Array(13).fill(0));
export const jmaSoon = jmaNextHour([0, 0, 0, 0, 2, 3, 1, 0, 0, 0, 0, 0, 0]);
export const jmaRaining = jmaNextHour([2, 2, 4, 4, 3, 2, 2, 1, 1, 1, 1, 1, 1]);
export const jmaStopping = jmaNextHour([3, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
export const jmaStale = jmaNextHour([0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0], REF - 2 * HOUR);
