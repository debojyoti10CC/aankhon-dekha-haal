/** The lines written fresh for each match, so the commentators know who is playing and what is at stake. */
export const LIVE_EVENTS = [
  { id: 'start', voice: 'A', brief: 'Opening call. Welcome the player by name to the crease and say the target.' },
  { id: 'story', voice: 'B', brief: 'Early in the innings. The story of this chase: last score and day streak.' },
  { id: 'halfway', voice: 'A', brief: 'Half of the target is done.' },
  { id: 'slow', voice: 'B', brief: 'The player has slowed down. Tease them warmly by name.' },
  { id: 'need3', voice: 'A', brief: 'Only 3 more needed. Maximum tension.' },
  { id: 'win', voice: 'A', brief: 'The target is chased down! The biggest moment of the match.' },
  { id: 'lose', voice: 'B', brief: 'Innings over just short of the target. Kind, funny, come back tomorrow.' },
];

export function livePrompt(lang, { name, target, last, streak, rival }) {
  const style = lang === 'hi'
    ? 'Write in lively spoken Hindi in Devanagari script, the way Indian TV cricket commentators talk. Common English cricket words are fine in Latin script. Write the player\'s name in Devanagari.'
    : 'Write in lively Indian English, the way TV cricket commentators talk.';
  const system = `You are two cricket commentators calling a push-up session as if it were a World Cup run chase. One push-up is one run. ${style}
Rules: each line is one breath, at most 16 words. Vivid and funny, never cruel. Never mention body shape, weight, pain, injury or real cricketers. Never say anyone should stop or give up. Do not assume the player's gender: speak to them directly, or use wording that fits anyone. Spell numbers as words. No emojis, no stage directions.`;
  const user = `Player: ${name}
Target today: ${target} push-ups
Last score: ${last ? last : 'none, this is the first ever match'}
Days in a row: ${streak}
${rival ? `This is a challenge from a friend: ${rival.name} made ${rival.runs}. Build the rivalry and use the friend's name in at least two lines.\n` : ''}
Write one line for each moment:
${LIVE_EVENTS.map((e) => `- ${e.id}: ${e.brief}`).join('\n')}`;
  const schema = {
    type: 'object', additionalProperties: false, required: LIVE_EVENTS.map((e) => e.id),
    properties: Object.fromEntries(LIVE_EVENTS.map((e) => [e.id, { type: 'string' }])),
  };
  return { system, user, schema };
}
