// Puppenstube – Dienste für System-Packs (02 §4.22): PS.Wallet, PS.Feelings, PS.Skills. Fundament
// (nach R3 eingefroren).
//
// Verbraucher rufen immer den Dienst auf, nie das System-Pack direkt. Ohne Anbieter gelten neutrale
// Standardwerte: alles gratis, keine Gefühle außer der Kern-Stimmung, kein Können. Genau ein Pack darf
// einen Dienst übernehmen: def.provides = { wallet | feelings | skills: impl } (PS.Packs prüft das).
// Der Dienst ruft impl.<funktion> geschützt auf; fehlt sie, wirft sie (dann zählt der Fehler für das Pack)
// oder liefert sie undefined, gilt der neutrale Wert. Ein Pack in Quarantäne ist kein Anbieter mehr.
//
// Wallet: Liefert der Anbieter enabled(S) = false („Geld aus“ im Elternmenü), sind canPay, pay, earn und
// wish neutral. price liest catalog.price, value items.wert (durch den Filter itemValue).
// Skills.practice sendet immer das Ereignis 'practice', mit und ohne Anbieter.
(function (PS) {
  'use strict';

  const isInt0 = (n) => Number.isInteger(n) && n >= 0;

  // Anbieter-Funktion geschützt aufrufen; undefined → neutral
  function via(service, fn, args, neutral) {
    const p = PS.Packs.provider(service);
    const f = p && p.impl[fn];
    if (typeof f === 'function') {
      let r;
      try { r = f.apply(p.impl, args); } catch (err) { r = PS.Packs.fail(p.id, err, 'provides.' + service + '.' + fn); }
      if (r !== undefined) return r;
    }
    return neutral.apply(null, args);
  }

  // ---------------------------------------------------------------------------
  // Geld (Anbieter: Pack geld). Nie negativ, nie Schulden; ohne Anbieter ist alles gratis.
  const typeDef = (typeId) => (PS.R.types[typeId] || (PS.TYPES && PS.TYPES[typeId])) || null;
  const Wallet = {
    /** Geld eingeschaltet? @returns {boolean} */
    enabled: (S) => !!PS.Packs.provider('wallet') && via('wallet', 'enabled', [S], () => true) !== false,
    /** Münzen im Sparschwein (ganze Zahl ≥ 0) */
    balance: (S) => (Wallet.enabled(S) ? via('wallet', 'balance', [S], () => 0) : 0),
    /** reicht es? */
    canPay: (S, n) => (Wallet.enabled(S) ? via('wallet', 'canPay', [S, n], () => true) : true),
    /** bezahlen; false = reicht nicht (dann nichts abgebucht). @param {{why?: string}} [opts] */
    pay: (S, n, opts) => (Wallet.enabled(S) ? via('wallet', 'pay', [S, n, opts], () => true) : true),
    /** verdienen. @param {{at?: object, why?: string}} [opts] */
    earn(S, n, opts) { if (Wallet.enabled(S)) via('wallet', 'earn', [S, n, opts], () => undefined); },
    /** Preis eines Typs in Münzen (catalog.price, sonst 0) */
    price: (typeId) => via('wallet', 'price', [typeId], () => {
      const t = typeDef(typeId);
      return t && t.catalog && isInt0(t.catalog.price) ? t.catalog.price : 0;
    }),
    /** Wert eines Hand-Dings in Münzen (items.wert durch den Filter itemValue) */
    value: (S, itemId, c) => via('wallet', 'value', [S, itemId, c], () => {
      const it = PS.R.items[itemId];
      const v = it && isInt0(it.wert) ? it.wert : 0;
      return Math.max(0, Math.round(PS.filter('itemValue', v, { S, c, item: itemId })));
    }),
    /** Wunsch auf den Wunschzettel. @param {{type?: string, item?: string}} what */
    wish(S, what) { if (Wallet.enabled(S)) via('wallet', 'wish', [S, what], () => undefined); },
    /**
     * Sanft bezahlen (Kern-Wunsch K18): zahlen, wenn es reicht, sonst ist es geschenkt; nie negativ, nie ein Nein.
     * Geld aus oder Preis 0: 'gratis'. @param {{why?: string}} [opts]
     * @returns {'gratis'|'bezahlt'|'geschenkt'}
     */
    sanft(S, n, opts) {
      const preis = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
      if (!Wallet.enabled(S) || preis === 0) return 'gratis';
      if (Wallet.canPay(S, preis) && Wallet.pay(S, preis, opts) === true) return 'bezahlt';
      return 'geschenkt';
    },
  };

  // ---------------------------------------------------------------------------
  // Gefühle (Anbieter: Pack gefuehle). Ohne Anbieter: keine Anlässe, aktuell = Kern-Stimmung.
  const Feelings = {
    /** Anlass melden, z. B. ('verspielt', { staerke: 2, quelle: 'planschbecken' }). Ohne Anbieter: nichts. */
    cause(S, c, art, opts) { via('feelings', 'cause', [S, c, art, opts], () => undefined); },
    /** aktuelles Gefühl: { art, icon } oder null */
    current: (S, c) => via('feelings', 'current', [S, c], () => ({ art: PS.Sim.mood(c), icon: null })),
  };

  // ---------------------------------------------------------------------------
  // Können und Eigenschaften (Anbieter: Pack charakter). Ohne Anbieter: Stufe 0, keine Eigenschaft.
  const Skills = {
    /** Stufe 0..5 */
    level: (S, c, skill) => via('skills', 'level', [S, c, skill], () => 0),
    /** Eigenschaft vorhanden? */
    has: (S, c, trait) => via('skills', 'has', [S, c, trait], () => false),
    /** Übung gutschreiben; sendet immer 'practice' { S, c, skill, seconds } */
    practice(S, c, skill, sek) {
      via('skills', 'practice', [S, c, skill, sek], () => undefined);
      PS.emit('practice', { S, c, skill, seconds: sek });
    },
  };

  PS.Wallet = Wallet;
  PS.Feelings = Feelings;
  PS.Skills = Skills;
})(globalThis.PS = globalThis.PS || {});
