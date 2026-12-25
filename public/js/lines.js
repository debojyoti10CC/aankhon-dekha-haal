/** Two commentators per language. A leads and shouts; B is the dry one beside them. */
export const VOICES = {
  hi: { name: 'हिन्दी', english: 'Hindi', A: { code: 'hi-IN', speaker: 'ratan_hi_sports', pace: 1.12 }, B: { code: 'hi-IN', speaker: 'simran_hi_social_excited', pace: 1.08 } },
  en: { name: 'English', english: 'English', A: { code: 'en-IN', speaker: 'ashwin_en_sports_energetic', pace: 1.1 }, B: { code: 'en-IN', speaker: 'shubh_en_sports', pace: 1.08 } },
  ta: { name: 'தமிழ்', english: 'Tamil', A: { code: 'ta-IN', speaker: 'aravind_ta_ads', pace: 1.15 }, B: { code: 'ta-IN', speaker: 'vijay_ta_narration', pace: 1.1 } },
  te: { name: 'తెలుగు', english: 'Telugu', A: { code: 'te-IN', speaker: 'harika_te_stories_dramatic', pace: 1.15 }, B: { code: 'te-IN', speaker: 'kavitha_te_conversation', pace: 1.1 } },
  bn: { name: 'বাংলা', english: 'Bengali', A: { code: 'bn-IN', speaker: 'arnab_bn_conversation', pace: 1.15 }, B: { code: 'bn-IN', speaker: 'roopa_bn_conversational', pace: 1.1 } },
  mr: { name: 'मराठी', english: 'Marathi', A: { code: 'mr-IN', speaker: 'nilesh_mr_conversation', pace: 1.15 }, B: { code: 'mr-IN', speaker: 'ishita_mr_conversational', pace: 1.1 } },
};

/** Stock lines, recorded once with Bulbul and shipped as mp3. [voice, text]
 *  Hindi and English are written by hand. Other languages are written by Sarvam 105B in scripts/make-voices.js. */
export const LINES = {
  hi: {
    seeNobody: [['B', 'कैमरे के सामने आइए, सब इंतज़ार कर रहे हैं!']],
    seeFar: [['B', 'थोड़ा पीछे जाइए, हाथ और कमर दोनों दिखने चाहिए।']],
    seeSide: [['B', 'Push-up position में आइए, कैमरे की तरफ़ side से।']],
    seeArms: [['B', 'हाथ सीधे कीजिए, और शुरू!']],
    start: [['A', 'नमस्कार दोस्तों! सामने है फ़र्श, और उससे लड़ने आए हैं हमारे champion!'], ['A', 'तैयार? हाथ जमे हुए, नज़र सामने, शुरू करते हैं!']],
    rep: [['A', 'शानदार! एक और!'], ['A', 'क्या push-up था!'], ['B', 'मक्खन जैसा, बिल्कुल मक्खन!'], ['A', 'नीचे गए, ऊपर आए, गिनती बढ़ी!'], ['B', 'फ़र्श बोला, फिर आ गए?'], ['A', 'रुकने का नाम ही नहीं!'], ['B', 'पड़ोसी भी गिनती कर रहे हैं!'], ['A', 'ये हुई ना बात!'], ['B', 'मेरी चाय ठंडी हो गई ये देखते देखते!'], ['A', 'पूरी गहराई, पूरे नंबर!']],
    halfway: [['A', 'आधा रास्ता पार! अब तो वापसी का सवाल ही नहीं!'], ['B', 'आधा हो गया, और बाकी आधा डरा हुआ है!']],
    story: [['B', 'शुरुआत ज़बरदस्त है, आज कुछ ख़ास होने वाला है!']],
    fifty: [['A', 'और ये बड़ा नंबर! तालियाँ रुकनी नहीं चाहिए!'], ['B', 'इस गिनती को frame करवा लीजिए!']],
    half: [['B', 'अरे! आधे गए और लौट आए, ये नहीं गिना जाएगा!'], ['A', 'थोड़ा और नीचे! फ़र्श काटता नहीं है!'], ['B', 'ये तो नमस्ते हुई, push-up नहीं!']],
    slow: [['B', 'लगता है फ़र्श से दोस्ती हो गई है!'], ['A', 'सन्नाटा! सब साँस रोके बैठे हैं!'], ['B', 'सोच रहे हैं, या सो रहे हैं?']],
    ahead: [['A', 'पिछली बार से आगे! पुराना score पीछे छूट रहा है!'], ['B', 'आज वाला version कल वाले से तेज़ है!']],
    behind: [['A', 'पिछली बार वाली रफ़्तार आगे निकल गई! पकड़ो उसे!'], ['B', 'थोड़ा पीछे हैं, पर picture अभी बाकी है!']],
    need3: [['A', 'सिर्फ़ तीन बाकी! बस तीन!']],
    need1: [['A', 'आख़िरी एक! सारी ताक़त, अभी!'], ['A', 'एक! सिर्फ़ एक की दूरी!']],
    win: [['A', 'हो गया! हो गया! क्या बात है, target चकनाचूर!'], ['A', 'और ये रहा आख़िरी वाला! अविश्वसनीय! अद्भुत! ज़बरदस्त!']],
    extra: [['A', 'Target पीछे छूट गया, पर भूख अभी बाकी है!'], ['B', 'काम ख़त्म, पर इन्हें कौन समझाए!'], ['A', 'ये तो bonus है! और चाहिए!']],
    wrap: [['B', 'क्या set था! कल का target अब और बड़ा है!']],
    lose: [['B', 'आज के लिए इतना ही, पर कल फ़र्श यहीं मिलेगा!'], ['A', 'थोड़ा सा रह गया! कल इसी target से हिसाब बराबर!']],
    notout: [['A', 'बहाना सुना गया, सोचा गया, और... ख़ारिज! चलते रहिए!'], ['B', 'ये बहाना हम पहले भी सुन चुके हैं! एक और!'], ['A', 'फ़ैसला आ गया है... एक और हो सकता है!']],
    care: [['B', 'यहीं रुकते हैं। आराम से बैठिए, पानी पीजिए। सेहत सबसे पहले।']],
  },
  en: {
    seeNobody: [['B', 'Step in front of the camera, everybody is waiting!']],
    seeFar: [['B', 'Move back a little. We need to see your arms and hips.']],
    seeSide: [['B', 'Get into push-up position, side-on to the camera.']],
    seeArms: [['B', 'Straighten those arms, and we are off!']],
    start: [['A', 'Good evening, everybody! In one corner, the floor. In the other, our champion!'], ['A', 'Hands planted, eyes forward, here we go!']],
    rep: [['A', 'Lovely! That is one more!'], ['A', 'Oh, what a push-up!'], ['B', 'Smooth as butter, that one!'], ['A', 'Down, up, and on the board!'], ['B', 'The floor says, you again?'], ['A', 'There is no stopping this!'], ['B', 'The neighbours have started counting!'], ['A', 'Now that is how you do it!'], ['B', 'My tea has gone cold watching this!'], ['A', 'Full depth, full marks!']],
    halfway: [['A', 'Halfway there! No turning back now!'], ['B', 'Half the job done, and the other half looks nervous!']],
    story: [['B', 'What a start. Something special is brewing today!']],
    fifty: [['A', 'And there is the big number! Make some noise!'], ['B', 'Somebody frame that number!']],
    half: [['B', 'Went halfway and came back! That does not count!'], ['A', 'A little lower! The floor does not bite!'], ['B', 'That was a polite nod, not a push-up!']],
    slow: [['B', 'I think they have made friends with the floor!'], ['A', 'Silence! Everybody is holding their breath!'], ['B', 'Thinking about it, or taking a nap?']],
    ahead: [['A', 'Ahead of last time! The old score is fading fast!'], ['B', 'Today you is quicker than yesterday you!']],
    behind: [['A', 'Last time is pulling away! Go and catch it!'], ['B', 'Slipping behind the pace, but do not leave your seats yet!']],
    need3: [['A', 'Three to go! Just three!']],
    need1: [['A', 'Last one! Everything you have got!'], ['A', 'One! One single push-up away!']],
    win: [['A', 'You have done it! The target is in pieces!'], ['A', 'That is the one! Unbelievable! Absolutely unbelievable!']],
    extra: [['A', 'Target gone, but the hunger is still there!'], ['B', 'The job is done, but who is going to say it?'], ['A', 'This is bonus time! Give us more!']],
    wrap: [['B', 'What a set! Tomorrow, the target gets bigger!']],
    lose: [['B', 'That is it for today, but the floor will be here tomorrow!'], ['A', 'So close! Same target, same floor, tomorrow!']],
    notout: [['A', 'The excuse has been heard, considered, and... rejected! Keep going!'], ['B', 'We have heard that excuse before! One more!'], ['A', 'The verdict is in... there is one more in there!']],
    care: [['B', 'Let us pause right here. Sit down, have some water. You come first.']],
  },
};

export const stockId = (lang, event, i) => `${lang}-${event}-${i}`;
export function* stockOf(lang, lines) {
  for (const event of Object.keys(lines)) for (const [i, [voice, text]] of lines[event].entries()) yield { id: stockId(lang, event, i), lang, event, voice, text };
}
export function* allStock() { for (const lang of Object.keys(LINES)) yield* stockOf(lang, LINES[lang]); }
