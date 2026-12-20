// Pack „Bücherei & Museum“ (Welle 4, neuer Ort, Ordner-Pack). Eigener Entwurf nach 01 §1/§2 (wie spielplatz, kita).
//   00-pack.js  Bilder-Szenen, Bilderblasen, Leihbuch, Aktionen, Posen, Töne, Partikel, Symbole, Hooks, Spielstand
//   10-ort.js   Ort 'buecherei' (560 px): Gebäude im Schnitt, links Lesesaal, rechts durch den Torbogen das Museum
//   20-bibliothek.js, 30-museum.js  Dinge mit Zeichnung, Antippen, Benutzen und Aufstellung
//
// ENTWURF: Ein stiller, gemütlicher Ort zum Anschauen und Staunen. Bilderbücher ohne Buchstaben, Vorlesen auf dem
// Kissenberg, Puppentheater; nebenan ein kleines Museum mit freundlichem Dino, Muschel, Kristallen und Globus.
// Hin über Ortsleiste/Landkarte, den Wegweiser aus der Kiste (Garten) oder von selbst (Ausflug, Kern-Schalter).
// Ding (B×H): Tippen ohne Figur / mit Figur (Bedürfnis, Können)
//   regal 30×34: ein Buch hüpft heraus, große Bilderblase, jedes Mal ein anderes Bild / anschauen (S, lernen)
//   kissen 34×12: Kissen hüpfen / zuhören, mit Vorleser ×1,6 (S, lernen)
//   sessel 20×20: Buch klappt / vorlesen, Geschichte in 4 Bildern über dem Kopf (S); Zuhörer bekommen Herzen
//   teppich 40×3: Sterne funkeln / sitzen, zuschauen (S)
//   buehne 30×32: Vorhang auf, Igel und Hase verbeugen sich / Puppenspiel (S)
//   theke 26×16: Herzchen-Stempel / Leihbuch als Hand-Ding (S); Figur mit Buch darauf ziehen: zurückgeben
//   lampe 10×30: Licht (light: room) · tuer 14×30: geht auf / Portal nach Hause
//   gemaelde 22×18, Wand 30: Motiv bewegt sich kurz (6 Motive, o.state.variant) / betrachten (S, malen)
//   muschel 20×18: Meeresrauschen / ans Ohr halten (S, lernen) · kristalle 18×22: Glitzern / staunen (S, lernen)
//   dino 64×44: lächelndes Langhals-Skelett wackelt mit Hals und Schwanz / staunen, 2 Plätze (S, lernen)
//   globus 16×22: dreht schneller / drehen (S, lernen) · ausgrabung 30×8: nächster Fund / buddeln (S, lernen)
//   planeten 30×14 (Decke): schaukeln · bank 26×10: wackelt / ausruhen (E)
//   zu Hause: kiste 16×12 (Bilderblase / anschauen), bilderbuch 8×5 (Ding → Leihbuch), wegweiser 12×26 (Portal)
// Katalog: Sessel, Teppich, Kissen, Lampe, Bühne, Bank und Wegweiser sind ausgeblendet (Dubletten, Abstimmung 14).
// Leihbuch 'buecherei:buch' (itemData { folge, tag }): mitnehmen, zu Hause anschauen, im Bett vor dem Einschlafen
// anschauen (objectUseStart am Bett), ab dem nächsten Spieltag von selbst zurück. Nichts geht verloren.
// 14 Bild-Szenen (Sonne, Boot, Fisch, Regenbogen, Rakete, Mond, Katze, Haus, Ballon, Zug, Dino, Schneemann,
// Blumen, Igel), 4 Geschichten zu je 4 Bildern. Keine Buchstaben, keine Ziffern, nichts Unheimliches, keine Waffen.
// Aktionen: hingehen (Ausflug; Kinder nie allein; bei Regen lieber), vorlesen (abends oder in der Bücherei; im Rad nur
// in der Bücherei oder mit Leihbuch; ein Kind mit 3 Lern-Sternen liest Kleinkindern vor), zurueckgeben. Heim geht es
// mit kern:heimweg (nachts oder bei Hunger, die Kleinen gehen mit).
//
// Bietet: Ereignisse 'buecherei:ausgeliehen' {S, c, folge, inHand}, 'buecherei:vorgelesen' {S, c, o, hoerer},
//         'buecherei:fund' {S, c, o, fund}. api: ORT, BUCH, BILDER, GESCHICHTEN, bild, blase, zeigeBild,
//         naechstesBuch, naechsteGeschichte, ausleihen, zurueckgeben, vorleserAktiv, globusSchwung, daten.
// Nutzt: PS.Loc (excursionOk), PS.Sim (travel, travelGroup, walkTo, busy, give, take, puff, sfx, say, isVisible),
//        PS.Cal, PS.Env.weather, PS.Life (stage, metrics, bump), PS.Skills (level, practice), PS.Feelings;
//        Ereignisse dayStart, nightStart, objectUseStart, objectAdded, locationEnter; Posen-fx mit noObj (busy).
// Optional: charakter, gefuehle, geld, miteinander, wetter – nur über Kern-Dienste und Daten (ring, catalog.price).
// Kern-Wünsche: keine blockierenden. Offen: Bilderblasen hängen an Laufzeitfeldern (o.state._bildAb, c._bb) und
//        einem Render-Hook; ein Kern-Weg „Bildblase über Ding/Figur“ würde das vereinheitlichen. Beim Vorlesen und
//        beim Anschauen des Leihbuchs (busy) liest der Hook die Geschichte aus c.busy, ohne Laufzeitfeld.
// HD (plan/04 H2 Teil 2): alle 19 Typen mit sprite (20-bibliothek.js, 30-museum.js), Ort mit backdropSprite und
//        Nacht-Fensterteilen (10-ort.js); hier Bilder und Bilderblase (buecherei:bild.<n>.<k>, buecherei:blase[.spitze]),
//        Posen-Overlays (pose.<pose>.over[.<n>]), Leihbuch (item.buecherei:buch), Partikel (p.buecherei:*), Symbole
//        (icon.buecherei:*) und der Lampenschirm im Nachtleuchten. Jede alte Zeichnung bleibt bis H3 als Rückfall.
(function (PS) {
  'use strict';
  const U = PS.U, C = PS.C;
  const ID = 'buecherei', ORT = 'buecherei';
  const N = (k) => ID + ':' + k;

  const BUCH = N('buch');
  const SND = {
    seite: N('book_page'), stempel: N('book_stamp'), meer: N('shell_sea'), kristall: N('crystal_ting'),
    dino: N('dino_bones'), globus: N('globe_spin'), puppe: N('puppet_boing'), bild: N('museum_chime'),
    geschichte: N('story_chime'),
  };
  const POSE = {
    lesen: N('lesen'), lesenSitzen: N('lesen_sitzen'), zuhoeren: N('zuhoeren'), vorlesen: N('vorlesen'),
    vorlesenStehen: N('vorlesen_stehen'), puppenspiel: N('puppenspiel'), staunen: N('staunen'), lauschen: N('lauschen'),
    drehen: N('drehen'), ausleihen: N('ausleihen'), anschauen: N('anschauen'),
  };
  const TYP = {
    regal: N('regal'), kissen: N('kissen'), sessel: N('sessel'), teppich: N('teppich'), buehne: N('buehne'),
    theke: N('theke'), lampe: N('lampe'), tuer: N('tuer'), kiste: N('kiste'), bilderbuch: N('bilderbuch'),
    wegweiser: N('wegweiser'), gemaelde: N('gemaelde'), muschel: N('muschel'), kristalle: N('kristalle'),
    dino: N('dino'), globus: N('globus'), ausgrabung: N('ausgrabung'), planeten: N('planeten'), bank: N('bank'),
  };
  const P_SEITE = N('seite'), P_WELLE = N('welle'), P_GLITZER = N('glitzer');
  const HINGEHEN = N('hingehen'), VORLESEN = N('vorlesen'), ZURUECK = N('zurueckgeben');

  const TUNE = { ausflugScore: 18, vorlesenScore: 34, zurueckScore: 42, vorlesenDauer: 11 };
  const SEITE = 2.6;          // Sekunden je Bild einer Geschichte
  const BILD_DAUER = 3.4;     // so lange bleibt eine Bilderblase nach dem Antippen
  const MAX_BLASEN = 4;

  const ALLE = ['kleinkind', 'kind', 'teen', 'erwachsen', 'senior'];
  const KLEIN = { baby: 1, kleinkind: 1, kind: 1 };
  const ERW = { erwachsen: 1, senior: 1 };
  const stufe = (c) => PS.Life.stage(c);
  const locOf = (e) => (e && e.loc) || PS.Loc.home;
  const imOrt = (e) => locOf(e) === ORT;
  const sfx = (name, opts) => PS.Sim.sfx(name, opts);
  const sichtbar = (S, e) => PS.Sim.isVisible(S, locOf(e));
  const mehr = (c, need, n) => { if (c.needs && typeof c.needs[need] === 'number') c.needs[need] = Math.min(100, c.needs[need] + n); };

  function rechteck(o) {
    const r = PS.Loc.of(o).objRect(o);
    if (r.cx == null) r.cx = r.x + r.w / 2;
    return r;
  }
  function puff(S, e, kind, x, y, n, opts) { if (sichtbar(S, e)) PS.Sim.puff(S, locOf(e), kind, x, y, n, opts); }
  // ohne Allokation (Zeichnen, tickSlow)
  function objById(S, id) {
    const list = S.objects;
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function nutzer(S, o) {
    const list = S.chars;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.mode === 'use' && c.use && c.use.objId === o.id) return c;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Bilder-Szenen 24×16 (keine Buchstaben, keine Ziffern). t = S.time für kleine Bewegungen (≤ 2 Hz).
  const HIMMEL = '#c9ecff', NACHT = C.glassNight, MEER = '#7fc8f0', MEER_D = U.mix('#7fc8f0', C.blue, 0.45);
  const MEER_H = '#cfefff', GRAS = C.grass, GRAS_D = C.grassDark, SAND = '#f5dc9b', SONNE = C.yellow;
  const HELL = '#fff3b0', WEISS = C.white, ORANGE_D = U.mix(C.orange, C.ink, 0.25), WAND = '#ffe9d0';
  const SCHNEE_H = '#dceaf7', HERBST = '#f6e7c8', STACHEL = U.mix(C.brown, C.ink, 0.35), GESICHT = '#e8c9a0';
  const RB = [C.red, C.orange, C.yellow, C.green, C.blue, C.purple];
  const tick2 = (t, f) => Math.floor(t * f) % 2;

  const BILDER = [
    // 0 Sonne über Hügeln mit Blumen
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 11, 24, 5, GRAS); R(x + 1, y + 9, 9, 2, GRAS); R(x + 3, y + 8, 5, 1, GRAS);
      R(x + 16, y + 2, 5, 5, SONNE); P(x + 17, y + 3, HELL);
      if (tick2(t, 2)) { P(x + 18, y, SONNE); P(x + 18, y + 8, SONNE); P(x + 14, y + 4, SONNE); P(x + 22, y + 4, SONNE); }
      else { P(x + 15, y + 1, SONNE); P(x + 21, y + 1, SONNE); P(x + 15, y + 7, SONNE); P(x + 21, y + 7, SONNE); }
      P(x + 4, y + 12, C.pink); P(x + 8, y + 13, C.red); P(x + 12, y + 12, C.purple); P(x + 19, y + 13, WEISS);
    },
    // 1 Segelboot auf Wellen
    function (R, P, x, y, t) {
      R(x, y, 24, 10, HIMMEL); R(x, y + 10, 24, 6, MEER); R(x, y + 14, 24, 2, MEER_D);
      const w = Math.floor(t * 2) % 6;
      for (let i = 0; i < 4; i++) R(x + ((i * 6 + w) % 22), y + 11, 2, 1, MEER_H);
      const b = tick2(t, 1.5);
      R(x + 6, y + 9 + b, 11, 2, C.brown); R(x + 7, y + 11 + b, 9, 1, C.woodDark);
      R(x + 11, y + 2 + b, 1, 7, C.woodDark); R(x + 12, y + 3 + b, 4, 5, WEISS); R(x + 8, y + 5 + b, 3, 3, C.red);
      P(x + 11, y + 1 + b, C.red); R(x + 2, y + 2, 3, 3, SONNE);
    },
    // 2 Fisch unter Wasser mit Bläschen
    function (R, P, x, y, t) {
      R(x, y, 24, 16, MEER); R(x, y + 14, 24, 2, SAND); R(x + 2, y + 8, 1, 6, GRAS_D); R(x + 3, y + 10, 1, 4, GRAS);
      R(x + 21, y + 9, 1, 5, GRAS_D);
      const s = tick2(t, 2);
      R(x + 8, y + 6 + s, 8, 4, C.orange); R(x + 9, y + 5 + s, 5, 1, C.orange); R(x + 16, y + 5 + s, 2, 6, ORANGE_D);
      R(x + 12, y + 6 + s, 1, 4, WEISS); P(x + 9, y + 7 + s, C.ink);
      const by = Math.floor(t * 4) % 6;
      P(x + 6, y + 6 - by, MEER_H); P(x + 5, y + 9 - by, MEER_H);
    },
    // 3 Regenbogen mit Wolken
    function (R, P, x, y) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 14, 24, 2, GRAS);
      for (let k = 0; k < 6; k++) {
        R(x + 2 + k, y + 3 + k, 20 - 2 * k, 1, RB[k]);
        R(x + 2 + k, y + 4 + k, 1, 10 - k, RB[k]); R(x + 21 - k, y + 4 + k, 1, 10 - k, RB[k]);
      }
      R(x, y + 12, 6, 2, WEISS); R(x + 1, y + 11, 3, 1, WEISS); R(x + 18, y + 12, 6, 2, WEISS); R(x + 20, y + 11, 3, 1, WEISS);
    },
    // 4 Rakete im Sternenhimmel
    function (R, P, x, y, t) {
      R(x, y, 24, 16, NACHT);
      const k = tick2(t, 1.5);
      P(x + 3, y + 3, k ? HELL : WEISS); P(x + 19, y + 2, k ? WEISS : HELL); P(x + 6, y + 11, WEISS); P(x + 20, y + 12, HELL);
      P(x + 2, y + 8, WEISS);
      const b = tick2(t, 2);
      R(x + 10, y + 4 - b, 5, 8, WEISS); R(x + 11, y + 2 - b, 3, 2, C.red); P(x + 12, y + 1 - b, C.red);
      P(x + 12, y + 6 - b, C.blue); R(x + 9, y + 9 - b, 1, 3, C.red); R(x + 15, y + 9 - b, 1, 3, C.red);
      R(x + 11, y + 12 - b, 3, 1 + b, C.orange); P(x + 12, y + 13, SONNE);
    },
    // 5 Mond, Sterne, Häuschen mit Licht
    function (R, P, x, y, t) {
      R(x, y, 24, 16, NACHT); R(x + 3, y + 2, 5, 5, HELL); R(x + 5, y + 2, 3, 3, NACHT); P(x + 7, y + 5, NACHT);
      const k = tick2(t, 1);
      P(x + 11, y + 2, WEISS); P(x + 17, y + 4, k ? HELL : WEISS); P(x + 21, y + 1, WEISS); P(x + 10, y + 6, k ? WEISS : HELL);
      R(x + 13, y + 9, 8, 6, C.wallOut); R(x + 12, y + 7, 10, 2, C.roof); R(x + 14, y + 6, 6, 1, C.roof);
      R(x + 15, y + 11, 2, 2, C.lightWarm); R(x, y + 15, 24, 1, GRAS_D);
    },
    // 6 Katze mit Wollknäuel
    function (R, P, x, y, t) {
      R(x, y, 24, 16, WAND); R(x, y + 13, 24, 3, C.woodLight);
      const s = tick2(t, 1.5);
      R(x + 4, y + 8, 9, 5, C.orange); R(x + 12, y + 5, 5, 5, C.orange); P(x + 12, y + 4, C.orange); P(x + 16, y + 4, C.orange);
      P(x + 13, y + 7, C.ink); P(x + 15, y + 7, C.ink); P(x + 14, y + 8, C.pink);
      R(x + 2, y + 5 + s, 2, 4, C.orange); R(x + 5, y + 10, 2, 1, ORANGE_D);
      R(x + 18, y + 9 - s, 4, 4, C.blue); P(x + 19, y + 10 - s, MEER_H); R(x + 17, y + 13, 3, 1, C.blue);
    },
    // 7 Haus mit Baum und Sonne
    function (R, P, x, y) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 14, 24, 2, GRAS);
      R(x + 4, y + 7, 10, 7, C.wallOut); R(x + 3, y + 5, 12, 2, C.roof); R(x + 5, y + 3, 8, 2, C.roof); R(x + 7, y + 2, 4, 1, C.roof);
      R(x + 8, y + 10, 2, 4, C.woodDark); R(x + 5, y + 9, 2, 2, C.glass); R(x + 11, y + 9, 2, 2, C.glass);
      R(x + 18, y + 9, 2, 5, C.brown); R(x + 15, y + 4, 8, 6, C.green); R(x + 16, y + 3, 6, 1, C.green);
      P(x + 17, y + 6, C.red); R(x + 1, y + 1, 2, 2, SONNE);
    },
    // 8 Heißluftballon zwischen Wolken
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HIMMEL); R(x + 1, y + 11, 6, 2, WEISS); R(x + 2, y + 10, 3, 1, WEISS); R(x + 17, y + 4, 6, 2, WEISS);
      const b = tick2(t, 1);
      R(x + 9, y + 1 + b, 6, 1, C.red); R(x + 8, y + 2 + b, 2, 5, C.red); R(x + 10, y + 2 + b, 2, 5, C.yellow);
      R(x + 12, y + 2 + b, 2, 5, C.red); R(x + 14, y + 2 + b, 2, 5, C.yellow); R(x + 9, y + 7 + b, 6, 1, C.red);
      R(x + 10, y + 8 + b, 4, 1, C.yellow); P(x + 10, y + 9 + b, C.woodDark); P(x + 13, y + 9 + b, C.woodDark);
      R(x + 10, y + 10 + b, 4, 2, C.brown);
    },
    // 9 Zug mit Wagen und Dampfwölkchen
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 13, 24, 3, GRAS); R(x, y + 13, 24, 1, C.greyDark);
      R(x + 13, y + 7, 8, 5, C.red); R(x + 17, y + 4, 4, 3, C.red); P(x + 18, y + 5, C.glass); R(x + 14, y + 5, 2, 2, C.greyDark);
      R(x + 3, y + 8, 8, 4, C.blue); R(x + 11, y + 10, 2, 1, C.greyDark);
      P(x + 5, y + 12, C.ink); P(x + 9, y + 12, C.ink); P(x + 15, y + 12, C.ink); P(x + 19, y + 12, C.ink);
      const k = Math.floor(t * 2) % 3;
      R(x + 14 - k, y + 3 - k, 2 + k, 2, WEISS); P(x + 11 - k, y + 1, WEISS);
    },
    // 10 freundlicher Dino auf der Wiese
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 14, 24, 2, GRAS);
      const n = tick2(t, 1);
      R(x + 6, y + 8, 9, 5, C.green); R(x + 13, y + 4 + n, 2, 5 - n, C.green); R(x + 13, y + 2 + n, 5, 3, C.green);
      P(x + 15, y + 3 + n, C.ink); P(x + 17, y + 4 + n, C.ink); R(x + 7, y + 13, 2, 1, C.green); R(x + 12, y + 13, 2, 1, C.green);
      R(x + 2, y + 9, 4, 2, C.green); P(x + 1, y + 10, C.green); P(x + 8, y + 9, GRAS_D); P(x + 11, y + 10, GRAS_D);
      R(x + 20, y + 9, 1, 5, C.brown); R(x + 18, y + 7, 5, 2, GRAS_D);
    },
    // 11 Schneemann mit Flocken
    function (R, P, x, y, t) {
      R(x, y, 24, 16, SCHNEE_H); R(x, y + 12, 24, 4, WEISS);
      R(x + 8, y + 8, 7, 6, WEISS); R(x + 9, y + 4, 5, 4, WEISS); R(x + 9, y + 2, 5, 2, C.inkSoft);
      P(x + 10, y + 5, C.ink); P(x + 12, y + 5, C.ink); P(x + 14, y + 6, C.orange); R(x + 9, y + 8, 5, 1, C.red);
      P(x + 11, y + 10, C.inkSoft);
      const f = Math.floor(t * 3) % 8;
      P(x + 3, y + 1 + f, WEISS); P(x + 19, y + (f + 4) % 8 + 1, WEISS); P(x + 21, y + (f + 2) % 8 + 2, WEISS);
    },
    // 12 Blumen mit Schmetterling
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HIMMEL); R(x, y + 13, 24, 3, GRAS);
      R(x + 4, y + 8, 1, 5, GRAS_D); R(x + 3, y + 6, 3, 3, C.pink); P(x + 4, y + 7, SONNE);
      R(x + 10, y + 9, 1, 4, GRAS_D); R(x + 9, y + 7, 3, 3, C.yellow); P(x + 10, y + 8, C.orange);
      R(x + 17, y + 8, 1, 5, GRAS_D); R(x + 16, y + 6, 3, 3, C.purple); P(x + 17, y + 7, SONNE);
      const f = tick2(t, 2), bx = x + 12 + Math.floor(t) % 4;
      R(bx, y + 2 + f, 2, 2 - f, C.blue); R(bx + 3, y + 2 + f, 2, 2 - f, C.blue); R(bx + 2, y + 2, 1, 3, C.ink);
    },
    // 13 Igel mit Apfel im Herbstlaub
    function (R, P, x, y, t) {
      R(x, y, 24, 16, HERBST); R(x, y + 14, 24, 2, C.woodLight); P(x + 3, y + 3, C.orange); P(x + 20, y + 5, C.red);
      P(x + 15, y + 2, C.orange);
      const s = tick2(t, 1);
      R(x + 6 + s, y + 9, 10, 5, C.brown); R(x + 7 + s, y + 8, 8, 1, STACHEL);
      P(x + 7 + s, y + 9, STACHEL); P(x + 10 + s, y + 10, STACHEL); P(x + 13 + s, y + 9, STACHEL);
      R(x + 16 + s, y + 11, 3, 3, GESICHT); P(x + 19 + s, y + 12, C.ink); P(x + 17 + s, y + 11, C.ink);
      R(x + 9 + s, y + 5, 3, 3, C.red); P(x + 10 + s, y + 4, C.green);
    },
  ];
  // Geschichten zum Vorlesen: je 4 Bilder (Meerfahrt, Ballonreise zum Mond, Tiere im Garten, Dino-Ausflug)
  const GESCHICHTEN = [[7, 1, 2, 3], [8, 4, 5, 7], [6, 13, 12, 0], [10, 9, 11, 7]];

  // HD-Bilder (plan/04 §5): Frame zeichnen, wenn er da ist (sonst false → alte Zeichnung als Rückfall bis H3)
  const bildDa = (name) => !!PS.Sprites && PS.Sprites.drawable(name);
  const sprite = (A, name, x, y, flip, anchor) => bildDa(name) && A.spr(name, x, y, flip, anchor);
  const animName = (tag, t) => (PS.Sprites ? PS.Sprites.anim(tag, t) : tag + '.0');

  /** Bild n (0…13) mit Ecke links oben bei (x, y) zeichnen, 24×16 Pixel (HD: Frame buecherei:bild.<n>.<k>). */
  function bild(A, x, y, n, t) {
    const i = ((n | 0) % BILDER.length + BILDER.length) % BILDER.length;
    if (sprite(A, animName(N('bild.' + i), t || 0), x, y, false, 'oben')) return;
    BILDER[i](A.R, A.P, x, y, t || 0);
  }

  /**
   * Große Bilderblase: cremefarben mit Umriss und Schwänzchen, darin Bild n. Spitze bei (cx, y), bleibt im Bild.
   * alter < 0,15 s: springt 2 px auf. HD: Frames buecherei:blase (oben links) und buecherei:blase.spitze (Pivot = Spitze).
   */
  function blase(A, S, view, cx, y, n, alter) {
    const R = A.R, P = A.P;
    const camX = view && typeof view.camX === 'number' ? Math.round(view.camX) : 0;
    const vw = view && typeof view.viewW === 'number' ? view.viewW : PS.WORLD_W;
    let bx = Math.round(cx) - 14;
    if (bx > camX + vw - 30) bx = camX + vw - 30;
    if (bx < camX + 2) bx = camX + 2;
    const by = Math.round(y) - 23 + (alter < 0.15 ? 2 : 0);
    const tx = U.clamp(Math.round(cx), bx + 4, bx + 23);
    if (bildDa(N('blase')) && bildDa(N('blase.spitze'))) {
      A.spr(N('blase'), bx, by, false, 'oben');
      bild(A, bx + 2, by + 2, n, S.time);
      A.spr(N('blase.spitze'), tx + 0.5, by + 22);
      return;
    }
    R(bx, by, 28, 20, C.ink);
    R(bx + 1, by + 1, 26, 18, WEISS);
    bild(A, bx + 2, by + 2, n, S.time);
    R(tx - 1, by + 19, 3, 1, WEISS); P(tx - 2, by + 19, C.ink); P(tx + 2, by + 19, C.ink);
    P(tx, by + 20, WEISS); P(tx - 1, by + 20, C.ink); P(tx + 1, by + 20, C.ink); P(tx, by + 21, C.ink);
  }

  // ---------------------------------------------------------------------------
  // Pack-Daten (S.ext.buecherei). sanitize ist auch der Initialisierer.
  function sanitize(d) {
    d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const int = (v, max) => (typeof v === 'number' && isFinite(v) ? U.clamp(Math.floor(v), 0, max) : 0);
    return {
      buch: int(d.buch, BILDER.length - 1), geschichte: int(d.geschichte, GESCHICHTEN.length - 1),
      ausgeliehen: int(d.ausgeliehen, 1e6), zurueck: int(d.zurueck, 1e6), vorgelesen: int(d.vorgelesen, 1e6),
      funde: int(d.funde, 1e6), gemaelde: int(d.gemaelde, 5),
      ...(d.vitrine ? { vitrine: int(d.vitrine, 15) } : {}),
    };
  }
  // Der Kern legt S.ext[ID] über save.sanitize an
  const daten = (S) => S.ext[ID] || (S.ext[ID] = sanitize(undefined));

  function naechstesBuch(S) {
    const d = daten(S), n = d.buch % BILDER.length;
    d.buch = (n + 1) % BILDER.length;
    return n;
  }
  function naechsteGeschichte(S) {
    const d = daten(S), n = d.geschichte % GESCHICHTEN.length;
    d.geschichte = (n + 1) % GESCHICHTEN.length;
    return n;
  }

  /** Bilderblase über einem Ding zeigen (Regal, Kiste, Bilderbuch): Bild n für BILD_DAUER Sekunden. */
  function zeigeBild(S, o, n) {
    const s = o.state;
    s._bild = ((n | 0) % BILDER.length + BILDER.length) % BILDER.length;
    s._bildAb = S.time;
    if (sichtbar(S, o)) {
      const r = rechteck(o);
      sfx(SND.seite, { pitch: U.rand(0.92, 1.08) });
      puff(S, o, P_SEITE, r.cx, r.y + 2, 2, { spread: 4, vy: -22, life: 1 });
    }
    return s._bild;
  }

  // Leihbuch: itemData { folge, tag }. Klappt das Geben nicht (Hand voll und der Ort voll), schaut die Figur
  // das Buch gleich an der Theke an (Blase, Spaß). Es geht nie etwas verloren.
  function ausleihen(S, c, o) {
    const d = daten(S);
    const folge = naechsteGeschichte(S);
    d.ausgeliehen = Math.min(1e6, d.ausgeliehen + 1);
    let inHand;
    if (c.item === BUCH) { c.itemData = { folge, tag: S.day || 0 }; inHand = true; }   // tauschen statt stapeln
    else inHand = PS.Sim.give(S, c, BUCH, { data: { folge, tag: S.day || 0 } }) === true;
    if (!inHand) {
      c._bb = { ab: S.time, dauer: 4 * SEITE, folge, bild: 0 };
      mehr(c, 'fun', 6);
    }
    if (o) o.state._stempelAb = S.time;
    if (sichtbar(S, c)) {
      sfx(SND.stempel);
      PS.Sim.puff(S, locOf(c), 'sparkle', c.x, c.y - 22, 5, { spread: 6 });
    }
    PS.Feelings.cause(S, c, 'gluecklich', { staerke: 1, quelle: ID });
    PS.emit(N('ausgeliehen'), { S, c, folge, inHand });
    return inHand;
  }

  /** Leihbuch zurückgeben (Theke). @returns {boolean} es war ein Leihbuch in der Hand */
  function zurueckgeben(S, c, o) {
    if (!c || c.item !== BUCH) return false;
    const t = PS.Sim.take(S, c);
    if (!t) return false;
    const d = daten(S);
    d.zurueck = Math.min(1e6, d.zurueck + 1);
    if (o) o.state._stempelAb = S.time;
    if (sichtbar(S, c)) {
      sfx(SND.stempel, { pitch: 1.1 });
      PS.Sim.puff(S, locOf(c), 'heart', c.x, c.y - 24, 2, { vy: -14 });
      PS.Sim.puff(S, locOf(c), 'sparkle', c.x + 8, c.y - 14, 4, { spread: 5 });
    }
    PS.Feelings.cause(S, c, 'zufrieden', { staerke: 1, quelle: ID });
    return true;
  }

  // Liest jemand im Sessel vor (in der Nähe von o, gleicher Ort)?
  function vorleserAktiv(S, o) {
    const list = S.chars, wo = locOf(o);
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.mode !== 'use' || !c.use || locOf(c) !== wo || Math.abs(c.x - o.x) > 120) continue;
      const x = objById(S, c.use.objId);
      if (x && (x.type === TYP.sessel || x.type === TYP.buehne)) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Ausflug: wer geht mit? Kinder nie allein; niemand Kleines bleibt ohne Erwachsenen zurück. Ids oder null.
  function ausflugGruppe(S, c) {
    const wo = locOf(c), st = stufe(c);
    if (st === 'baby') return null;
    const frei = (x) => x.mode === 'idle' && !(x.cmdT < 8);
    const hier = S.chars.filter((x) => x !== c && locOf(x) === wo);
    const ids = [c.id];
    if (KLEIN[st]) {
      const g = hier.find((x) => ERW[stufe(x)] && frei(x));
      if (!g) return null;
      ids.push(g.id);
    } else if (ERW[st]) {
      for (const x of hier) if (ids.length < 3 && (stufe(x) === 'kind' || stufe(x) === 'kleinkind') && frei(x)) ids.push(x.id);
    }
    const bleiben = hier.filter((x) => ids.indexOf(x.id) < 0);
    if (bleiben.some((x) => KLEIN[stufe(x)]) && !bleiben.some((x) => ERW[stufe(x)])) return null;
    return ids;
  }

  // Wer liest wem vor? [leser, hoerer] oder null. Größere lesen Kindern vor; ein Kind mit 3 Lern-Sternen
  // (charakter) liest einem Kleinkind vor.
  function paar(S, a, b) {
    for (const [l, h] of [[a, b], [b, a]]) {
      if (!l || !h || l === h) continue;
      const sl = stufe(l), sh = stufe(h);
      if ((ERW[sl] || sl === 'teen') && (sh === 'kind' || sh === 'kleinkind')) return [l, h];
      if (sl === 'kind' && sh === 'kleinkind' && PS.Skills.level(S, l, 'lernen') >= 3) return [l, h];
    }
    return null;
  }

  const actions = {
    // Von selbst in die Bücherei, tagsüber; bei Regen und Schnee lieber als sonst. Schalter „Figuren machen allein
    // Ausflüge“, Ausflugs-Takt und „kein Kind allein zu Hause“ setzt der Kern durch; plan fragt dieselbe Regel
    // (PS.Loc.excursionOk), sonst lehnt travel ab und die Figur winkt umsonst.
    [HINGEHEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 1200,
      plan(S, c, ctx) {
        if (imOrt(c) || ctx.phase !== 'tag' || c.needs.fun > 75 || c.needs.hunger < 30 || c.needs.energy < 30) return null;
        const ids = ausflugGruppe(S, c);
        if (!ids || !PS.Loc.excursionOk(S, ids.map((id) => PS.Sim.findChar(S, id)), ORT)) return null;
        const w = PS.Env.weather(S), drinnen = w === 'regen' || w === 'schnee' ? 1.6 : 1;
        return { score: (TUNE.ausflugScore + (75 - c.needs.fun) * 0.25) * drinnen, target: ids };
      },
      run(S, c, plan) {
        const ids = Array.isArray(plan.target) && plan.target.length ? plan.target : [c.id];
        const ok = ids.length > 1 ? PS.Sim.travelGroup(S, ids, ORT, {}) : PS.Sim.Cmd.travel(S, c, ORT, {});
        if (ok) PS.Sim.say(c, 'excited', 2);
        return !!ok;
      },
    },
    // Vorlesen: abends (Gute-Nacht-Geschichte) oder tagsüber in der Bücherei; im Rad nur dort oder mit Leihbuch
    [VORLESEN]: {
      band: 'wunsch', stages: ['kind', 'teen', 'erwachsen', 'senior'], cooldown: 300,
      ring: {
        icon: N('buch'), on: 'char', minHerzen: 0,
        when(S, a, b) { return !!paar(S, a, b) && (imOrt(a) || a.item === BUCH || b.item === BUCH); },
      },
      plan(S, c, ctx) {
        const abend = ctx.phase === 'abend', hier = imOrt(c) && (ctx.phase === 'tag' || ctx.phase === 'morgen');
        if (!abend && !hier) return null;
        let best = null, bd = 160;
        for (const b of ctx.chars) {
          if (b === c || b.mode !== 'idle' || b.level !== c.level || !(b.cmdT >= 8)) continue;
          const p = paar(S, c, b);
          if (!p || p[0] !== c) continue;
          const d = Math.abs(b.x - c.x);
          if (d < bd) { bd = d; best = b; }
        }
        return best ? { score: abend ? TUNE.vorlesenScore : TUNE.vorlesenScore * 0.7, target: best.id } : null;
      },
      run(S, c, plan) {
        const b = PS.Sim.findChar(S, plan.target);
        const p = paar(S, c, b);
        if (!p) return false;
        const l = p[0], h = p[1];
        const x = h.x + (l.x <= h.x ? -10 : 10);
        const ok = PS.Sim.walkTo(S, l, { loc: locOf(h), level: h.level, x }, { action: VORLESEN, partner: h.id, fromUser: !!plan.fromUser });
        if (ok) PS.Sim.say(l, 'happy', 2);
        return !!ok;
      },
      arrive(S, c, goal) {
        const h = goal && goal.partner ? PS.Sim.findChar(S, goal.partner) : null;
        if (!h || locOf(h) !== locOf(c) || h.level !== c.level || Math.abs(h.x - c.x) > 40) return;
        if (!goal.fromUser && h.mode !== 'idle') return;
        const folge = naechsteGeschichte(S), dur = TUNE.vorlesenDauer;
        c.dir = h.x >= c.x ? 1 : -1;
        h.dir = -c.dir;
        PS.Sim.busy(S, c, { dur, pose: POSE.vorlesenStehen, action: VORLESEN, data: { rolle: 'leser', partner: h.id, folge } });
        PS.Sim.busy(S, h, { dur, pose: POSE.zuhoeren, action: VORLESEN, data: { rolle: 'hoerer', partner: c.id } });
        if (sichtbar(S, c)) sfx(SND.geschichte, { volume: 0.7 });
      },
      done(S, c, data, interrupted) {
        if (interrupted || !data) return;
        mehr(c, 'fun', 10);
        const p = data.partner ? PS.Sim.findChar(S, data.partner) : null;
        if (data.rolle === 'hoerer') {
          PS.Skills.practice(S, c, 'lernen', TUNE.vorlesenDauer);
          PS.Feelings.cause(S, c, 'gluecklich', { staerke: 2, quelle: ID });
          puff(S, c, 'heart', c.x, c.y - 24, 2, { vy: -14 });
        } else {
          if (p) PS.Life.bump(S, c, p, 3);
          PS.Feelings.cause(S, c, 'zufrieden', { staerke: 2, quelle: ID });
          const d = daten(S);
          d.vorgelesen = Math.min(1e6, d.vorgelesen + 1);
          PS.emit(N('vorgelesen'), { S, c, o: null, hoerer: p ? [p.id] : [] });
        }
      },
    },
    // Leihbuch zurückbringen: ab dem nächsten Spieltag, wenn die Figur in der Bücherei ist
    [ZURUECK]: {
      band: 'routine', stages: ALLE, cooldown: 120,
      plan(S, c, ctx) {
        if (c.item !== BUCH || !imOrt(c)) return null;
        const dat = c.itemData, tag = dat && typeof dat.tag === 'number' ? dat.tag : 0;
        if (!((S.day || 0) > tag)) return null;
        let theke = null;
        for (const o of ctx.objects) if (o.type === TYP.theke && !o.held) { theke = o; break; }
        return theke ? { score: TUNE.zurueckScore, target: theke.id } : null;
      },
      run(S, c, plan) {
        const o = PS.Sim.findObj(S, plan.target);
        return !!o && !!PS.Sim.walkTo(S, c, o, { action: ZURUECK, obj: o.id });
      },
      arrive(S, c, goal) { PS.Sim.busy(S, c, { dur: 1.4, pose: POSE.ausleihen, action: ZURUECK, data: { obj: goal.obj } }); },
      done(S, c, data, interrupted) {
        if (interrupted) return;
        zurueckgeben(S, c, data && data.obj ? PS.Sim.findObj(S, data.obj) : null);
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Posen (02 §4.5). Bücher als Overlay; Bilderblasen zeichnet der Render-Hook. fx mit noObj läuft auch im busy
  // ohne Objekt (Vorlesen, Zuhören, Leihbuch anschauen), dann o = null.
  const BUCH_ROT = C.red, BUCH_ROT_D = U.mix(C.red, C.ink, 0.3), SEITE_LINIE = C.greyLight;
  const MUSCHEL = '#f6c3c8', MUSCHEL_D = U.mix('#f6c3c8', C.ink, 0.25);
  const beat = (t, f) => Math.floor(t * f) % 2;
  // offenes Buch vor dem Bauch (lesen) bzw. hochgehalten (vorlesen); hebt alle SEITE Sekunden eine Seite
  function offenesBuch(x, y, t, gross) {
    const A = PS.Art, R = A.R, P = A.P;
    const w = gross ? 11 : 9, h = gross ? 6 : 5, hx = x - Math.floor(w / 2);
    R(hx, y, w, h, BUCH_ROT);
    R(hx + 1, y, Math.floor(w / 2) - 1, h - 1, WEISS);
    R(hx + Math.floor(w / 2) + 1, y, Math.floor(w / 2) - 1, h - 1, WEISS);
    P(hx + 2, y + 2, C.blue); P(hx + w - 3, y + 1, C.green);
    if (gross && (t % SEITE) < 0.35) R(hx + Math.floor(w / 2) + 1, y - 2, 3, 2, WEISS);
    R(hx + Math.floor(w / 2), y + h - 1, 1, 1, BUCH_ROT_D);
  }
  // Pose-Overlay als Bild (plan/04 §6.2 Ebene 11): pose.<pose>.over (klein, Pivot = Buchmitte oben) bzw.
  // pose.<pose>.over.<0|1> (groß, .1 = die Seite hebt sich in den ersten 0,35 s je SEITE); sonst wie bisher
  function buchOverlay(pose, gross) {
    const klein = 'pose.' + pose + '.over', flach = klein + '.0', hoch = klein + '.1';
    if (gross) {
      return function (S, c, F) {
        if (!sprite(PS.Art, (F.t % SEITE) < 0.35 ? hoch : flach, F.x, F.bodyTop - 3)) offenesBuch(F.x, F.bodyTop - 3, F.t, true);
      };
    }
    return function (S, c, F) { if (!sprite(PS.Art, klein, F.x, F.bodyTop + 1)) offenesBuch(F.x, F.bodyTop + 1, F.t, false); };
  }

  const poses = {
    [POSE.lesen]: {
      face: 'happy',
      overlay: buchOverlay(POSE.lesen, false),
      fx: { every: 3.2, run(S, c, o) {
        sfx(SND.seite, { volume: 0.45, pitch: U.rand(0.92, 1.08) });
        if (o) puff(S, c, P_SEITE, c.x, c.y - 16, 1, { vy: -16, life: 0.9 });
      } },
    },
    [POSE.zuhoeren]: {
      sitting: true, face: 'happy',
      bob(t) { return Math.round(Math.sin(t * 2) * 0.6); },
      fx: { every: 3, noObj: true, run(S, c) {
        if (U.chance(0.3)) puff(S, c, U.chance(0.5) ? 'heart' : 'star', c.x, c.y - 20, 1, { vy: -12 });
        else if (U.chance(0.2)) sfx('giggle', { volume: 0.4, pitch: U.rand(0.95, 1.1) });
      } },
    },
    [POSE.vorlesen]: {
      sitting: true, face: 'happy',
      arms() { return [1, 1]; },
      overlay: buchOverlay(POSE.vorlesen, true),
      fx: { every: SEITE, noObj: true, run(S, c) {
        sfx(SND.seite, { volume: 0.5, pitch: U.rand(0.92, 1.08) });
        PS.Sim.say(c, U.chance(0.5) ? 'happy' : 'neutral', U.randi(2, 3));
      } },
    },
    [POSE.puppenspiel]: {
      behind: true, face: 'happy',
      arms(t) { return [beat(t, 2), 1 - beat(t, 2)]; },
      fx: { every: 1.6, run(S, c, o) {
        if (U.chance(0.5)) sfx(SND.puppe, { volume: 0.5, pitch: U.rand(0.9, 1.15) });
        else sfx('giggle', { volume: 0.4 });
        if (o) { const r = rechteck(o); puff(S, o, 'heart', r.cx, r.y + 6, 1, { vy: -14 }); }
      } },
    },
    [POSE.staunen]: {
      face: 'wow',
      bob(t) { return -Math.round(Math.abs(Math.sin(t * 1.5))); },
      fx: { every: 2.6, run(S, c) {
        if (U.chance(0.35)) { PS.Sim.say(c, 'excited', 1); puff(S, c, 'star', c.x, c.y - 26, 1, { vy: -12 }); }
      } },
    },
    [POSE.lauschen]: {
      face: 'happy',
      arms() { return [0, 1]; },
      overlay(S, c, F) {
        const A = PS.Art;
        if (sprite(A, 'pose.' + POSE.lauschen + '.over', F.handR.x, F.headTop + 3)) return;
        A.R(F.handR.x - 1, F.headTop + 3, 3, 4, MUSCHEL); A.P(F.handR.x, F.headTop + 4, MUSCHEL_D);
      },
      fx: { every: 2.2, run(S, c) {
        sfx(SND.meer, { volume: 0.55 });
        puff(S, c, P_WELLE, c.x + 4, c.y - 22, 2, { spread: 3, vy: -10, life: 1.2 });
      } },
    },
    [POSE.drehen]: {
      face: 'happy',
      arms(t) { return [beat(t, 2), 1 - beat(t, 2)]; },
      fx: { every: 1.2, run(S, c, o) {
        const api = PS.Packs.api(ID);
        if (o && api && api.globusSchwung) api.globusSchwung(S, o, 0.6);
      } },
    },
    [POSE.ausleihen]: { arms() { return [0, 1]; } },
    [POSE.anschauen]: {
      face: 'happy',
      overlay: buchOverlay(POSE.anschauen, false),
      fx: { every: 3, noObj: true, run() { sfx(SND.seite, { volume: 0.45 }); } },
    },
  };
  poses[POSE.lesenSitzen] = Object.assign({}, poses[POSE.lesen], { sitting: true, overlay: buchOverlay(POSE.lesenSitzen, false) });
  poses[POSE.vorlesenStehen] = Object.assign({}, poses[POSE.vorlesen], { sitting: false, overlay: buchOverlay(POSE.vorlesenStehen, true) });

  // ---------------------------------------------------------------------------
  // Leihbuch als Hand-Ding (an F.handR, höchstens 12 Rechtecke). HD: item.buecherei:buch, Pivot = Handpunkt; das
  // Figuren-System (hd/figuren) nimmt sprite selbst, bis dahin zeichnet draw das Bild (gespiegelt bei dir < 0)
  const ITEM_BUCH = 'item.' + BUCH;
  const items = {
    [BUCH]: {
      sprite: ITEM_BUCH,
      draw(x, y, dir) {
        const A = PS.Art;
        if (sprite(A, ITEM_BUCH, x, y, dir < 0)) return;
        x = Math.round(x); y = Math.round(y);
        A.R(x - 2, y - 4, 5, 4, BUCH_ROT); A.R(x - 1, y - 1, 4, 1, WEISS); A.P(x, y - 3, SONNE); A.P(x - 2, y - 4, BUCH_ROT_D);
      },
      use: { ads: { fun: 10 }, dur: 4 * SEITE, pose: POSE.anschauen, consume: false },
      skill: 'lernen', wert: 0, objType: TYP.bilderbuch, stages: ALLE,
    },
  };

  // ---------------------------------------------------------------------------
  // Töne (Spitzen nach 03 §4.2: Hintergrund ≤ 0,15, Klick ≤ 0,25, Aktion ≤ 0,30)
  const sounds = {
    // Umblättern: kurzes Rascheln, das nach oben wischt
    [SND.seite](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 1700 * p], [0.13, 2900 * p]], q: 1.2, a: 0.01, h: 0.04, r: 0.1, v: 0.3 * v });
    },
    // Stempel: weiches Tock und ein kleines Klick
    [SND.stempel](A, c, d, t, p, v) {
      A.T(c, d, t, { w: 'triangle', f: 220 * p, f2: 140 * p, gl: 0.06, a: 0.003, r: 0.09, v: 0.3 * v });
      return A.N(c, d, t + 0.01, { ft: 'bandpass', f: 1200 * p, q: 2, a: 0.003, r: 0.05, v: 0.22 * v });
    },
    // Meeresrauschen in der Muschel: schwillt an und ab
    [SND.meer](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'lowpass', fc: [[0, 450 * p], [0.7, 900 * p], [1.5, 420 * p]], q: 0.8, a: 0.6, h: 0.2, r: 0.8, v: 0.32 * v });
    },
    // drei helle Glöckchen aus der C-Dur-Pentatonik (E, G, C)
    [SND.kristall](A, c, d, t, p, v) {
      const bell = (s, f) => { A.T(c, d, s, { f: f * 2.01, a: 0.003, r: 0.2, v: 0.03 * v }); return A.T(c, d, s, { f, a: 0.003, r: 0.45, v: 0.12 * v }); };
      bell(t, 1319 * p); bell(t + 0.09, 1568 * p);
      return bell(t + 0.18, 2093 * p);
    },
    // Knochen-Xylofon: vier hölzerne Töne aufwärts (C, D, E, G)
    [SND.dino](A, c, d, t, p, v) {
      const f = [523, 587, 659, 784];
      let e = t;
      for (let i = 0; i < 4; i++) e = A.T(c, d, t + i * 0.08, { w: 'triangle', f: f[i] * p, a: 0.002, r: 0.14, v: 0.24 * v, lp: 2400 });
      return e;
    },
    // Globus: Surren beim Drehen
    [SND.globus](A, c, d, t, p, v) {
      return A.N(c, d, t, { ft: 'bandpass', fc: [[0, 700 * p], [0.5, 1100 * p], [0.9, 600 * p]], q: 3, a: 0.08, h: 0.3, r: 0.4, v: 0.4 * v, trem: [12, 0.4] });
    },
    // Handpuppe: lustiges Boing nach oben
    [SND.puppe](A, c, d, t, p, v) {
      return A.T(c, d, t, { f: 300 * p, f2: 700 * p, gl: 0.16, a: 0.004, h: 0.02, r: 0.18, v: 0.24 * v, vib: [18, 20 * p] });
    },
    // Museum: zwei weiche Töne (G, C)
    [SND.bild](A, c, d, t, p, v) {
      A.T(c, d, t, { f: 784 * p, a: 0.01, r: 0.5, v: 0.1 * v });
      return A.T(c, d, t + 0.16, { f: 1047 * p, a: 0.01, r: 0.6, v: 0.09 * v });
    },
    // Spieluhr-Motiv zum Anfang einer Geschichte (C E G A G)
    [SND.geschichte](A, c, d, t, p, v) {
      const f = [523, 659, 784, 880, 784];
      let e = t;
      for (let i = 0; i < 5; i++) e = A.T(c, d, t + i * 0.15, { f: f[i] * p, a: 0.004, r: 0.35, v: 0.1 * v });
      return e;
    },
  };
  const ambients = {
    [N('lesesaal')]: { day: [[SND.seite, 2], ['bird', 1]], night: [['cricket', 1]], gap: [7, 16] },
  };

  // ---------------------------------------------------------------------------
  // Partikel (≤ 3 Rechtecke) und Symbole (7×7). HD (plan/04 §5.7): Seite und Welle als Frame-Name (der Kern zeichnet
  // p.<name> mittig auf Halbpixel), Glitzer wählt die Farbe nach p.seed (p.buecherei:glitzer.0–3, kein frameTag).
  // Die Symbole buecherei:buch/dino zeichnet A.icon als icon.<name>, sobald es den Frame gibt; rows/pal = Rückfall.
  const GLITZER = [C.pink, C.teal, C.purple, '#fff3b0'];
  const particles = {
    [P_SEITE]: 'p.' + P_SEITE,
    [P_WELLE]: 'p.' + P_WELLE,
    [P_GLITZER](A, p, x, y) {
      const k = Math.floor(p.seed * 4) % 4;
      if (sprite(A, 'p.' + P_GLITZER + '.' + k, Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, false, 'mitte')) return;
      const col = GLITZER[k];
      A.P(x, y, WEISS); A.R(x - 1, y + 1, 3, 1, col); A.P(x, y - 1, col);
    },
  };
  const BUCH_ICON = {
    rows: ['.......', 'rr...rr', 'rwwrwwr', 'rwbrgwr', 'rwwrwwr', 'rrrrrrr', '.......'],
    pal: { r: C.red, w: '#fff3b0', b: C.blue, g: C.green },
  };
  const icons = {
    [N('buch')]: BUCH_ICON,
    [N('dino')]: {
      rows: ['....ww.', '....wkw', '....w..', '.www.w.', 'wwwwww.', 'w.w.w..', '.......'],
      pal: { w: '#e9dfc4', k: C.ink },
    },
  };

  // ---------------------------------------------------------------------------
  // Render-Hooks: Bilderblasen (nach der Nacht, wie Gedankenblasen) und Leuchten im Dunkeln
  const OBJ_BLASE = {};       // Typen, die nach dem Antippen eine Blase zeigen
  for (const k of ['regal', 'kiste', 'bilderbuch', 'sessel']) OBJ_BLASE[TYP[k]] = 1;
  const NUTZ_BLASE = {};      // 1 = Bilderbuch (Bild wechselt), 2 = Geschichte (Vorlesesessel)
  NUTZ_BLASE[TYP.regal] = 1; NUTZ_BLASE[TYP.kiste] = 1; NUTZ_BLASE[TYP.sessel] = 2;

  // Geschichte, die eine Figur im busy zeigt: Vorlesen (data.folge) oder Leihbuch anschauen (itemData.folge); sonst -1
  function busyFolge(c) {
    const b = c.busy;
    if (!b) return -1;
    if (b.pose === POSE.vorlesenStehen) return b.data && typeof b.data.folge === 'number' ? b.data.folge : -1;
    if (b.pose !== POSE.anschauen) return -1;
    const dat = c.itemData;
    return dat && typeof dat.folge === 'number' ? dat.folge : 0;
  }

  // über dem Kopf; liegt oder badet die Figur (Pose mit box), über deren Trefferfläche
  function kopfY(c) {
    const m = PS.Sim.metricsOf(c), d = PS.Sim.poseDef(PS.Sim.poseName(c));
    return d.box ? d.box(c, m).y0 - 2 : c.y - m.h - 2;
  }

  function blasen(A, S, view) {
    const here = (view && view.loc) || PS.Loc.home;
    let n = 0;
    const objs = S.objects;
    for (let i = 0; i < objs.length && n < MAX_BLASEN; i++) {
      const o = objs[i], s = o.state;
      if (!s || typeof s._bildAb !== 'number' || !OBJ_BLASE[o.type] || o.held) continue;
      const alter = S.time - s._bildAb;
      if (alter < 0 || alter > (o.type === TYP.sessel ? 4 * SEITE : BILD_DAUER) || locOf(o) !== here) continue;
      const r = PS.Loc.of(o).objRect(o);
      if (o.type === TYP.sessel) {
        const folge = GESCHICHTEN[s._folge | 0];
        if (folge && alter < 4 * SEITE) blase(A, S, view, r.x + r.w / 2, r.y - 7, folge[Math.floor(alter / SEITE)], alter);
      } else blase(A, S, view, r.x + r.w / 2, r.y - 1, s._bild | 0, alter);
      n++;
    }
    const list = S.chars;
    for (let i = 0; i < list.length && n < MAX_BLASEN; i++) {
      const c = list[i];
      if (locOf(c) !== here || c.mode === 'held' || c.mode === 'travel') continue;
      const bb = c._bb;
      if (bb && typeof bb.ab === 'number' && S.time >= bb.ab && S.time - bb.ab <= bb.dauer) {
        const alter = S.time - bb.ab;
        const g = GESCHICHTEN[(bb.folge | 0) % GESCHICHTEN.length];
        const nr = bb.folge >= 0 ? g[Math.floor(alter / SEITE) % g.length] : bb.bild | 0;
        blase(A, S, view, c.x, kopfY(c), nr, alter);
        n++;
        continue;
      }
      if (c.mode === 'busy') {
        const f = busyFolge(c), t = c.busy && typeof c.busy.t === 'number' ? c.busy.t : 0;
        if (f < 0) continue;
        const g = GESCHICHTEN[(f | 0) % GESCHICHTEN.length];
        blase(A, S, view, c.x, kopfY(c), g[Math.min(g.length - 1, Math.floor(t / SEITE))], t);
        n++;
        continue;
      }
      if (c.mode !== 'use' || !c.use) continue;
      const o = objById(S, c.use.objId);
      const art = o ? NUTZ_BLASE[o.type] : 0;
      if (!art) continue;
      const t = typeof c.use.t === 'number' ? c.use.t : 0;
      let nr;
      if (art === 2) {
        const g = GESCHICHTEN[(o.state._folge | 0) % GESCHICHTEN.length];
        nr = g[Math.floor(t / SEITE) % g.length];
      } else {
        nr = ((o.state._bild | 0) + Math.floor(t / 3.2)) % BILDER.length;
      }
      blase(A, S, view, c.x, kopfY(c), nr, t);
      n++;
    }
  }

  // Leselampen und Kristalle leuchten nachts (selbstleuchtend, 03 §1.8)
  const LICHT = C.lightWarm, GLUEH = '#fff3b0', KRISTALL_GLUEH = ['#f7c6f0', '#b9f2ea', '#d8c6fa'];
  const LAMPE_AN = TYP.lampe + '.an';
  function leuchten(A, S, view) {
    const dl = PS.Cal.daylight(S);
    if (dl >= 0.9) return;
    const dark = 1 - dl, g = A.g(), here = (view && view.loc) || PS.Loc.home;
    const objs = S.objects;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if (o.held || locOf(o) !== here) continue;
      if (o.type === TYP.lampe && o.state.on) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        // Lichtkegel wird nach unten breiter, unten ein warmer Fleck auf dem Boden
        g.globalAlpha = 0.13 * dark;
        for (let k = 0; k < 4; k++) A.R(x - 1 - k * 2, y + 6 + k * 6, 12 + k * 4, 6, LICHT);
        g.globalAlpha = 0.3 * dark;
        A.R(x - 9, y + 29, 28, 2, LICHT);
        g.globalAlpha = 1;
        // HD: der leuchtende Schirm (obere 7 logische px von buecherei:lampe.an) bleibt hell über der Nacht
        if (bildDa(LAMPE_AN)) PS.Sprites.part(g, LAMPE_AN, 0, 0, 20, 14, r.x, r.y, 10, 7);
        else A.R(x + 1, y + 2, 8, 4, GLUEH);
      } else if (o.type === TYP.kristalle) {
        const r = PS.Loc.of(o).objRect(o), x = Math.round(r.x), y = Math.round(r.y);
        g.globalAlpha = 0.5 * dark;
        A.R(x + 3, y + 6, 2, 8, KRISTALL_GLUEH[0]); A.R(x + 8, y + 2, 2, 12, KRISTALL_GLUEH[1]); A.R(x + 13, y + 7, 2, 7, KRISTALL_GLUEH[2]);
        g.globalAlpha = 1;
      }
    }
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // Gemälde: jedes bekommt ein eigenes Motiv (o.state.variant, gespeichert), nie per Zufall
  function gemaeldeVarianten(S) {
    const d = daten(S);
    for (const o of S.objects) {
      if (o.type !== TYP.gemaelde) continue;
      const v = o.state.variant;
      if (typeof v === 'number' && v >= 0 && v < 6) continue;
      o.state.variant = d.gemaelde % 6;
      d.gemaelde = (d.gemaelde + 1) % 6;
    }
  }
  const istBett = (o) => {
    const t = PS.R.types[o.type], pose = t && t.use && t.use.pose;
    return !!(pose && PS.Sim.poseDef(pose).sleep) || !!(t && t.tags && t.tags.indexOf('bett') >= 0);
  };

  // ---------------------------------------------------------------------------
  PS.Packs.register({
    id: ID, version: 1, coreApi: 2, title: 'Bücherei & Museum', canDisable: true,
    // HD (plan/04 §9.2 Punkt 14): Frames, die nur Code erreicht (overlay, Render-Haken, Album); '*' = Präfix
    extraFrames: ['buecherei:bild', 'buecherei:blase'],
    requires: ['grundhaus'], optional: ['charakter', 'gefuehle', 'geld', 'miteinander', 'wetter'],

    items, actions, poses, sounds, ambients, particles, icons,

    render: [
      { id: N('blasen'), z: PS.Z.BUBBLES, loc: null, draw: blasen },
      { id: N('leuchten'), z: PS.Z.NIGHT + 5, loc: null, draw: leuchten },
    ],

    on: {
      // Leselampen in der Bücherei gehen abends an und morgens aus (das Kind schaltet jederzeit selbst)
      nightStart(e) { for (const o of e.S.objects) if (o.type === TYP.lampe && imOrt(o)) o.state.on = true; },
      dayStart(e) { for (const o of e.S.objects) if (o.type === TYP.lampe && imOrt(o)) o.state.on = false; },
      // Im Bett mit Leihbuch: vor dem Einschlafen noch die Geschichte anschauen
      objectUseStart(e) {
        const c = e.c, o = e.o;
        if (!c || !o || c.item !== BUCH || !istBett(o)) return;
        const dat = c.itemData, folge = dat && typeof dat.folge === 'number' ? dat.folge % GESCHICHTEN.length : 0;
        c._bb = { ab: e.S.time, dauer: 4 * SEITE, folge, bild: 0 };
        mehr(c, 'fun', 6);
        PS.Skills.practice(e.S, c, 'lernen', 8);
        PS.Feelings.cause(e.S, c, 'zufrieden', { staerke: 1, quelle: ID });
        if (sichtbar(e.S, c)) sfx(SND.geschichte, { volume: 0.5 });
      },
      // Gemälde aus der Kiste bekommen ein eigenes Motiv
      objectAdded(e) { if (e.o && e.o.type === TYP.gemaelde) gemaeldeVarianten(e.S); },
      // Ankunft in der Bücherei: leise Freude
      locationEnter(e) {
        const c = e.e;
        if (e.to !== ORT || !c || !c.needs) return;
        PS.Feelings.cause(e.S, c, 'aufgeregt', { staerke: 1, quelle: ID });
        if (PS.Sim.isVisible(e.S, ORT)) PS.Sim.puff(e.S, ORT, 'sparkle', c.x, c.y - 22, 3, { spread: 5 });
      },
    },

    newGame(S) { daten(S); gemaeldeVarianten(S); },
    added(S) { gemaeldeVarianten(S); },
    loaded(S) { gemaeldeVarianten(S); },

    // 1× je Spielsekunde: abgelaufene Blasen-Marken aufräumen
    tickSlow(S) {
      for (const c of S.chars) if (c._bb && !(S.time - c._bb.ab <= c._bb.dauer + 1)) c._bb = null;
    },

    save: { sanitize(d) { return sanitize(d); } },

    api: {
      ORT, BUCH, TYP, POSE, SND, BILDER: BILDER.length, GESCHICHTEN, SEITE, BILD_DAUER,
      bild, blase, zeigeBild, naechstesBuch, naechsteGeschichte, ausleihen, zurueckgeben, vorleserAktiv,
      ausflugGruppe, paar, daten, nutzer, rechteck, puffAn: puff,
    },
    tune: TUNE,
  });
})(globalThis.PS = globalThis.PS || {});
