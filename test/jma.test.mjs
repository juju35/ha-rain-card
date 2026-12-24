import assert from "node:assert/strict";
import { test } from "node:test";
import { entities, JMA, JMA_OUTLOOK, jmaDevices, jmaDry, jmaEntities, jmaNextHour, jmaOutlook, jmaRaining, jmaSoon, jmaStale, jmaStopping, MF, NOW, REF, states, WX } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

// The clock of the sandbox is frozen at the mock's NOW (13:22 UTC, 22:22 in Tokyo).
const rc = load({ now: NOW });
const MIN = 60e3;

// Home Assistant of a Tokyo home with the JMA sensor; `extra` adds states, registry entries and devices.
const makeHass = (jma = jmaSoon, extra = {}, hassExtra = {}) => ({
  states: { [JMA]: jma, ...extra.states },
  entities: { ...jmaEntities, ...extra.entities },
  devices: { ...jmaDevices, ...extra.devices },
  language: "en",
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "Asia/Tokyo", location_name: "Home" },
  callService() {},
  callWS: async () => ({ response: {} }),
  ...hassExtra,
});
const newCard = (config = {}, hass = makeHass(), Card = rc.RainCard) => {
  const card = new Card();
  card.setConfig(config);
  card.hass = hass;
  return card;
};
const html = (card) => card.shadowRoot.innerHTML;
const text = (card) =>
  html(card)
    .replace(/<style>[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const barLevels = (card) => html(card).match(/class="bar l[0-3n][^"]*"/g).map((b) => b.match(/l([0-3n])/)[1]);

// A JMA sensor state with the given series.
const withSeries = (series, state = "0") => ({ entity_id: JMA, state, attributes: { series } });
const frame = (minutes, band) => ({ time: new Date(REF + minutes * MIN).toISOString(), minutes, band, mmh_upper: 0 });

test("JMA bands become the card's levels by their lower bound", () => {
  const series = Array.from({ length: 13 }, (_, i) => frame(i * 5, Math.min(i, 8)));
  // Bands 0 to 8 on bars 0 to 8; bars 9 to 11 take band 8 (heavy); the minute 60 entry is not used.
  assert.deepEqual([...rc.jmaBars(series)], [0, 1, 1, 2, 3, 3, 3, 3, 3, 3, 3, 3]);
});

test("JMA bars: unreadable frame, missing entry, unsorted series, no series", () => {
  const series = [frame(0, 1), frame(5, null), frame(15, 3), frame(10, 0), frame(60, 8), frame(25, 2)];
  // Looked up by minutes, not by position: the entries of 20 and 30 to 55 are missing.
  assert.deepEqual([...rc.jmaBars(series)], [1, null, 0, 2, null, 1, null, null, null, null, null, null]);
  for (const bad of [undefined, null, "x", {}, 3, []]) assert.deepEqual([...rc.jmaBars(bad)], Array(12).fill(null));
  // Entries that are not frames of the next hour are ignored.
  assert.deepEqual([...rc.jmaBars([null, 7, {}, { minutes: "5", band: 3 }, { band: 3 }, { minutes: 5 }])], Array(12).fill(null));
});

test("the JMA next hour sensor is detected, not the hourly outlook", () => {
  const hass = makeHass();
  assert.equal(rc.isJma(jmaSoon, hass), true);
  assert.equal(rc.isJma(jmaOutlook(), hass), false);
  assert.equal(rc.isJma({ ...jmaOutlook(), attributes: {} }, hass), false);
  assert.equal(rc.isJma(states[MF], hass), false);
  assert.equal(rc.isJma(states[WX], hass), false);
  assert.equal(rc.isJma({ ...jmaSoon, entity_id: "weather.jma" }, hass), false);
  // Unavailable: no attributes left, the registry says what it is.
  assert.equal(rc.isJma({ entity_id: JMA, state: "unavailable", attributes: {} }, hass), true);
  assert.equal(rc.isJma({ entity_id: JMA_OUTLOOK, state: "unavailable", attributes: {} }, hass), false);
  assert.equal(rc.isJma({ entity_id: JMA, state: "unavailable", attributes: {} }, { entities: {} }), false);
  assert.equal(rc.isJma(undefined, hass), false);
});

test("automatic source: Météo-France, then JMA, then a weather entity; a hidden JMA sensor is skipped", () => {
  const all = makeHass(jmaSoon, { states: { [MF]: states[MF], [WX]: states[WX], [JMA_OUTLOOK]: jmaOutlook() }, entities });
  assert.deepEqual({ ...rc.findSource(all, {}) }, { id: MF });
  const noMf = makeHass(jmaSoon, { states: { [WX]: states[WX], [JMA_OUTLOOK]: jmaOutlook() } });
  assert.deepEqual({ ...rc.findSource(noMf, {}) }, { id: JMA });
  const hidden = { ...noMf, entities: { ...noMf.entities, [JMA]: { ...noMf.entities[JMA], hidden: true } } };
  assert.deepEqual({ ...rc.findSource(hidden, {}) }, { id: WX });
  // The outlook alone is no source.
  const outlook = { ...makeHass(), states: { [JMA_OUTLOOK]: jmaOutlook() } };
  assert.deepEqual({ ...rc.findSource(outlook, {}) }, { error: "no_source" });
});

test("a JMA source stays cached without a new scan, until it goes", () => {
  const hass = makeHass();
  let reads = 0;
  const spy = {
    get entity_id() {
      reads++;
      return "light.spy";
    },
    state: "on",
    attributes: {},
  };
  const withSpy = { ...hass, states: { ...hass.states, "light.spy": spy } };
  assert.deepEqual({ ...rc.findSource(withSpy, {}) }, { id: JMA });
  assert.ok(reads > 0);
  reads = 0;
  assert.deepEqual({ ...rc.findSource({ ...withSpy, states: { ...withSpy.states, [JMA]: jmaDry } }, {}) }, { id: JMA });
  assert.equal(reads, 0);
  // Unavailable (no attributes): still the source, through its registry entry.
  const gone = { ...withSpy, states: { ...withSpy.states, [JMA]: { entity_id: JMA, state: "unavailable", attributes: {} } } };
  assert.deepEqual({ ...rc.findSource(gone, {}) }, { id: JMA });
  assert.equal(reads, 0);
  // The sensor disappears: scanned again.
  assert.deepEqual({ ...rc.findSource({ ...hass, states: { [WX]: states[WX] } }, {}) }, { id: WX });
});

test("the JMA place is the device's name without JMA, the location option wins", () => {
  const hass = makeHass();
  assert.equal(rc.locationOf(hass, {}, JMA), "Tokyo");
  assert.equal(rc.locationOf(hass, { location: "Garden" }, JMA), "Garden");
  const named = makeHass(jmaSoon, { devices: { jma: { ...jmaDevices.jma, name_by_user: "JMA Shibuya" } } });
  assert.equal(rc.locationOf(named, {}, JMA), "Shibuya");
  const bare = makeHass(jmaSoon, { devices: { jma: { ...jmaDevices.jma, name: "Weather" } } });
  assert.equal(rc.locationOf(bare, {}, JMA), "Weather");
  assert.equal(rc.sourceName(hass, JMA), "JMA");
  // No registry entry: still named.
  assert.equal(rc.sourceName({ ...hass, entities: {} }, JMA), "JMA");
});

test("JMA: rain coming, with the pill, the headline, the intensity and the ribbon", () => {
  const card = newCard();
  const t = text(card);
  // Bar 4 (20 minutes after 22:20) starts at 22:40, 18 minutes from now; the shower is light, moderate, light.
  assert.match(t, /Rain In 18 min Tokyo Rain at 22:40 Moderate · until 22:55/);
  assert.match(t, /JMA · updated 22:20/);
  assert.deepEqual(barLevels(card), ["0", "0", "0", "0", "1", "2", "1", "0", "0", "0", "0", "0"]);
  assert.match(html(card), /class="chip clickable soon"/);
});

test("JMA: dry, raining, stopping, stale and unavailable", () => {
  const cases = [
    [jmaDry, /Rain Dry Tokyo Dry for the next hour No rain expected before 23:20/],
    [jmaRaining, /Rain Raining Tokyo Raining until about 23:20 Heavy · all through the next hour/],
    [jmaStopping, /Rain Stops in 23 min Tokyo Rain stops at 22:45 Moderate · dry from 22:45/],
    [jmaStale, /Rain Outdated Tokyo Forecast out of date Last forecast at 20:20/],
  ];
  for (const [s, re] of cases) assert.match(text(newCard({}, makeHass(s))), re);
  assert.match(html(newCard({}, makeHass(jmaRaining))), /type-icon rain falling/);
  const staleHtml = html(newCard({}, makeHass(jmaStale)));
  assert.doesNotMatch(staleHtml, /class="now"/);
  assert.match(staleHtml, /class="source stale"/);
  const gone = { entity_id: JMA, state: "unavailable", attributes: {} };
  assert.match(text(newCard({}, makeHass(gone))), /Rain Unavailable Tokyo Forecast unavailable The forecast entity is unavailable/);
  assert.match(text(newCard({}, makeHass(gone))), /JMA/);
});

test("JMA: out of date after 20 minutes, from the time of the first frame", () => {
  const at = (minutesAgo) => makeHass(jmaNextHour(Array(13).fill(0), NOW - minutesAgo * MIN));
  assert.match(text(newCard({}, at(20))), /Dry/);
  assert.match(text(newCard({}, at(21))), /Outdated/);
});

test("JMA: the start is the first frame's time minus its minutes, else the last update", () => {
  // A series starting at minute 5: the frame of minute 5 is at 13:25 UTC, so the start is 13:20.
  const shifted = { ...jmaDry, attributes: { ...jmaDry.attributes, series: jmaDry.attributes.series.slice(1) } };
  assert.match(text(newCard({}, makeHass(shifted))), /JMA · updated 22:20/);
  // No readable time: last_updated (13:21 UTC).
  const unreadable = { ...jmaDry, attributes: { ...jmaDry.attributes, series: jmaDry.attributes.series.map((e) => ({ ...e, time: "nope" })) } };
  assert.match(text(newCard({}, makeHass(unreadable))), /JMA · updated 22:21/);
});

test("JMA: no readable frame reads as no data", () => {
  const blind = makeHass(jmaNextHour(Array(13).fill(null)));
  assert.match(text(newCard({}, blind)), /Rain No data Tokyo No forecast right now/);
  // Unknown with no series at all: no crash, no data.
  const unknown = makeHass({ entity_id: JMA, state: "unknown", attributes: {} });
  assert.match(text(newCard({}, unknown)), /Rain No data Tokyo No forecast right now/);
});

test("JMA: a numeric state with no series is not read as a time of rain", () => {
  for (const state of ["5", "0", "20261224"]) {
    const t = text(newCard({}, makeHass(withSeries([], state))));
    assert.match(t, /No data/, state);
    assert.doesNotMatch(t, /Rain at|Raining|In \d+ min/, state);
  }
});

test("JMA: the mini card and its unfolded view", () => {
  const card = newCard({}, makeHass(), rc.RainMiniCard);
  assert.match(text(card), /Rain In 18 min Rain at 22:40 · moderate/);
  card._toggleZoom({ detail: 1 });
  assert.match(text(card), /Tokyo Rain at 22:40 Moderate · until 22:55/);
  assert.match(text(card), /JMA · updated 22:20/);
});

test("the editor offers the sensors of Météo-France and JMA, and weather entities", () => {
  const editor = new rc.RainCardEditor();
  editor._hass = makeHass();
  editor._config = {};
  const filter = editor._schema()[0].selector.entity.filter;
  assert.deepEqual(JSON.parse(JSON.stringify(filter)), [{ domain: "sensor", integration: "meteo_france" }, { domain: "sensor", integration: "jma" }, { domain: "weather" }]);
});

test("Japanese: the language option, ja and ja-JP of Home Assistant", () => {
  assert.ok(rc.STRINGS.ja);
  assert.ok(rc.LANGUAGES.some(([l, name]) => l === "ja" && name === "日本語"));
  const ja = text(newCard({ language: "ja" }));
  assert.match(ja, /雨/);
  assert.match(ja, /18分後/);
  assert.match(ja, /22:40/);
  for (const language of ["ja", "ja-JP"]) {
    const t = text(newCard({}, makeHass(jmaSoon, {}, { language, locale: { language, time_format: "24", time_zone: "server" } })));
    assert.match(t, /18分後/, language);
    assert.doesNotMatch(t, /Rain at/, language);
  }
  const dry = text(newCard({ language: "ja-JP" }, makeHass(jmaDry)));
  assert.match(dry, /1時間以内に雨の予報はありません/);
  assert.equal(rc.intlLocale({ language: "ja-JP" }, {}), "ja-JP");
});
