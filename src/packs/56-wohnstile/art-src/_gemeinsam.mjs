// Gemeinsames für die Wohnstile-Skripte. Blatt = SheetBuilder, der Frame-Namen mit Doppelpunkt annimmt
// (plan/04 §2.3: <typeId> samt Präfix, „Doppelpunkte im Frame-Namen sind erlaubt“; NAME_RE in sheet.mjs
// lässt sie noch nicht zu, Kern-Wunsch). Ohne Doppelpunkt verhält es sich genau wie SheetBuilder.
import { SheetBuilder } from '../../../../tools/pixel/sheet.mjs';

const NAME = /^[A-Za-z0-9_:-]+(\.[A-Za-z0-9_:-]+)*$/;
const ERSATZ = (n) => n.replace(/:/g, '__');

export class Blatt extends SheetBuilder {
  add(name, sprite, opts = {}) {
    if (!NAME.test(name)) throw new Error(`Frame-Name "${name}" ungültig`);
    if (this.items.some((i) => i.name === name)) throw new Error(`Frame "${name}" doppelt`);
    const tag = opts.tag || null;
    if (tag) {
      const last = this.items[this.items.length - 1];
      if (this.items.some((i) => i.tag === tag) && (!last || last.tag !== tag)) throw new Error(`Tag "${tag}" nicht am Stück`);
    }
    super.add(ERSATZ(name), sprite, Object.assign({}, opts, { tag: tag && ERSATZ(tag) }));
    const it = this.items[this.items.length - 1];
    it.name = name;
    it.tag = tag;
    return this;
  }
}
