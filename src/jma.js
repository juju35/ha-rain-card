// ---------------------------------------------------------------------------
// JMA Weather: the series of the next hour sensor → twelve 5-minute bars
// ---------------------------------------------------------------------------
import { BARS, STEP } from "./constants.js";

// JMA's colour band (0 none, 1 = 0–1 mm/h, 2 = 1–5, 3 = 5–10, 4 = 10–20, then 20–30, 30–50, 50–80 and 80+) → intensity
// 0 (dry) to 3 (heavy), by the band's lower bound on the card's own mm/h scale (0.1 / 2.5 / 7.6): band 1, drizzle,
// still shows as light rain, band 2 is light too, band 3 is moderate, and JMA calls 10 mm/h and up "rather heavy rain".
export const JMA_LEVELS = [0, 1, 1, 2, 3, 3, 3, 3, 3];

// The `series` of the JMA next hour sensor ({ time, minutes, band, mmh_upper } every 5 minutes, minutes 0 to 60):
// each bar takes the entry of its own minute (the minute 60 entry closes the last bar and is not used). Returns 12
// levels (0–3), null where an entry is missing or its band could not be read.
export const jmaBars = (series) => {
  const frames = Array.isArray(series) ? series : [];
  return Array.from({ length: BARS }, (_, b) => {
    const band = frames.find((e) => e && e.minutes === b * STEP)?.band;
    return Number.isInteger(band) && band >= 0 ? JMA_LEVELS[Math.min(band, JMA_LEVELS.length - 1)] : null;
  });
};
