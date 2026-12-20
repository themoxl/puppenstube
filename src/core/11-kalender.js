// Puppenstube – Kalender, Zeittempo, Umwelt (PS.Cal, PS.Time, PS.Env; 02 §4.13, KW8). Spur E.
// Tageslicht aus der Uhrzeit gibt es auch als PS.Sim.daylight(clock).
//
// Zustand (JSON-rein, legt PS.Time.ensure an): S.day (Spieltag ab 0, zählt hoch, wenn clock über 0 läuft),
// S.weekOffset, S.seasonOffset, S.gameTime (Spielzeit in s), S.speed (0 Pause, 1 normal, 2/3 schnell; wird
// nicht gespeichert), S.env = { weather, intensity, temp }. Laufzeitfeld S._cal (letzter gesehener Stand).
//
// Naht A → E: PS.Sim.update ruft PS.Time.step(S, dt, tickOnce). step teilt ein Bild in Teilschritte zu
// höchstens 0,1 s Spielzeit (Spielzeit = Echtzeit × Tempo) und ruft je Teilschritt tickOnce(S, Spielzeit,
// Echtzeit). Danach je Teilschritt: Kalender-Ereignisse (sync) und PS.Life.tick (Ablage, Weggehen).
// S.gameTime zählt step hoch, nicht tickOnce. Sprünge der Uhr zwischen zwei Bildern (Cmd.toggleDay,
// PS.Debug.show) erkennt sync beim nächsten step; wer sofort Bescheid will, ruft PS.Time.sync(S).
//
// Ereignisse: dayStart {S, day, weekday, workday}, nightStart {S, day}, seasonChange {S, season, prev},
// speedChanged {S, speed, prev}, weatherChange {S, weather, prev, intensity}.
// Einträge dieser Datei: PS.Cal.DAY_SECONDS, daylight, phase, time, at, day, weekday, isWorkday, season,
// seasonOffsetFor; PS.Time.set, speed, step, sync, ensure; PS.Env.weather, intensity, temp, setWeather.
(function (PS) {
  'use strict';
  const Sim = (PS.Sim = PS.Sim || {});

  // ---------------------------------------------------------------------------
  // Tageslicht: 0 = Nacht, 1 = Tag
  function daylight(clock) {
    const c = clock >= 0 && clock < 1 ? (clock + 1) % 1 : ((clock % 1) + 1) % 1;
    if (c < 0.70) return 1;
    if (c < 0.75) return 1 - (c - 0.70) / 0.05;
    if (c < 0.95) return 0;
    return (c - 0.95) / 0.05;
  }

  Sim.daylight = daylight;

  // ---------------------------------------------------------------------------
  // Uhrzeit aus clock (01 „uhr“): [clock, Stunde] an den Abschnittsgrenzen; 0–0,70 ≙ 7–19 Uhr,
  // 0,70–0,75 ≙ 19–20, 0,75–0,95 ≙ 20–6, 0,95–1 ≙ 6–7 Uhr (Stunden über 24 = nächster Tag)
  const CLOCK = [[0, 7], [0.70, 19], [0.75, 20], [0.95, 30], [1, 31]];
  const SEASONS = ['fruehling', 'sommer', 'herbst', 'winter'];
  const SEASON_DAYS = 8;
  // Jahreszeit je Monat (0 = Januar) für „wie draußen“
  const MONTH_SEASON = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3];
  const mod = (a, n) => ((a % n) + n) % n;
  const int = (v) => (typeof v === 'number' && isFinite(v) ? Math.floor(v) : 0);

  // Regie ist eine Geraeteeinstellung, keine zweite Uhr oder echte Pause. Spielhandlungen laufen weiter,
  // der Kalender steht. Nur Bewohner des eigenen Zuhauses warten dabei auf die Regie des Kindes.
  const Regie = (PS.Regie = {
    active(S) { return !!PS.Settings && PS.Settings.get('kern', 'regie') === true; },
    isFamily(c, S) {
      if (!c || !PS.Life || !PS.Loc) return false;
      const h = PS.Life.homeOf(c);
      return h != null && (PS.Haushalt ? PS.Haushalt.istEigen(S || PS.state, h) : PS.Life.groupOf(h) === PS.Life.groupOf(PS.Loc.home));
    },
    controls(S, c) { return Regie.active(S) && Regie.isFamily(c, S); },
    // Wer unsichtbar zur Arbeit geschickt wurde, waere bei stehender Uhr bis zum Umschalten weg.
    // Genau dieselbe Rueckkehr-Nachricht senden wie der normale Ablauf, keine Pack-Daten aendern.
    recallWorking(S) {
      if (!S || !PS.Life || !PS.Life.away || !PS.Life.recall) return 0;
      let n = 0;
      for (const r of PS.Life.away(S).filter((a) => a.reason === 'arbeit' && Regie.isFamily(a.rec, S))) {
        const c = PS.Life.recall(S, r.rec.id);
        if (c) { PS.emit('charReturned', { S, rec: r.rec, c, reason: r.reason }); n++; }
      }
      return n;
    },
    set(S, on) {
      if (typeof on !== 'boolean' || !PS.Settings || !PS.Settings.set('kern', 'regie', on)) return false;
      if (on && S) {
        if (PS.Time && PS.Time.speed(S) === 0) PS.Time.set(S, 1);
        Regie.recallWorking(S);
      }
      return true;
    },
  });

  const Cal = (PS.Cal = {
    DAY_SECONDS: 480,
    SEASONS,
    SEASON_DAYS,
    /** Tageslicht 0 (Nacht) … 1 (Tag) */
    daylight: (S) => daylight(S.clock),
    /** 'morgen' | 'tag' | 'abend' | 'nacht' (nach der Uhrzeit) */
    phase(S) {
      const h = Cal.time(S).h;
      return h >= 6 && h < 9 ? 'morgen' : h >= 9 && h < 18 ? 'tag' : h >= 18 && h < 21 ? 'abend' : 'nacht';
    },
    /** Uhrzeit { h: 0..23, m: 0..59 } */
    time(S) {
      const c = mod(S.clock, 1);
      let i = 0;
      while (i < CLOCK.length - 2 && c >= CLOCK[i + 1][0]) i++;
      const [c0, h0] = CLOCK[i], [c1, h1] = CLOCK[i + 1];
      // + 1e-9: Rundungsrest von at() (15:00 kam als 14:59 zurück)
      const hh = h0 + ((c - c0) / (c1 - c0)) * (h1 - h0) + 1e-9;
      const h = Math.floor(hh);
      return { h: h % 24, m: Math.min(59, Math.floor((hh - h) * 60)) };
    },
    /** clock (0..1) zu einer Uhrzeit. Ein Spieltag beginnt um 7 Uhr: 2 Uhr liegt also am Ende des Tages. */
    at(S, h, m) {
      let hh = mod(h + (m || 0) / 60, 24);
      if (hh < 7) hh += 24;
      let i = 0;
      while (i < CLOCK.length - 2 && hh >= CLOCK[i + 1][1]) i++;
      const [c0, h0] = CLOCK[i], [c1, h1] = CLOCK[i + 1];
      return mod(c0 + ((hh - h0) / (h1 - h0)) * (c1 - c0), 1);
    },
    /** Spieltag (ganze Zahl ab 0) */
    day: (S) => Math.max(0, int(S.day)),
    /** Wochentag 0..6, 0 = Montag (ein neues Spiel beginnt am Montag) */
    weekday: (S) => mod(Cal.day(S) + int(S.weekOffset), 7),
    /** Montag bis Freitag */
    isWorkday: (S) => Cal.weekday(S) < 5,
    /** 'fruehling' | 'sommer' | 'herbst' | 'winter', Wechsel alle 8 Spieltage */
    season: (S) => SEASONS[mod(Math.floor((Cal.day(S) + int(S.seasonOffset)) / SEASON_DAYS), 4)],
    /**
     * Einstellung „Jahreszeiten wie draußen“: S.seasonOffset, mit dem season(S) heute zur Jahreszeit des
     * Monats passt (0 = Januar). Die Bedienung setzt das beim neuen Spiel und nach jedem Laden.
     * @returns {number} Versatz 0..31
     */
    seasonOffsetFor(S, month) {
      const want = MONTH_SEASON[mod(int(month), 12)];
      return mod(want * SEASON_DAYS - mod(Cal.day(S), 4 * SEASON_DAYS), 4 * SEASON_DAYS);
    },
  });

  // ---------------------------------------------------------------------------
  // Zeittempo (KW8). Spielzeit = Echtzeit × Tempo, in Teilschritten ≤ 0,1 s Spielzeit.
  const MAX_SUB = 0.1;
  const MAX_SPEED = 3;

  // Zustand von Spur E anlegen (fehlende Felder; vorhandene bleiben)
  function ensure(S) {
    if (typeof S.day !== 'number') S.day = 0;
    if (typeof S.weekOffset !== 'number') S.weekOffset = 0;
    if (typeof S.seasonOffset !== 'number') S.seasonOffset = 0;
    if (typeof S.gameTime !== 'number') S.gameTime = 0;
    if (typeof S.speed !== 'number') S.speed = 1;
    if (!S.env || typeof S.env !== 'object') S.env = { weather: 'klar', intensity: 0, temp: 18 };
  }

  // Kalender-Ereignisse: vergleicht mit dem zuletzt gesehenen Stand (S._cal). Ein Tag beginnt, wenn clock
  // über 0 läuft (rückwärts auf einen Wert unter 0,5; ein Sprung von 0,98 auf 0,76 ist kein neuer Tag).
  function sync(S) {
    const k = S._cal;
    const night = daylight(S.clock) < 0.5;
    if (!k) {
      S._cal = { clock: S.clock, night, day: Cal.day(S), off: int(S.seasonOffset), season: Cal.season(S) };
      return;
    }
    if (S.clock < k.clock && S.clock < 0.5) {
      ensure(S);
      S.day = Cal.day(S) + 1;
      PS.emit('dayStart', { S, day: S.day, weekday: Cal.weekday(S), workday: Cal.isWorkday(S) });
    }
    if (night && !k.night) PS.emit('nightStart', { S, day: Cal.day(S) });
    k.clock = S.clock;
    k.night = night;
    const day = Cal.day(S), off = int(S.seasonOffset);
    if (day !== k.day || off !== k.off) {
      k.day = day;
      k.off = off;
      const season = Cal.season(S);
      if (season !== k.season) {
        const prev = k.season;
        k.season = season;
        PS.emit('seasonChange', { S, season, prev });
      }
    }
  }

  const Time = (PS.Time = {
    MAX_SUB,
    /**
     * Tempo setzen: 0 Pause, 1 normal, 2/3 schnell (ganze Zahl). Das Pack uhr wählt für „schnell“ 3 oder,
     * wenn die Eltern „×2“ eingestellt haben, 2. Sendet speedChanged {S, speed, prev}.
     * @returns {boolean} geändert (false bei gleichem oder ungültigem Wert)
     */
    set(S, v) {
      if (!Number.isInteger(v) || v < 0 || v > MAX_SPEED) return false;
      const prev = Time.speed(S);
      if (v === prev) return false;
      ensure(S);
      S.speed = v;
      PS.emit('speedChanged', { S, speed: v, prev });
      return true;
    },
    /** aktuelles Tempo 0..3 (ohne Angabe 1) */
    speed(S) {
      const v = S.speed;
      return typeof v === 'number' && v >= 0 && v <= MAX_SPEED ? v : 1;
    },
    /**
     * Ein Bild weiterrechnen (Naht A → E: PS.Sim.update ruft das).
     * Spielzeit = dt × Tempo, aufgeteilt in n gleiche Teilschritte ≤ 0,1 s (Tempo 3 bei dt 0,1: n = 3);
     * in der Pause ein Teilschritt mit Spielzeit 0. Je Teilschritt: S.gameTime, tickOnce, Kalender, Leben.
     * @param {number} dt  echte Zeit seit dem letzten Bild (≤ 0,1 s)
     * @param {function(object, number, number)} tickOnce  (S, Spielzeit, Echtzeit) eines Teilschritts
     */
    step(S, dt, tickOnce) {
      ensure(S);
      if (PS.Life && PS.Life.ensure) PS.Life.ensure(S);
      if (PS.Pets && PS.Pets.ensure) PS.Pets.ensure(S);
      // Auch beim Laden eines Spielstands bzw. direkten Eltern-Setting-Wechsel reagieren. Falls das
      // Zuhause voll ist, nach einer Spielsekunde erneut versuchen statt die Figur zu verlieren.
      if (S.away && S.away.length && Regie.active(S) &&
          (S._regieRecallT === undefined || S.gameTime - S._regieRecallT >= 1)) {
        S._regieRecallT = S.gameTime;
        Regie.recallWorking(S);
      }
      // Der vorige Teilschritt hat den Kalender bereits abgeglichen. Nur externe
      // Uhr-/Tages-/Jahreszeitwechsel brauchen vor dem nächsten Schritt einen Abgleich.
      const k = S._cal;
      if (!k || k.clock !== S.clock || k.day !== Cal.day(S) || k.off !== int(S.seasonOffset)) sync(S);
      const game = dt * Time.speed(S);
      const n = game > MAX_SUB ? Math.ceil(game / MAX_SUB - 1e-9) : 1;
      const gd = game / n, rd = dt / n;
      for (let i = 0; i < n; i++) {
        S.gameTime += gd;
        tickOnce(S, gd, rd);
        sync(S);
        if (PS.Life && PS.Life.tick) PS.Life.tick(S, gd, rd);
      }
    },
    /**
     * Kalender sofort abgleichen (nach einem Sprung der Uhr, z. B. Cmd.toggleDay): zählt S.day und sendet
     * dayStart, nightStart, seasonChange. Ohne Aufruf passiert das beim nächsten step.
     */
    sync(S) { ensure(S); sync(S); },
    /** Felder von Spur E anlegen (S.day, S.speed, S.gameTime, S.env …); vorhandene bleiben. */
    ensure,
  });

  // ---------------------------------------------------------------------------
  // Umwelt: S.env = { weather, intensity, temp }. Lesen alle; schreiben nur das Pack wetter (ohne es bleibt
  // es immer klar).
  const KINDS = ['klar', 'wolkig', 'regen', 'schnee', 'wind'];
  PS.Env = {
    KINDS,
    WRITER: 'wetter',
    weather: (S) => (S.env && S.env.weather) || 'klar',
    intensity: (S) => (S.env && S.env.intensity) || 0,
    temp: (S) => (S.env && typeof S.env.temp === 'number' ? S.env.temp : 18),
    /**
     * Wetter setzen (nur das Pack wetter; ist es nicht aktiv, bleibt es klar). Keine Gewitter.
     * Sendet weatherChange {S, weather, prev, intensity}.
     * @param {string} kind  'klar' | 'wolkig' | 'regen' | 'schnee' | 'wind'
     * @param {number} [intensity]  0..1 (Standard 0,5; bei klar 0)
     * @param {number} [temp]  Temperatur in °C (−10..35), sonst unverändert
     * @returns {boolean} geändert
     */
    setWeather(S, kind, intensity, temp) {
      if (!PS.Packs || !PS.Packs.has(PS.Env.WRITER)) return false;
      if (KINDS.indexOf(kind) < 0) return false;
      let v = typeof intensity === 'number' && isFinite(intensity) ? intensity : 0.5;
      v = kind === 'klar' ? 0 : Math.max(0, Math.min(1, v));
      const prev = PS.Env.weather(S);
      const t = typeof temp === 'number' && isFinite(temp) ? Math.max(-10, Math.min(35, temp)) : PS.Env.temp(S);
      if (prev === kind && PS.Env.intensity(S) === v && PS.Env.temp(S) === t) return false;
      ensure(S);
      S.env.weather = kind;
      S.env.intensity = v;
      S.env.temp = t;
      PS.emit('weatherChange', { S, weather: kind, prev, intensity: v });
      return true;
    },
  };
})(globalThis.PS = globalThis.PS || {});
