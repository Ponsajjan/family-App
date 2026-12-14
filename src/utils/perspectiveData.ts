/**
 * Content for Perspective Lab: maps of adult development ("levels of consciousness"),
 * quick reading guides, moral foundations, a two-axis political map, and
 * perspective-taking tools. Wording is our own summary of each source.
 */

// ═════════════════════════ Spiral Dynamics ═════════════════════════

export type SpiralId = 'beige' | 'purple' | 'red' | 'blue' | 'orange' | 'green' | 'yellow' | 'turquoise';

export type SpiralLevel = {
  id: SpiralId; name: string; theme: string;
  /** Graves: levels alternate between expressing the self and fitting the self into a group. */
  focus: 'me' | 'we';
  color: string;
  worldview: string; values: string; seen: string;
  conflict: string; talk: string; shadow: string; next: string;
  /** Things people at this level often say (for the Read tab). Empty for beige. */
  says: string[];
};

export const SPIRAL: SpiralLevel[] = [
  {
    id: 'beige', name: 'Beige', theme: 'Survival', focus: 'me', color: '#c9ad7f',
    worldview: 'Life is about staying alive: food, water, warmth, safety.',
    values: 'Basic needs, instinct, the body.',
    seen: 'Newborns, people in famine or disaster, severe illness or old age.',
    conflict: 'There is no room for debate; the need comes first.',
    talk: 'Meet the need first. Ideas and arguments can wait.',
    shadow: 'Nothing beyond the next meal or the next hour.',
    next: 'Enough safety to join a group that protects you.',
    says: [],
  },
  {
    id: 'purple', name: 'Purple', theme: 'Belonging and tradition', focus: 'we', color: '#7e57c2',
    worldview: 'The world is mysterious and full of forces. Safety comes from the family, the clan and its rituals.',
    values: 'Kinship, elders, customs, luck, ancestors, keeping the group together.',
    seen: 'Close-knit families and villages, superstitions, team rituals, fan chants.',
    conflict: 'They side with their own people; outsiders are suspect.',
    talk: 'Respect their elders and customs. Go through trusted family members, and use stories rather than statistics.',
    shadow: 'Fear of outsiders, superstition, pressure to fit the clan.',
    next: 'Room for a strong individual to stand out from the group.',
    says: ['We do it this way because our family always has.', 'Don’t do that, it brings bad luck.', 'Our people look after our own.', 'Ask the elders before you decide.'],
  },
  {
    id: 'red', name: 'Red', theme: 'Power and impulse', focus: 'me', color: '#e53935',
    worldview: 'The world is a jungle. The strong take what they want, and respect is earned by being tough.',
    values: 'Power, respect, pride, courage, getting it now.',
    seen: 'Toddlers and teenagers testing limits, gangs, bullies, macho bosses, action-film heroes.',
    conflict: 'Dominate or be dominated. Losing face is losing.',
    talk: 'Be direct and strong, show respect, and offer quick, concrete rewards. Never shame them in public.',
    shadow: 'Aggression, impulsiveness, exploiting others.',
    next: 'A higher purpose and rules that bring order and meaning.',
    says: ['Nobody tells me what to do.', 'If you don’t grab it, someone else will.', 'You have to show them who’s boss.', 'I want it now, not later.'],
  },
  {
    id: 'blue', name: 'Blue', theme: 'Order, duty and truth', focus: 'we', color: '#1e63d6',
    worldview: 'There is one right way, set by a higher authority: God, the nation, the law. Duty and discipline now bring reward later.',
    values: 'Order, duty, loyalty, rules, sacrifice, the right way.',
    seen: 'Religious communities, armed forces, bureaucracies, strict schools.',
    conflict: 'Who is right according to the rules, the scripture or the proper process?',
    talk: 'Refer to rules, duty, proper process and respected authority. Be consistent and orderly.',
    shadow: 'Rigid, judgemental, us-versus-them thinking, heavy guilt.',
    next: 'Freedom to question the rules and test things for yourself.',
    says: ['Rules are rules.', 'Do your duty and you will be rewarded.', 'There is a right way and a wrong way.', 'Young people today have no respect for authority.'],
  },
  {
    id: 'orange', name: 'Orange', theme: 'Achievement and reason', focus: 'me', color: '#f57c00',
    worldview: 'The world is full of opportunities. Reason, science and effort let you succeed and make progress.',
    values: 'Success, progress, competition, evidence, independence, status.',
    seen: 'Business, start-ups, science and engineering, self-improvement culture.',
    conflict: 'Negotiate a win. What do the numbers say?',
    talk: 'Bring evidence, results and a clear way for them to win.',
    shadow: 'Materialism, treating people and the planet as resources, burnout, “winners and losers”.',
    next: 'Asking what success costs others, and what really matters.',
    says: ['Show me the data.', 'What’s the return on this?', 'Work hard and you will get ahead.', 'There’s always a smarter way to do it.'],
  },
  {
    id: 'green', name: 'Green', theme: 'Community and equality', focus: 'we', color: '#2e9d4a',
    worldview: 'Everyone’s feelings and views matter. We are all connected; harmony and inclusion matter more than winning.',
    values: 'Equality, empathy, consensus, diversity, the environment.',
    seen: 'NGOs, activism, care work, many young urban professionals.',
    conflict: 'Seek consensus so that everyone is heard.',
    talk: 'Show care for people and the planet, ask for their view, and avoid talk of rank and hierarchy.',
    shadow: 'Endless meetings, “all views are equally valid”, intolerance of people seen as intolerant.',
    next: 'Seeing that differences in skill and stage are natural, and joining views up instead of rejecting some.',
    says: ['Everyone’s view is valid.', 'How will this affect the people who are left out?', 'Let’s decide this together.', 'We need to listen to all the voices.'],
  },
  {
    id: 'yellow', name: 'Yellow', theme: 'Systems and flexibility', focus: 'me', color: '#d9a400',
    worldview: 'The world is complex and always changing. Each earlier view is useful in its place; the question is what fits this situation.',
    values: 'Competence, knowledge, flexibility, what works, freedom that doesn’t harm others.',
    seen: 'Some systems thinkers, designers, scientists and leaders; still fairly rare.',
    conflict: 'Look at the whole system and what each side actually needs.',
    talk: 'Bring well-reasoned, big-picture thinking, give them space, and skip status games.',
    shadow: 'Detachment, impatience with others, seeming cold or aloof.',
    next: 'Feeling the connections between things as well as thinking them.',
    says: ['Each side is right about something.', 'It depends on the context.', 'What system is producing this problem?', 'Let’s design for the people we actually have, not ideal ones.'],
  },
  {
    id: 'turquoise', name: 'Turquoise', theme: 'Whole-earth view', focus: 'we', color: '#1aa79f',
    worldview: 'Everything is part of one living whole: mind and body, people and planet.',
    values: 'Global harmony, ecological and spiritual wholeness, the long term.',
    seen: 'Rare. Some spiritual teachers, ecologists and global thinkers.',
    conflict: 'Ask what serves the whole, not any one side.',
    talk: 'Speak about the big picture and long time spans, and how things connect.',
    shadow: 'Can seem vague or otherworldly, and hard to act on.',
    next: 'Graves left the model open-ended.',
    says: ['We are one planet, one system.', 'Think seven generations ahead.', 'My life and the whole are not separate.', 'Act for the whole, not just for one group.'],
  },
];

// ═════════════════════════ Kegan’s orders of mind ═════════════════════════

export type KeganOrder = {
  n: number; name: string; age: string;
  /** What they can step back and look at. */
  object: string;
  /** What they are embedded in and can't yet see. */
  subject: string;
  criticism: string; work: string; support: string;
};

export const KEGAN: KeganOrder[] = [
  { n: 1, name: 'Impulsive mind', age: 'Roughly ages 2 to 6',
    object: 'Reflexes and simple movements.', subject: 'Their own impulses and perceptions.',
    criticism: 'Feels like the world is ending, then is forgotten.', work: 'Not applicable.',
    support: 'Steady routines and calm limits.' },
  { n: 2, name: 'Imperial mind', age: 'Older children and teenagers, and some adults',
    object: 'Impulses: they can wait and plan.', subject: 'Their own needs, interests and wishes.',
    criticism: 'Asks “what will this cost me?”', work: 'Follows rules for the reward or to avoid punishment; others are mostly a means to an end.',
    support: 'Clear deals and consequences, plus chances to see how others feel.' },
  { n: 3, name: 'Socialized mind', age: 'Many adults',
    object: 'Their own needs: they can put others first.', subject: 'Relationships, roles and the expectations of people and groups that matter to them.',
    criticism: 'Feels it as a verdict on who they are.', work: 'Loyal, team-minded, does what is expected; struggles when two respected people want different things.',
    support: 'Ask “what do you think?” and wait. Help them notice their own view as separate from others’.' },
  { n: 4, name: 'Self-authoring mind', age: 'Some adults, usually after 30',
    object: 'Others’ expectations: they can weigh them against their own.', subject: 'Their own value system and identity.',
    criticism: 'Checks it against their own standards, keeps what fits.', work: 'Self-directed, sets their own agenda, holds a clear position.',
    support: 'Challenge their framework itself: “what would someone who sees it completely differently notice?”' },
  { n: 5, name: 'Self-transforming mind', age: 'A small minority of adults, usually after 40',
    object: 'Their own system of values: they see its limits.', subject: 'The ongoing process of reshaping themselves.',
    criticism: 'Welcomes it as a way to see their blind spots.', work: 'Holds several views at once, looks for contradictions, leads by learning.',
    support: 'Real partnership: people who will disagree with them openly.' },
];

// ═════════════════════════ Leadership action logics (Torbert & Rooke) ═════════════════════════

/** `pct` is the share of managers at each action logic in Rooke & Torbert’s sample (HBR, 2005). */
export const ACTION_LOGICS: { name: string; pct: number; strength: string; weakness: string }[] = [
  { name: 'Opportunist', pct: 5, strength: 'Good in emergencies and sales opportunities.', weakness: 'Wins any way possible; sees others as people to exploit; few people trust them.' },
  { name: 'Diplomat', pct: 12, strength: 'Glue in a team; helps people feel they belong.', weakness: 'Avoids conflict and rarely rocks the boat or gives hard feedback.' },
  { name: 'Expert', pct: 38, strength: 'Strong individual contributor; logic and expertise.', weakness: 'Perfectionist; sure they are right; dismisses others’ views.' },
  { name: 'Achiever', pct: 30, strength: 'Gets strategic goals done; good manager; open to feedback.', weakness: 'Can’t easily question the goals themselves.' },
  { name: 'Individualist', pct: 10, strength: 'Joins up competing views and styles; creative.', weakness: 'Can ignore key processes and people.' },
  { name: 'Strategist', pct: 4, strength: 'Leads change in people and organisations; invites challenge.', weakness: 'Rare and sometimes hard for others to follow.' },
  { name: 'Alchemist', pct: 1, strength: 'Leads society-wide change; at ease with paradox.', weakness: 'Very rare; works on time spans others can’t see.' },
];

// ═════════════════════════ Kohlberg’s stages of moral reasoning ═════════════════════════

export const KOHLBERG: { stage: number; level: string; name: string; logic: string; heinz: string; for: boolean }[] = [
  { stage: 1, level: 'Pre-conventional', name: 'Avoiding punishment', logic: 'Right is what you don’t get punished for.',
    heinz: 'He shouldn’t steal it, because he’ll be caught and sent to jail.', for: false },
  { stage: 2, level: 'Pre-conventional', name: 'Self-interest and fair deals', logic: 'Right is what gets you what you want; you scratch my back, I scratch yours.',
    heinz: 'He should steal it, because he needs his wife and his life would be worse without her.', for: true },
  { stage: 3, level: 'Conventional', name: 'Being a good person', logic: 'Right is what good people do and what others approve of.',
    heinz: 'He should steal it. A loving husband would do anything for his wife, and people would understand.', for: true },
  { stage: 4, level: 'Conventional', name: 'Law and order', logic: 'Right is doing your duty and keeping the rules that hold society together.',
    heinz: 'He shouldn’t steal it. If everyone broke the law whenever they felt like it, society would fall apart.', for: false },
  { stage: 5, level: 'Post-conventional', name: 'Social contract', logic: 'Laws are agreements to protect people’s rights and can be changed when they fail to.',
    heinz: 'He should steal it. Laws exist to protect life; a rule that lets someone die for profit has failed, and should be changed.', for: true },
  { stage: 6, level: 'Post-conventional', name: 'Universal principles', logic: 'Right follows principles like justice and human dignity, which apply to everyone, even above the law.',
    heinz: 'He should steal it, and he’d be right to do the same for a stranger: a human life matters more than property.', for: true },
];

/** Shown in this (mixed) order so the stages aren’t obvious. */
export const HEINZ_ORDER = [3, 0, 5, 1, 4, 2];

// ═════════════════════════ Hawkins’ Map of Consciousness ═════════════════════════

export const HAWKINS: [name: string, value: number][] = [
  ['Shame', 20], ['Guilt', 30], ['Apathy', 50], ['Grief', 75], ['Fear', 100], ['Desire', 125], ['Anger', 150], ['Pride', 175],
  ['Courage', 200], ['Neutrality', 250], ['Willingness', 310], ['Acceptance', 350], ['Reason', 400], ['Love', 500], ['Joy', 540], ['Peace', 600], ['Enlightenment', 700],
];

// ═════════════════════════ How the maps roughly line up ═════════════════════════

export const ALIGN: { spiral: SpiralId; piaget: string; maslow: string; kegan: string; logic: string; kohlberg: string }[] = [
  { spiral: 'purple', piaget: 'Preoperational', maslow: 'Safety', kegan: '1–2', logic: '—', kohlberg: '1' },
  { spiral: 'red', piaget: 'Preoperational to concrete', maslow: 'Safety', kegan: '2', logic: 'Opportunist', kohlberg: '1–2' },
  { spiral: 'blue', piaget: 'Concrete operational', maslow: 'Belonging', kegan: '3', logic: 'Diplomat, Expert', kohlberg: '3–4' },
  { spiral: 'orange', piaget: 'Formal operational', maslow: 'Esteem', kegan: '4', logic: 'Achiever', kohlberg: '4–5' },
  { spiral: 'green', piaget: 'Early post-formal', maslow: 'Self-actualisation', kegan: '4–5', logic: 'Individualist', kohlberg: '5' },
  { spiral: 'yellow', piaget: 'Post-formal', maslow: 'Self-actualisation', kegan: '5', logic: 'Strategist', kohlberg: '5–6' },
  { spiral: 'turquoise', piaget: 'Post-formal', maslow: 'Self-transcendence', kegan: '5', logic: 'Alchemist', kohlberg: '6' },
];

// ═════════════════════════ Read: how much complexity can they hold? (after Kegan) ═════════════════════════

/** Each option is tagged with the order of mind it suggests (2–5). */
export const COMPLEXITY_QS: { q: string; options: [order: number, text: string][] }[] = [
  { q: 'When they are criticised, they usually…', options: [
    [3, 'Feel hurt and shaken, as if it says who they are.'],
    [5, 'Get curious about what it shows about their own blind spots.'],
    [2, 'Get defensive, or worry mainly about what it will cost them.'],
    [4, 'Check it against their own standards, accept what fits and drop the rest.'],
  ] },
  { q: 'When two people they respect disagree, they…', options: [
    [4, 'Weigh up both views and decide for themselves.'],
    [2, 'Side with whoever helps them most.'],
    [5, 'Look for what each side sees that the other misses, including their own view.'],
    [3, 'Feel torn and anxious, wanting both to be happy.'],
  ] },
  { q: 'Rules, to them, are…', options: [
    [5, 'Products of a system that people can redesign together.'],
    [3, 'What good people follow; breaking them means letting others down.'],
    [4, 'Useful tools they follow when the rules fit their principles.'],
    [2, 'Things to follow when you might get caught.'],
  ] },
  { q: 'In an argument about politics or religion, they…', options: [
    [2, 'Argue to win, or avoid it if there’s nothing to gain.'],
    [4, 'Defend a well-thought-out view of their own.'],
    [3, 'Repeat what their group believes; disagreeing feels disloyal.'],
    [5, 'Hold their view lightly and ask how the other person came to theirs.'],
  ] },
  { q: 'Their sense of who they are comes mostly from…', options: [
    [3, 'Their relationships and the roles others expect of them.'],
    [2, 'What they want and what they can get.'],
    [5, 'An ongoing questioning of their own values and identity.'],
    [4, 'Their own values and goals.'],
  ] },
];

// ═════════════════════════ Values: moral foundations ═════════════════════════

export type FoundationId = 'care' | 'fairness' | 'loyalty' | 'authority' | 'sanctity' | 'liberty';

export const FOUNDATIONS: { id: FoundationId; name: string; opposite: string; about: string; frame: string; words: string; avoid: string; items: string[] }[] = [
  { id: 'care', name: 'Care', opposite: 'harm', about: 'Protecting people from suffering, especially the weak.',
    frame: 'Show who gets hurt and who is protected.', words: 'protect, safe, vulnerable, children, suffering, kindness', avoid: 'Sounding cold or purely about money.',
    items: ['Protecting people who can’t protect themselves matters more than almost anything.', 'It upsets me to see anyone, even a stranger, being hurt.'] },
  { id: 'fairness', name: 'Fairness', opposite: 'cheating', about: 'Equal rights and chances, and people getting what they deserve.',
    frame: 'Show how it gives everyone a fair shot or stops cheating.', words: 'fair, equal, rights, justice, earned, honest', avoid: 'Anything that looks like special treatment.',
    items: ['Everyone should get the same rights and the same chances.', 'When some people get far more than they have earned, something is wrong.'] },
  { id: 'loyalty', name: 'Loyalty', opposite: 'betrayal', about: 'Standing by your family, community and country.',
    frame: 'Show how it strengthens “us”: our family, community or country.', words: 'together, our community, proud, stand by, our people', avoid: 'Seeming to side with outsiders against the group.',
    items: ['People should stand by their family, community and country, even when it’s hard.', 'Betraying your own group is one of the worst things you can do.'] },
  { id: 'authority', name: 'Authority', opposite: 'subversion', about: 'Respect for tradition, elders, roles and order.',
    frame: 'Show how it keeps order, respects tradition or follows proper process.', words: 'respect, order, duty, tradition, stability, responsibility', avoid: 'Mocking traditions or leaders they respect.',
    items: ['Respect for parents, elders and tradition holds society together.', 'Without clear rules and leaders, things fall apart.'] },
  { id: 'sanctity', name: 'Sanctity', opposite: 'degradation', about: 'Keeping some things pure, sacred or decent.',
    frame: 'Show how it keeps something clean, pure or worthy of respect.', words: 'pure, sacred, clean, natural, dignity, decent', avoid: 'Anything that seems to cheapen what they hold sacred.',
    items: ['Some things are sacred and shouldn’t be mocked or sold, whatever people say.', 'People should live in a clean, decent way, not just do whatever they feel like.'] },
  { id: 'liberty', name: 'Liberty', opposite: 'oppression', about: 'Freedom from being controlled or bullied, by people or the state.',
    frame: 'Show how it protects people’s freedom to choose.', words: 'freedom, choice, independence, your own life, no one controlling you', avoid: 'Sounding like a new rule imposed from above.',
    items: ['People should be free to live as they choose, as long as they don’t harm others.', 'I resent anyone, including the government, telling people how to live.'] },
];

// ═════════════════════════ Values: two-axis political map ═════════════════════════

/** `axis` is economic (+ = free market) or social (+ = authority); `sign` says which way agreeing pushes. */
export const COMPASS: { text: string; axis: 'econ' | 'social'; sign: 1 | -1 }[] = [
  { text: 'Businesses should be free to set prices and wages with little government control.', axis: 'econ', sign: 1 },
  { text: 'A strong leader who gets things done matters more than debates and checks on power.', axis: 'social', sign: 1 },
  { text: 'The rich should pay a much bigger share of tax to fund services for everyone.', axis: 'econ', sign: -1 },
  { text: 'Adults should be free to say things that offend others, short of inciting harm.', axis: 'social', sign: -1 },
  { text: 'Essential services like healthcare and electricity are best run by the government.', axis: 'econ', sign: -1 },
  { text: 'The state should promote one shared set of values and traditions.', axis: 'social', sign: 1 },
  { text: 'Lower taxes and less regulation create more jobs than government schemes do.', axis: 'econ', sign: 1 },
  { text: 'What consenting adults do in private is none of the government’s business.', axis: 'social', sign: -1 },
  { text: 'Big gaps between rich and poor are a problem the government must fix.', axis: 'econ', sign: -1 },
  { text: 'Police and courts need more power, even if it means less freedom for everyone.', axis: 'social', sign: 1 },
];

export const AGREE = ['Strongly disagree', 'Disagree', 'Not sure', 'Agree', 'Strongly agree'];

// ═════════════════════════ Tools ═════════════════════════

export const LADDER: { name: string; what: string; example: string; down: string }[] = [
  { name: 'What happened', what: 'Everything that happened, as a camera would record it.', example: 'Ravi walked into the meeting 10 minutes late and sat down without a word.', down: 'What exactly did I see and hear?' },
  { name: 'What I noticed', what: 'The part of it I paid attention to.', example: 'He didn’t apologise.', down: 'What did I leave out? What would someone else have noticed?' },
  { name: 'Meaning I added', what: 'What I decided it meant.', example: 'He doesn’t think this meeting matters.', down: 'What else could it mean?' },
  { name: 'Assumptions', what: 'What I took for granted without checking.', example: 'He doesn’t respect my work.', down: 'What am I assuming? Have I asked him?' },
  { name: 'Conclusions', what: 'What I concluded about the person or situation.', example: 'He’s unreliable.', down: 'Could the same facts support a different conclusion?' },
  { name: 'Beliefs', what: 'The general belief this adds to.', example: 'People from that team never care.', down: 'Is this belief making me notice only some things?' },
  { name: 'Actions', what: 'What I do because of it.', example: 'I stop giving him important work.', down: 'What could I do that tests my view instead of acting on it?' },
];

export const POSITIONS: { name: string; how: string; ask: string[] }[] = [
  { name: '1. Me', how: 'Stand in your own shoes. Say “I”.', ask: ['What do I see, hear and feel?', 'What do I want from this?', 'What matters most to me here?'] },
  { name: '2. Them', how: 'Physically move to another chair. Become the other person and speak as “I”, in their words and tone.', ask: ['What am I (as them) seeing and hearing?', 'What am I afraid of? What do I want?', 'How does the first person look from here?'] },
  { name: '3. Fly on the wall', how: 'Step back to a neutral spot and watch both people as a calm, curious observer.', ask: ['What is happening between these two?', 'What does each one need that they aren’t getting?', 'What advice would I give each of them?'] },
  { name: '4. The whole system', how: 'Step further back: the family, team or community both belong to.', ask: ['What does the relationship itself need?', 'Who else is affected?', 'What would be best for everyone over the next year?'] },
];

export const HATS: { name: string; color: string; think: string; ask: string }[] = [
  { name: 'White', color: '#d9d9d9', think: 'Facts and information', ask: 'What do we know? What do we need to find out?' },
  { name: 'Red', color: '#e53935', think: 'Feelings and gut reactions', ask: 'How do I feel about this, without needing to justify it?' },
  { name: 'Black', color: '#4a4a4a', think: 'Caution and risks', ask: 'What could go wrong? Why might this not work?' },
  { name: 'Yellow', color: '#f2b600', think: 'Benefits and optimism', ask: 'What is good about this? Who would it help?' },
  { name: 'Green', color: '#2e9d4a', think: 'New ideas', ask: 'What else could we try? What if we did the opposite?' },
  { name: 'Blue', color: '#1e63d6', think: 'Managing the thinking', ask: 'Which hat do we need next? What have we decided?' },
];

export const EMPATHY: { name: string; ask: string[] }[] = [
  { name: 'Says', ask: ['What have they actually said, in their words?', 'What do they say to others about this?'] },
  { name: 'Thinks', ask: ['What might they be thinking but not saying?', 'What worries or hopes are on their mind?'] },
  { name: 'Does', ask: ['What do they actually do?', 'Where do their actions differ from their words?'] },
  { name: 'Feels', ask: ['What emotions might they be feeling?', 'What are they afraid of losing?'] },
];

export const TURING_STEPS = [
  'Write down the other side’s view as they would put it, in their own words and with their best reasons.',
  'Include what they care about most (their values), not just their conclusions.',
  'Leave out every hint that you disagree, and any word they would find loaded.',
  'Imagine someone who holds that view reading it. Would they say “yes, exactly”?',
  'Better still, show it to someone who holds that view and ask how close you got.',
];

// ═════════════════════════ Me: stages of thinking (Piaget and after) ═════════════════════════

export type ThinkingStage = {
  n: number; name: string; age: string;
  can: string; cant: string; test: string;
  /** How the stage still shows up in adults. */
  adult: string;
};

export const THINKING: ThinkingStage[] = [
  { n: 1, name: 'Sensorimotor', age: 'Birth to about 2',
    can: 'Learn through senses and movement; discover that things still exist when out of sight.', cant: 'Hold ideas in mind without seeing or touching them.',
    test: 'Hide a toy under a cloth: a young baby stops looking for it; after about 8 months they lift the cloth.',
    adult: 'Learning a physical skill, like swimming or driving, starts here: by doing, not by thinking.' },
  { n: 2, name: 'Preoperational', age: 'About 2 to 7',
    can: 'Use words, images and pretend play.', cant: 'See from another person’s point of view, or notice more than one feature at a time.',
    test: 'Pour juice from a short wide glass into a tall thin one: the child says there is now more juice.',
    adult: 'Under stress adults slip back: taking things personally, magical thinking (“if I worry, it won’t happen”), seeing one side only.' },
  { n: 3, name: 'Concrete operational', age: 'About 7 to 11',
    can: 'Reason logically about real, concrete things; sort, order and reverse steps.', cant: 'Reason about the hypothetical or the abstract.',
    test: 'Knows the juice is the same amount, because it could be poured back.',
    adult: 'Practical, rule-of-thumb thinking: “it worked last time, so do it again”.' },
  { n: 4, name: 'Formal operational', age: 'From about 11 or 12',
    can: 'Think about possibilities, test ideas systematically, reason from “if… then”.', cant: 'Easily accept that two different frameworks can both be partly right.',
    test: 'To find which of several switches lights a lamp, changes one at a time and keeps the rest fixed.',
    adult: 'Analytical, scientific thinking; not every adult uses it, and it is learned more than it unfolds.' },
  { n: 5, name: 'Post-formal', age: 'Some adults',
    can: 'Hold several views at once, see that truth can depend on context, find the right problem before solving it.', cant: 'Always decide quickly; it can feel slow or uncertain to others.',
    test: 'Asked about two historians who disagree, sees how each one’s sources and viewpoint shape their account.',
    adult: 'Wise, “it depends, and here is on what” thinking, especially about people and real-life dilemmas.' },
];

/** Puzzles about how you approach problems; each option is tagged with the stage (3–5) it reflects. */
export const PUZZLES: { q: string; options: [stage: number, text: string][] }[] = [
  { q: 'If all cats can bark, and Tom is a cat, can Tom bark?', options: [
    [3, 'No. Cats don’t bark.'],
    [4, 'Yes. If the first statement were true, it would follow.'],
  ] },
  { q: 'You have four switches and need to find which combination turns on a lamp. What do you do?', options: [
    [3, 'Flip them until something works.'],
    [4, 'Change one switch at a time and note what happens, then try them in pairs.'],
  ] },
  { q: 'Two respected historians give quite different accounts of the same war. What is most likely?', options: [
    [3, 'One of them is lying or got the facts wrong.'],
    [4, 'One is right. Check the evidence to find out which.'],
    [5, 'Each is partly right; their sources and viewpoint shape the story, and some claims are better supported than others.'],
  ] },
  { q: 'Your partner wants to move city for a job; you want to stay near family. How do you think about it?', options: [
    [3, 'Whoever’s reason is more practical should win.'],
    [4, 'Weigh the pros and cons and pick the option that scores best.'],
    [5, 'Look at what each wish is really about, look for a new option that meets both, and accept the answer may change over time.'],
  ] },
  { q: 'A project at work keeps failing. What is your first move?', options: [
    [3, 'Try harder, the same way.'],
    [4, 'Find the step that is failing and fix it.'],
    [5, 'Ask whether we are solving the right problem at all.'],
  ] },
  { q: 'Someone you love makes a choice you think is wrong. What do you think?', options: [
    [3, 'They are making a mistake and need to be told.'],
    [4, 'By my principles it’s wrong, but it’s their life.'],
    [5, 'From where they stand it may make sense; I can say what I see while knowing my view is also partial.'],
  ] },
];

// ═════════════════════════ Me: Maslow ═════════════════════════

export const MASLOW: { id: string; name: string; kind: 'deficiency' | 'growth'; covers: string; unmet: string }[] = [
  { id: 'body', name: 'Physical needs', kind: 'deficiency', covers: 'Sleep, food, health, rest, a roof.', unmet: 'Thinking shrinks to getting through the day; patience and judgement drop.' },
  { id: 'safety', name: 'Safety', kind: 'deficiency', covers: 'Money to live on, a stable job, physical and emotional safety, predictability.', unmet: 'The mind keeps scanning for threats; it is hard to plan ahead or take healthy risks.' },
  { id: 'belonging', name: 'Love and belonging', kind: 'deficiency', covers: 'Close relationships, family, friends, being part of a group.', unmet: 'Attention goes to fitting in and being liked; disagreeing feels dangerous.' },
  { id: 'esteem', name: 'Esteem', kind: 'deficiency', covers: 'Respect from others, self-respect, a sense of competence.', unmet: 'Thinking bends towards proving yourself, comparing, defending your image.' },
  { id: 'self', name: 'Self-actualisation', kind: 'growth', covers: 'Using your abilities, growing, doing what you are meant to do.', unmet: 'A sense of restlessness: life is fine but something is missing.' },
  { id: 'beyond', name: 'Self-transcendence', kind: 'growth', covers: 'Serving something beyond yourself: people, a cause, nature, the sacred.', unmet: 'Success can feel hollow; meaning feels thin.' },
];

/** Maslow’s description of the self-actualising people he studied (Motivation and Personality, 1954), shortened. */
export const SA_TRAITS = [
  'I see things as they are, even when it’s uncomfortable.',
  'I accept myself and others, flaws included.',
  'I am natural and spontaneous rather than playing a role.',
  'I care about problems outside myself, not just my own life.',
  'I am comfortable being alone and need some privacy.',
  'I can stay true to myself even when my surroundings disagree.',
  'Ordinary things still fill me with fresh appreciation.',
  'I sometimes have moments of awe or deep connection (“peak experiences”).',
  'I feel a kinship with people in general.',
  'I have a few very deep relationships rather than many shallow ones.',
  'I treat people as equals, whatever their status.',
  'I have a firm sense of right and wrong, and of means as well as ends.',
  'My humour is thoughtful rather than hurtful.',
  'I am creative in everyday life.',
  'I can see my own culture from the outside.',
];

// ═════════════════════════ Me: Wilber’s four quadrants ═════════════════════════

export const QUADRANTS: { id: 'I' | 'It' | 'We' | 'Its'; name: string; where: string; looks: string; truth: string; ask: string[]; who: string; example: string }[] = [
  { id: 'I', name: 'I · Inside me', where: 'Individual, inside', looks: 'Thoughts, feelings, intentions, beliefs, what it means to me.',
    truth: 'Is it sincere? Am I being honest with myself?', who: 'Therapists, artists, meditators and spiritual teachers start here.',
    ask: ['What am I thinking and feeling about this?', 'What story am I telling myself?', 'What do I really want?'],
    example: 'I’m afraid that if I try properly and fail, it proves I’m not good enough.' },
  { id: 'It', name: 'It · My body and behaviour', where: 'Individual, outside', looks: 'What I actually do, my body, brain, health, habits: what a camera or a scan would show.',
    truth: 'Is it true? Do the facts support it?', who: 'Doctors, coaches and behavioural scientists start here.',
    ask: ['What do I actually do, hour by hour?', 'How are my sleep, energy and health?', 'What habits trigger it?'],
    example: 'I sleep after 1 a.m. and check my phone every few minutes while studying.' },
  { id: 'We', name: 'We · Our culture', where: 'Collective, inside', looks: 'Shared values, relationships, family expectations, what “people like us” believe.',
    truth: 'Is it just? Do we understand each other?', who: 'Teachers, community workers, families and religions start here.',
    ask: ['What do the people around me expect or believe about this?', 'Which relationships help or hurt?', 'What is never said out loud?'],
    example: 'My family expects top marks, and my friends joke that studying is for losers.' },
  { id: 'Its', name: 'Its · Systems', where: 'Collective, outside', looks: 'Structures and systems: money, rules, technology, timetables, environment, laws.',
    truth: 'Does it fit and work? How does it function in the whole system?', who: 'Economists, engineers, planners and policymakers start here.',
    ask: ['What systems, rules or tools shape this?', 'What does it cost, and who decides?', 'What in the environment makes it easier or harder?'],
    example: 'Exams are all at the end of term, and my phone apps are designed to keep me scrolling.' },
];
