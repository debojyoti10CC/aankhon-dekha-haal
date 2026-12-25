import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** Pay-as-you-go prices, in credits (1 credit = 1 rupee). */
export const PRICE = {
  ttsPerChar: 2 / 1000,        // Bulbul v4 Flash
  sttPerSecond: 0.49 / 60,     // Saaras v4
  llmInPerToken: 10 / 1e6,     // Sarvam 105B
  llmOutPerToken: 25 / 1e6,
  prismPerToken: 4 / 1e6,
};

export class OverBudget extends Error {}

/**
 * Hard spending cap. The cost of a call is reserved and saved to disk *before*
 * the call goes out, so a crash or a burst of requests cannot overshoot the cap.
 */
export class Budget {
  constructor(file, cap) {
    this.file = file;
    this.cap = cap;
    this.#load();
  }
  /** Read before every change, so the app and the voice recorder can run together and share one total. */
  #load() {
    const { file } = this;
    this.state ??= { spent: 0, by: {} };
    let raw = null;
    try { raw = readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (raw !== null) {
      const saved = JSON.parse(raw); // a damaged ledger must stop the app, not reset spend to zero
      if (!Number.isFinite(saved.spent)) throw new Error(`Damaged credit ledger: ${file}`);
      this.state = saved;
    }
  }
  get spent() { return this.state.spent; }
  get left() { return Math.max(0, this.cap - this.state.spent); }

  reserve(product, cost) {
    if (!Number.isFinite(cost) || cost < 0) throw new Error('Bad cost');
    this.#load();
    if (this.state.spent + cost > this.cap) {
      throw new OverBudget(`Credit cap reached: ${this.spent.toFixed(2)} of ${this.cap} used`);
    }
    this.#add(product, cost);
    return { product, cost };
  }
  /** Replace a reservation with the real cost once it is known. */
  settle(ticket, actual) { this.#load(); this.#add(ticket.product, Math.max(0, actual) - ticket.cost); }

  #add(product, delta) {
    this.state.spent = Math.max(0, this.state.spent + delta);
    this.state.by[product] = Math.max(0, (this.state.by[product] || 0) + delta);
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file + `.${process.pid}.tmp`, JSON.stringify(this.state, null, 2));
    renameSync(this.file + `.${process.pid}.tmp`, this.file);
  }
}
