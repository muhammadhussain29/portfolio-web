/**
 * Greetings, thanks, goodbyes and other small talk, in English and Roman Urdu.
 * Works on the output of `normalise` (lowercase, single spaces, padded with a
 * space at both ends, so "what's up" arrives as "what up").
 */

export type SmallTalkId =
  | "salam"
  | "hello"
  | "good morning"
  | "good afternoon"
  | "good evening"
  | "how are you"
  | "what's up"
  | "visitor is fine"
  | "nice to meet you"
  | "thanks"
  | "praise"
  | "goodbye"
  | "okay"
  | "yes"
  | "no";

interface SmallTalk {
  id: SmallTalkId;
  /** Opens a conversation, so a question may follow in the same message. */
  greeting?: boolean;
  english?: RegExp;
  roman?: RegExp;
  replies: { english: string[]; roman: string[] };
}

/** Most specific first: when a message holds several, the first one listed is answered. */
const SMALL_TALK: SmallTalk[] = [
  {
    id: "how are you",
    english: /\b(how (are|r) (you|u|ya)( doing)?( today)?|how('s| is)? (it going|everything|life|your day)( going)?|how do you do|how have you been|hru)\b/g,
    roman: /\b((aap |ap |tum )?(kya|kia) (haal|hal)( chaal| chal)?( hai| he| hain| ha)?( aap ka| ap ka| aapka| apka| tumhara)?|(aap |ap |tum |tu )?(kaise|kese|kaisay|kesay|kaisa|kesa) (ho|hain|hen|hai|he)( aap| ap| tum)?|(sab |sub )?(theek|thek|thik) (ho|hain)|(sab |sub )(theek|khairiyat)( hai| he)?|khairiyat( hai)?)\b/g,
    replies: {
      english: [
        "I'm doing great, thanks for asking! What would you like to know about the portfolio?",
        "All good here, and I hope your day is going well. Shall we look at a project?",
        "Still great! Ready whenever you have a question about Muhammad's work.",
      ],
      roman: [
        "Sab zabardast! Aap sunayein, portfolio explore karna chahenge?",
        "Main bilkul theek hoon, shukriya! Aap projects dekhna chahenge ya skills?",
        "Alhamdulillah, sab behtareen. Bataiye, kis cheez ke bare mein jaanna hai?",
      ],
    },
  },
  {
    id: "what's up",
    english: /\b(what('s)? up|whats up|wh?at up|wass?up|sup|what('s| is)? (new|happening|going on))\b/g,
    roman: /\b((kya|kia) (chal|ho) (raha|rha)( hai| he)?|aur sunao|aur sunayein)\b/g,
    replies: {
      english: [
        "Not much, just keeping the portfolio company! Want to see what Muhammad has been building?",
        "Same as before: projects, articles and a few games to show you. Where shall we start?",
      ],
      roman: [
        "Bas portfolio sambhal raha hoon! Dekhna chahenge Muhammad ne kya banaya hai?",
        "Sab set hai! Projects dekhein, ya thori der games khelein?",
      ],
    },
  },
  {
    id: "thanks",
    english: /\b(thanks|thank (you|u)|thankyou|thx|tysm|ty|cheers|much appreciated|appreciate it)\b/g,
    roman: /\b((bohat |bahut |bht )?(shukriya|shukria)|jazak ?allah( khair(an)?)?|meh?e?rbani)\b/g,
    replies: {
      english: [
        "You're very welcome! Let me know if you'd like to explore anything else.",
        "Happy to help! There's plenty more here if you're curious.",
        "Any time. If you'd like to talk to Muhammad directly, the contact page is the quickest way.",
      ],
      roman: [
        "Koi baat nahi! Aur kuch dekhna ho to zaroor bataiye.",
        "Khushi hui madad karke! Aur koi sawal ho to poochh lijiye.",
      ],
    },
  },
  {
    id: "goodbye",
    english: /\b(bye( bye)?|good ?bye|see (you|ya|u)( later| soon| around)?|cya|take care|good night|farewell|have a (good|great|nice) (day|one|evening|night))\b/g,
    roman: /\b((allah|khuda) (hafiz|hafez)|phir mil(ein|en|te)( ge| gay| hain)?|shab ?ba ?khair)\b/g,
    replies: {
      english: [
        "Goodbye, and thanks for stopping by! The contact page is there if you'd like to get in touch.",
        "See you! Come back any time.",
      ],
      roman: [
        "Allah Hafiz! Aane ka shukriya. Rabta karna ho to contact page hazir hai.",
        "Allah Hafiz, phir milenge!",
      ],
    },
  },
  {
    id: "nice to meet you",
    english: /\b((nice|good|great|pleased) to meet you|(my name is|i am called|call me) [a-z]+( [a-z]+)?)\b/g,
    roman: /\b((mera|mra) (naam|nam) [a-z]+( [a-z]+)? (hai|he|ha)|aap se mil ?kar khushi hui)\b/g,
    replies: {
      english: ["Nice to meet you! I can show you around Muhammad's projects, skills and experience."],
      roman: ["Aap se mil kar khushi hui! Main aap ko projects, skills aur experience dikha sakta hoon."],
    },
  },
  {
    id: "visitor is fine",
    english: /\b(i ?(am|'m|m) (also |doing |very |all )*(good|fine|great|well|ok|okay|alright)( too| as well)?)\b/g,
    roman: /\b((main|mein|me) (bhi )?(bilkul )?(theek|thek|acha|achha)( hoon| hun| hu)?|alhamdulillah|(theek|thek) (hoon|hun))\b/g,
    replies: {
      english: ["Glad to hear it! Would you like to start with projects, skills or experience?"],
      roman: ["Ye sun kar acha laga! Projects se shuru karein ya skills se?"],
    },
  },
  {
    id: "salam",
    greeting: true,
    roman: /\b((wa ?)?(a ?)?ass?ala+m[ -]?(u|o|wa|e)?[ -]?(a?l[ae]i?k[uoa]m)?( ?wa? ?rahmatullah[a-z]*)?( ?wa? ?barakatuh[a-z]*)?|walaikum ?ass?ala+m|sala+m( ?(a?l[ae]i?k[uoa]m))?|slm|aoa|a[. ]o[. ]a)\b/g,
    replies: {
      english: [
        "Wa Alaikum Assalam! Welcome. How can I help you explore the portfolio?",
        "Wa Alaikum Assalam! Good to have you back. What would you like to see next?",
      ],
      roman: ["Wa Alaikum Assalam! Khush aamdeed. Portfolio mein kya dekhna chahenge?"],
    },
  },
  {
    id: "good morning",
    greeting: true,
    english: /\b(good|gud) (morning|mrng)\b/g,
    roman: /\b(subah? ba ?khair|sub[ah]+ ba ?khair)\b/g,
    replies: {
      english: ["Good morning! A fine time to look at some projects. Where shall we start?"],
      roman: ["Subah bakhair! Kahan se shuru karein, projects ya skills?"],
    },
  },
  {
    id: "good afternoon",
    greeting: true,
    english: /\bgood after ?noon\b/g,
    replies: { english: ["Good afternoon! What brings you to the portfolio today?"], roman: ["Good afternoon! Aaj kya dekhna chahenge?"] },
  },
  {
    id: "good evening",
    greeting: true,
    english: /\bgood evening\b/g,
    roman: /\bshaam ba ?khair\b/g,
    replies: {
      english: ["Good evening! Would you like a quick tour, or are you after something specific?"],
      roman: ["Shaam bakhair! Kis cheez ke bare mein jaanna chahenge?"],
    },
  },
  {
    id: "hello",
    greeting: true,
    english: /\b(hi+|hello+|helo+|hlo+|hey+|hiya|howdy|yo|greetings)\b/g,
    replies: {
      english: [
        "Hey! Great to see you. Would you like to explore the projects, skills or experience?",
        "Hello again! What would you like to look at next?",
        "Hi there! Ask me anything about Muhammad's work, or pick a suggestion below.",
      ],
      roman: ["Hello! Projects, skills ya experience, kya dekhna chahenge?"],
    },
  },
  {
    id: "praise",
    english: /\b((that('s| is)? |this is |you('re| are)? |looks |so |very |really )*(great|cool|nice|awesome|amazing|perfect|excellent|impressive|wonderful|fantastic|helpful|good (job|work|bot|one)|well done|wow|love it)( work| job| portfolio| site| website)?)\b/g,
    roman: /\b((bohat |bahut |bht )?(zabardast|kamaal|kamal|umda|behtareen|bohat acha|bahut acha|bohat khoob|mashallah|masha allah)( hai| he)?)\b/g,
    replies: {
      english: ["Glad you like it! Want to dig into one of the projects?", "Thank you! Muhammad would be happy to hear that. Anything else you'd like to see?"],
      roman: ["Shukriya! Koi project detail mein dekhna chahenge?", "Bohat shukriya! Aur kya dikhaoon?"],
    },
  },
  {
    id: "okay",
    english: /\b(ok|okay|k|alright|got it|i see|understood|makes sense|sounds good)\b/g,
    roman: /\b((acha|achha|accha)( ji)?|(theek|thek|thik) (hai|he|ha)|samajh (gaya|gayi|aa gaya)|ji)\b/g,
    replies: {
      english: ["Good. What would you like to look at next?", "Great. One of the suggestions below might be a good next step."],
      roman: ["Theek hai! Aage kya dekhein?", "Ji bilkul. Neeche kuch suggestions hain, koi bhi chun lijiye."],
    },
  },
  {
    id: "yes",
    english: /\b(yes|yeah|yep|yup|sure|please do|of course|absolutely|why not)\b/g,
    roman: /\b(haan|han|haa|jee? haan|zaroor|bilkul)\b/g,
    replies: { english: ["Great, here's a good place to start:"], roman: ["Zaroor! Yahan se shuru karte hain:"] },
  },
  {
    id: "no",
    english: /\b(no|nope|nah|not (really|now)|nothing( else)?|never ?mind)\b/g,
    roman: /\b(nahi+n?|nhi|kuch nahi+n?|rehne d(o|ein))\b/g,
    replies: {
      english: ["No problem. I'll be here if something comes to mind."],
      roman: ["Koi masla nahi. Jab bhi sawal ho, main yahin hoon."],
    },
  },
];

/** Words that don't turn a greeting into a question. */
const FILLER = new Set(
  "there again so much you u a lot bot assistant muhammad hussain all everyone for the help very and dear sir madam bro bhai yaar yar ji janab dost buddy friend mate man today your to too also i am is it that this aap ap ka ke ki ko tum sab hai he hain ho aur kya mujhe mera meri please".split(
    " ",
  ),
);

const ROMAN_WORDS =
  /\b(kya|kia|kaun|kon|kahan|kahaan|kaise|kese|kaisay|kesay|kyun|kyu|konsa|konsi|kaunsa|kaunsi|kitn[aei]|hai|hain|hoon|mujhe|mujhay|batao|bata|bataiye|bataein|btao|dikhao|dikha|dikhaiye|dikhaein|chahiye|chahta|chahti|karta|karte|karti|karna|kiya|kaam|uska|uski|uske|unka|unki|unke|iska|iski|iske|isko|isme|ismein|bare|baare|mein|nahi|nahin|aur|acha|achha|theek|shukriya|haan|bhai|yaar|zabardast|apna|apne|sakta|sakte|sakti|raha|rahe|rabta|raabta|banaya|banaye|parha|parhai|taleem|tajurba|tajarba)\b/;

export const isRomanUrdu = (text: string) => ROMAN_WORDS.test(text);

export interface SmallTalkMatch {
  id: SmallTalkId;
  language: "english" | "roman";
  /** Short opening for a greeting followed by a question, e.g. "Wa Alaikum Assalam!". */
  lead?: string;
  replies: string[];
  /** The message without its small talk; empty when it held nothing else. */
  rest: string;
}

function leadFor(id: SmallTalkId): string {
  if (id === "salam") return "Wa Alaikum Assalam!";
  if (id === "good morning" || id === "good afternoon" || id === "good evening") return `${id[0].toUpperCase()}${id.slice(1)}!`;
  return "Hey!";
}

export function matchSmallTalk(text: string): SmallTalkMatch | null {
  let rest = text;
  const found: { talk: SmallTalk; roman: boolean }[] = [];
  for (const talk of SMALL_TALK) {
    for (const [pattern, roman] of [
      [talk.roman, true],
      [talk.english, false],
    ] as const) {
      if (!pattern) continue;
      const next = rest.replace(pattern, " ");
      if (next === rest) continue;
      rest = next;
      found.push({ talk, roman });
    }
  }
  if (!found.length) return null;

  const words = rest.trim().split(/\s+/).filter((word) => word && !FILLER.has(word));
  const greeting = found.find(({ talk }) => talk.greeting)?.talk;
  const main = found[0];
  const roman = found.some((item) => item.roman && item.talk.id !== "salam") || (main.talk.id !== "salam" && isRomanUrdu(text));
  const language = roman ? "roman" : "english";
  const replies = main.talk.replies[language];

  return {
    id: main.talk.id,
    language,
    ...(greeting ? { lead: leadFor(greeting.id) } : {}),
    // "Salam, kya haal hai?" gets the greeting back before the answer.
    replies: greeting?.id === "salam" && main.talk !== greeting ? replies.map((reply) => `${leadFor("salam")} ${reply}`) : replies,
    rest: words.length ? rest.replace(/\s+/g, " ").trim() : "",
  };
}

/* ---------------------------------------------------------- Roman Urdu */

/** Common Roman Urdu phrases and the English words the matcher knows, longest first. */
const PHRASES: [RegExp, string][] = [
  [/\b(ke|k|kay) (bare|baare|baray|bary) (mein|me|main|mai)\b/g, "about"],
  [/\b(kya|kia) (kaam )?(karta|karte|karti|krta|krte) (hai|hain|he|hen|ho)\b/g, "what does he do"],
  [/\b(kahan|kahaan|kidhar) (rehta|rehte|rahta|rahte|se) (hai|hain|he|hen)\b/g, "where is he based"],
  [/\b(kahan|kahaan|kidhar)( se)? (parha|parhai|padha|padhai)( ki| kiya)?( hai| he)?\b/g, "education"],
  [/\b(kahan|kahaan|kidhar) (hai|hain|he|hen|dekh|dekhoon|dekhun|mil|milenge|milega|milein)[a-z]*( sakta| sakte| sakti)?( hoon| hun| hain)?\b/g, "where can i see"],
  [/\b(kaun|kon) (hai|hain|he|hen)\b/g, "who is he"],
  [/\b(kaun|kon) ?(kaun|kon)? ?(sa|si|se|say)\b|\b(konsa|konsi|konse|kaunsa|kaunsi|kaunse)\b/g, "which"],
  [/\b(sab|sub) (se|say) (acha|achha|accha|achi|behtareen|best|behtar)\b/g, "best"],
  [/\b(rabta|raabta|contact) (kaise|kese|kaisay|kesay) (karoon|karun|karein|karen|kare|kru|krun)\b/g, "how can i contact"],
  [/\b(kaise|kese|kaisay) (rabta|raabta|contact) (karoon|karun|karein|karen|kare|kru|krun|karna|kar)\b/g, "how can i contact"],
  [/\b(rabta|raabta)\b/g, "contact"],
  [/\b(taleem|parhai|padhai|parha|padha|degree kahan)\b/g, "education"],
  [/\b(tajurba|tajarba|tajurbah|kaam ka)\b/g, "experience"],
  [/\b(maharat|hunar|salahiyat)\b/g, "skills"],
  [/\b(aur|mazeed) (batao|bataiye|bataein|btao|dikhao|bata)\b/g, "tell me more"],
  [/\b(koi )?(aur|dosra|doosra) (project|wala)\b/g, "another project"],
  [/\b(batao|bataiye|bataein|btao|bata|btain|bataen|samjhao|samjhaein)( do| dein| dijiye)?\b/g, "tell me"],
  [/\b(dikhao|dikhaiye|dikhaein|dikha|dekhao|dekhna|dekhni|dekhne)( do| dein| dijiye)?\b/g, "show me"],
  [/\b(banaya|banaye|banayi|banai|banae|bnaya|bnaye)\b/g, "built"],
  [/\b(is|iss) (ka|ki|ke|mein|me)\b|\b(iska|iski|iske|isme|ismein|isko)\b/g, "its"],
  [/\b(us|un|unn|uss) (ka|ki|ke|ko|ne)\b|\b(uska|uski|uske|unka|unki|unke|usne|unhon ne|unhone)\b/g, "his"],
  [/\bye project\b/g, "this project"],
  [/\b(istemal|istamal|istimal)\b/g, "used"],
  [/\b(kaam)\b/g, "work"],
  [/\b(aata|ati|aati|ata) (hai|he)\b/g, "know"],
];
const ROMAN_LEFTOVERS =
  /\b(kya|kia|hai|hain|he|hen|ho|hoon|hun|hu|ka|ki|ke|kay|ko|ne|se|say|mein|main|mai|mujhe|mujhay|mjhe|chahiye|chahta|chahti|karta|karte|karti|karna|karein|kiya|kiye|wo|woh|ye|yeh|aur|bhi|ji|koi|kuch|bhai|yaar|apna|apne|apni|aap|ap|kaise|kese|kahan|kaun|kon|kitna|kitne|kitni|liye|sakta|sakte|sakti|raha|rahe|zara|please)\b/g;

/** Rewrites a Roman Urdu question into the English keywords the rest of the engine matches. */
export function translateRomanUrdu(text: string): string {
  let out = text;
  for (const [pattern, english] of PHRASES) out = out.replace(pattern, ` ${english} `);
  const kept = out.replace(ROMAN_LEFTOVERS, " ").replace(/\s+/g, " ").trim();
  // "he" is also Roman Urdu for "is"; put it back where a translated phrase needs it.
  return ` ${kept.replace(/\bwho is\b/g, "who is he").replace(/\bwhat does do\b/g, "what does he do").replace(/\bwhere is based\b/g, "where is he based")} `;
}
