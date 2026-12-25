// The public home of the app: the same pages and the same API as server.js, on Cloudflare at /play/.
import { DurableObject } from 'cloudflare:workers';
import { handle } from '../lib/api.js';
import { OverBudget } from '../lib/budget.js';
import { Sarvam } from '../lib/sarvam.js';
import { VOICES } from '../public/js/lines.js';

/** What one visitor may ask for in a day. Generous for a person, dull for a script. */
const PER_DAY = { interview: 8, match: 6, verdict: 6, hear: 60, referee: 60 };
const today = () => new Date().toISOString().slice(0, 10);

/** One ledger for the whole site. Spending is written down before each call leaves, so the cap is hard. */
export class Ledger extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS spend (day TEXT, product TEXT, credits REAL, PRIMARY KEY (day, product)); CREATE TABLE IF NOT EXISTS visits (day TEXT, who TEXT, kind TEXT, n INTEGER, PRIMARY KEY (day, who, kind))');
  }
  #sum(where = '', ...a) { return this.sql.exec(`SELECT COALESCE(SUM(credits), 0) AS s FROM spend ${where}`, ...a).one().s; }
  #add(product, credits) { this.sql.exec('INSERT INTO spend VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET credits = credits + excluded.credits', today(), product, credits); }
  reserve(product, cost, cap, dayCap) {
    if (!(cost >= 0) || this.#sum() + cost > cap || this.#sum('WHERE day = ?', today()) + cost > dayCap) return null;
    this.#add(product, cost); return { product, cost };
  }
  settle(ticket, actual) { this.#add(ticket.product, Math.max(0, actual) - ticket.cost); }
  allow(who, kind) {
    this.sql.exec('DELETE FROM visits WHERE day <> ?', today());
    return this.sql.exec('INSERT INTO visits VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1 RETURNING n', today(), who, kind).one().n <= (PER_DAY[kind] ?? 0);
  }
  status() { return { spent: +this.#sum().toFixed(2), by: Object.fromEntries(this.sql.exec('SELECT product, SUM(credits) AS c FROM spend GROUP BY product').toArray().map((r) => [r.product, +r.c.toFixed(3)])) }; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/play') return Response.redirect(`${url.origin}/play/${url.search}`, 301);
    if (!url.pathname.startsWith('/play/')) return new Response('Not found', { status: 404 });
    if (!url.pathname.startsWith('/play/api/')) { url.pathname = url.pathname.slice(5); return env.ASSETS.fetch(new Request(url, request)); }

    const ledger = env.LEDGER.get(env.LEDGER.idFromName('site')), cap = Number(env.CREDIT_CAP), dayCap = Number(env.DAY_CAP);
    const budget = {
      async reserve(product, cost) { const t = await ledger.reserve(product, cost, cap, dayCap); if (!t) throw new OverBudget('The credits set aside for this site are used up for now'); return t; },
      settle: (ticket, actual) => ledger.settle(ticket, actual),
    };
    const sarvam = new Sarvam(env.SARVAM_API_KEY, budget);
    return handle(request, {
      sarvam, hasKey: !!env.SARVAM_API_KEY,
      status: async () => ({ ...await ledger.status(), cap }),
      voice: (lang, who, text) => { const v = VOICES[lang][who]; return sarvam.speak({ text, lang: v.code, speaker: v.speaker, pace: v.pace }); },
      allow: async (kind) => {
        const raw = new TextEncoder().encode(`${today()}|${request.headers.get('cf-connecting-ip')}`); // stored only as a hash that changes daily
        return ledger.allow(Buffer.from(await crypto.subtle.digest('SHA-256', raw)).toString('hex').slice(0, 20), kind);
      },
    });
  },
};
