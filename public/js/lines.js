/** Two commentators per language. A leads and shouts; B jokes from the side. */
export const VOICES = {
  hi: { A: { code: 'hi-IN', speaker: 'ratan_hi_sports', pace: 1.12 }, B: { code: 'hi-IN', speaker: 'simran_hi_social_excited', pace: 1.08 } },
  en: { A: { code: 'en-IN', speaker: 'ashwin_en_sports_energetic', pace: 1.1 }, B: { code: 'en-IN', speaker: 'shubh_en_sports', pace: 1.08 } },
};

/** The stock lines, recorded once and shipped as mp3. [voice, text] */
export const LINES = {
  hi: {
    seeNobody: [['B', 'कैमरे के सामने आइए, स्टेडियम इंतज़ार कर रहा है!']],
    seeFar: [['B', 'थोड़ा पीछे जाइए, हाथ और कमर दोनों दिखने चाहिए।']],
    seeSide: [['B', 'Push-up position में आइए, कैमरे की तरफ़ side से।']],
    seeArms: [['B', 'हाथ सीधे कीजिए, और मैच शुरू!']],
    start: [['A', 'नमस्कार! स्टेडियम खचाखच भरा है, और हमारा खिलाड़ी crease पर तैयार है!'], ['A', 'Lights on, crowd ready! शुरू होता है आज का महामुकाबला!']],
    rep: [['A', 'शानदार! एक और रन!'], ['A', 'क्या timing है!'], ['B', 'अरे वाह, मक्खन जैसा!'], ['A', 'सीधे बल्ले से, एक और!'], ['B', 'ज़मीन भी बोली, फिर आ गए!'], ['A', 'Scoreboard चलता जा रहा है!'], ['B', 'पड़ोसी भी balcony पर आ गए देखने!'], ['A', 'क्या technique है, textbook!'], ['B', 'चाय ठंडी हो गई, नज़र नहीं हटी!'], ['A', 'और ये भी सीधे gap में!']],
    halfway: [['A', 'आधा सफ़र पूरा! मैच अब खुल चुका है!'], ['B', 'आधा काम हो गया, बाकी आधा भी अपना ही है!']],
    story: [['B', 'शुरुआत ज़बरदस्त है, आज कुछ ख़ास होने वाला है!']],
    fifty: [['A', 'और ये milestone! पूरा स्टेडियम खड़ा हो गया है!'], ['B', 'बल्ला उठाइए, तालियाँ आपके लिए हैं!']],
    half: [['B', 'अरे! आधा गए और लौट आए, run नहीं मिलेगा!'], ['A', 'Umpire ने मना कर दिया, थोड़ा और नीचे!'], ['B', 'ये तो सिर्फ़ नमस्ते हुई, push-up नहीं!']],
    slow: [['B', 'लगता है drinks break चल रहा है!'], ['A', 'सन्नाटा! पूरा स्टेडियम साँस रोके खड़ा है!'], ['B', 'Pitch का मुआयना हो रहा है, बड़े ध्यान से!']],
    ahead: [['A', 'पिछली पारी से दो कदम आगे! ये chase अब काबू में है!'], ['B', 'रफ़्तार देखिए! पुराना score पीछे छूट रहा है!']],
    behind: [['A', 'मुकाबला फिसल रहा है! अब रफ़्तार चाहिए, और अभी चाहिए!'], ['B', 'सामने वाली पारी आगे निकल गई, पर picture अभी बाकी है!']],
    need3: [['A', 'सिर्फ़ तीन चाहिए! तीन रन, और इतिहास!']],
    need1: [['A', 'आख़िरी एक! बस एक रन और जीत!'], ['A', 'एक रन! सिर्फ़ एक रन की दूरी!']],
    win: [['A', 'जीत गए! जीत गए! क्या chase है, स्टेडियम में दिवाली हो गई!'], ['A', 'और ये रहा winning run! अविश्वसनीय! अद्भुत! अकल्पनीय!']],
    extra: [['A', 'Target पीछे छूट गया, पर भूख अभी बाकी है!'], ['B', 'मैच ख़त्म, पर इन्हें कौन समझाए!'], ['A', 'Bonus रन! ये तो record के पीछे हैं!']],
    wrap: [['B', 'क्या पारी थी! कल का target अब और बड़ा है!']],
    lose: [['B', 'आज की पारी यहीं तक, पर कल फिर मैदान सजेगा!'], ['A', 'थोड़ा सा रह गया! कल इसी target पर फिर मिलेंगे!']],
    notout: [['A', 'Third umpire का फ़ैसला... Not out! खेल जारी रहेगा!'], ['B', 'बहाना ख़ारिज! Appeal में दम नहीं था!'], ['A', 'Replay देखा गया... एक और हो सकता है! Not out!']],
    care: [['B', 'खेल रोकते हैं। आराम से बैठिए, पानी पीजिए। सेहत सबसे पहले।']],
  },
  en: {
    seeNobody: [['B', 'Step in front of the camera, the stadium is waiting!']],
    seeFar: [['B', 'Move back a little. We need to see your arms and hips.']],
    seeSide: [['B', 'Get into push-up position, side-on to the camera.']],
    seeArms: [['B', 'Straighten those arms, and we are off!']],
    start: [['A', 'Good evening! A packed house, and our player walks out to the middle!'], ['A', 'The lights are on, the crowd is up, here we go!']],
    rep: [['A', 'Lovely! One more on the board!'], ['A', 'Oh, what timing!'], ['B', 'Smooth as butter, that one!'], ['A', 'Straight bat, one more!'], ['B', 'The floor says, you again?'], ['A', 'The scoreboard keeps ticking!'], ['B', 'The neighbours are out on the balcony now!'], ['A', 'Straight out of the textbook!'], ['B', 'My tea has gone cold watching this!'], ['A', 'Finds the gap again!']],
    halfway: [['A', 'Halfway there! This match is wide open!'], ['B', 'Half the job done, and the other half looks nervous!']],
    story: [['B', 'What a start. Something special is brewing today!']],
    fifty: [['A', 'And there is the milestone! The whole ground is on its feet!'], ['B', 'Raise that bat, the applause is all yours!']],
    half: [['B', 'Went halfway and came back! No run there!'], ['A', 'The umpire says no. Go a little lower!'], ['B', 'That was a polite nod, not a push-up!']],
    slow: [['B', 'Looks like we are taking an early drinks break!'], ['A', 'Silence! The entire stadium is holding its breath!'], ['B', 'A very careful inspection of the pitch, this!']],
    ahead: [['A', 'Two clear of the innings to beat! This chase is under control!'], ['B', 'Look at that pace! The old score is fading in the mirror!']],
    behind: [['A', 'The chase is slipping! We need runs, and we need them now!'], ['B', 'Falling behind the pace, but do not leave your seats yet!']],
    need3: [['A', 'Three needed! Three runs from history!']],
    need1: [['A', 'One to win! Just one!'], ['A', 'One run! One single run away!']],
    win: [['A', 'You have done it! What a chase! The stadium erupts!'], ['A', 'That is the winning run! Unbelievable! Absolutely unbelievable!']],
    extra: [['A', 'Target gone, but the hunger is still there!'], ['B', 'The match is over, but who is going to say it?'], ['A', 'Bonus runs! Someone is chasing the record books!']],
    wrap: [['B', 'What an innings! Tomorrow, the target gets bigger!']],
    lose: [['B', 'That is the innings for today, but we are back tomorrow!'], ['A', 'So close! Same target, same ground, tomorrow!']],
    notout: [['A', 'The third umpire has a decision... Not out! Play on!'], ['B', 'Excuse overruled! There was nothing in that appeal!'], ['A', 'We have seen the replay... there is one more in there! Not out!']],
    care: [['B', 'Let us pause the game here. Sit down, have some water. You come first.']],
  },
};

export const stockId = (lang, event, i) => `${lang}-${event}-${i}`;
export function* allStock() {
  for (const lang of Object.keys(LINES)) for (const event of Object.keys(LINES[lang]))
    for (const [i, [voice, text]] of LINES[lang][event].entries()) yield { id: stockId(lang, event, i), lang, event, voice, text };
}
