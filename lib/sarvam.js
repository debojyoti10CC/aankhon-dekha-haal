import { PRICE } from './budget.js';

const API = 'https://api.sarvam.ai';

export class SarvamError extends Error {
  constructor(status, detail) { super(`Sarvam ${status}: ${detail}`); this.status = status; }
}

export class Sarvam {
  constructor(key, budget, fetchFn = fetch) { this.key = key; this.budget = budget; this.fetch = fetchFn; }

  async #post(path, { json, form, timeout = 15000 }) {
    const headers = { 'api-subscription-key': this.key };
    if (json) headers['Content-Type'] = 'application/json';
    const res = await this.fetch(API + path, {
      method: 'POST', headers, body: json ? JSON.stringify(json) : form, signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) throw new SarvamError(res.status, (await res.text()).slice(0, 300));
    return res.json();
  }

  /** Run a paid call; refund the reservation only if Sarvam rejected the request. */
  async #paid(product, estimate, run, actual) {
    const ticket = this.budget.reserve(product, estimate);
    try {
      const out = await run();
      if (actual) this.budget.settle(ticket, actual(out) ?? estimate);
      return out;
    } catch (e) {
      if (e instanceof SarvamError && e.status < 500) this.budget.settle(ticket, 0);
      throw e;
    }
  }

  /** Bulbul v4 Flash. Returns an mp3 Buffer. */
  async speak({ text, lang, speaker, pace = 1.1 }) {
    const out = await this.#paid('Bulbul v4 Flash', [...text].length * PRICE.ttsPerChar, () =>
      this.#post('/text-to-speech', { json: {
        text, language_code: lang, speaker, model: 'bulbul:v4-flash', pace, temperature: 0.8,
        output_audio_codec: 'mp3', speech_sample_rate: 24000, enable_preprocessing: true,
      } }));
    return Buffer.from(out.audios.join(''), 'base64');
  }

  /** Saaras v4 on a 16 kHz mono 16-bit WAV. */
  async hear(wav, lang) {
    const seconds = Math.max(1, (wav.length - 44) / 32000);
    const form = new FormData();
    form.append('file', new Blob([wav], { type: 'audio/wav' }), 'mic.wav');
    form.append('model', 'saaras:v4');
    form.append('mode', 'codemix');
    form.append('language_code', lang);
    form.append('keyterms', JSON.stringify(lang === 'hi-IN'
      ? ['बस', 'नहीं हो रहा', 'दर्द', 'चोट', 'थक गया'] : ['stop', 'pain', 'hurt', 'I give up', 'tired']));
    const out = await this.#paid('Saaras v4', seconds * PRICE.sttPerSecond, () =>
      this.#post('/speech-to-text', { form, timeout: 8000 }));
    return (out.transcript || '').trim();
  }

  /** Sarvam 105B, JSON answer. */
  async write(system, user, schema) {
    const estimate = (system.length + user.length) * PRICE.llmInPerToken + 900 * PRICE.llmOutPerToken;
    const out = await this.#paid('Sarvam 105B', estimate, () =>
      this.#post('/v1/chat/completions', { json: {
        model: 'sarvam-105b-conversations', temperature: 0.9, max_tokens: 900,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        response_format: { type: 'json_schema', json_schema: { name: 'commentary', schema } },
      } }), (o) => o.usage && o.usage.prompt_tokens * PRICE.llmInPerToken + o.usage.completion_tokens * PRICE.llmOutPerToken);
    const body = out.choices?.[0]?.message?.content || '';
    return JSON.parse(body.slice(body.indexOf('{'), body.lastIndexOf('}') + 1));
  }

  /** Sarvam Prism: is the player hurt, stopping, or just making excuses? */
  async judge(said) {
    const out = await this.#paid('Sarvam Prism', 1500 * PRICE.prismPerToken, () =>
      this.#post('/v2/systemone', { timeout: 6000, json: {
        model: 'sarvam-prism',
        state: { situation: 'A person is doing push-ups and a microphone heard them speak.', said },
        questions: {
          hurt: { type: 'noul', instructions: 'Does the person say they are in pain, injured, dizzy or unwell?' },
          kind: { type: 'choice', instructions: 'What is the person doing?', criteria: {
            stop: 'Clearly asking to end the workout now',
            excuse: 'Complaining, joking or making an excuse, such as being tired',
            other: 'Counting, talking to someone else, background speech or anything unrelated',
          } },
        },
      } }), (o) => o.usage && o.usage.input_tokens * PRICE.prismPerToken);
    const { hurt, kind } = out.answers;
    return { hurt: hurt.noul, kind: kind.choice, confidence: kind.probabilities?.[kind.choice] ?? kind.confidence };
  }
}
