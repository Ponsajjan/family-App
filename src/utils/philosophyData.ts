/**
 * Content for the Philosophy Lab app: schools of thought (with a special focus on India),
 * feelings arranged on a mood meter, what each school says about a feeling (lenses),
 * and short practices to try.
 *
 * Wording is paraphrased unless a source reference is given; references point to the
 * traditional chapter/verse numbering so the reader can look them up.
 */

export type RegionId = 'india' | 'east-asia' | 'greco-roman' | 'abrahamic' | 'modern-west' | 'africa' | 'psychology';

export const REGIONS: { id: RegionId; label: string }[] = [
  { id: 'india', label: 'India' },
  { id: 'east-asia', label: 'China & East Asia' },
  { id: 'greco-roman', label: 'Greece & Rome' },
  { id: 'abrahamic', label: 'Middle East & Abrahamic' },
  { id: 'modern-west', label: 'Modern West' },
  { id: 'africa', label: 'Africa' },
  { id: 'psychology', label: 'Modern therapies' },
];

/** Sub-groups used for the India section. */
export const INDIAN_GROUPS = [
  { id: 'astika', label: 'Āstika: the six classical schools and Vedānta', note: 'Schools that accept the authority of the Vedas. Six are traditionally paired: Nyāya–Vaiśeṣika, Sāṃkhya–Yoga, Mīmāṃsā–Vedānta. Vedānta, rooted in the Upaniṣads, later split into several branches.' },
  { id: 'nastika', label: 'Nāstika: schools outside the Vedas', note: 'Schools that reject the authority of the Vedas, from strict ethics to strict materialism.' },
  { id: 'devotion', label: 'Epics, devotion and Tantra', note: 'Ideas that reached everyday life through the Gītā, devotional poetry and tantric practice.' },
  { id: 'tamil-sikh', label: 'Tamil and Sikh traditions', note: 'Ethics and philosophy written in Tamil and Punjabi, for householders as much as for monks.' },
  { id: 'modern-india', label: 'Modern Indian thinkers', note: 'Thinkers of the 19th and 20th centuries who reworked old ideas for a changing country.' },
] as const;
export type IndianGroup = typeof INDIAN_GROUPS[number]['id'];

export type School = {
  id: string;
  name: string;
  /** Name in the original language, when it differs. */
  native?: string;
  region: RegionId;
  group?: IndianGroup;
  era: string;
  people: string;
  texts?: string;
  /** The core idea in plain words. */
  core: string;
  /** What it suggests for difficult feelings. */
  feelings: string;
  practices?: string[];
};

export const SCHOOLS: School[] = [
  // ───────────────────────── India: āstika ─────────────────────────
  {
    id: 'nyaya', name: 'Nyāya', native: 'Logic', region: 'india', group: 'astika', era: 'c. 2nd century BCE onward',
    people: 'Akṣapāda Gautama, Vātsyāyana, Udayana, Gaṅgeśa', texts: 'Nyāya Sūtras',
    core: 'Suffering grows from wrong knowledge. Clear thinking frees us. Knowledge is valid only when it comes from a reliable source (pramāṇa): perception, inference, comparison or trustworthy testimony.',
    feelings: 'Check the thought behind the feeling. Did you see it, or are you guessing? A lot of distress rests on an inference that does not hold up.',
    practices: ['pramana'],
  },
  {
    id: 'vaisheshika', name: 'Vaiśeṣika', native: 'Distinctions', region: 'india', group: 'astika', era: 'c. 6th–2nd century BCE',
    people: 'Kaṇāda, Praśastapāda', texts: 'Vaiśeṣika Sūtra',
    core: 'Everything can be analysed into categories (padārtha) and, finally, tiny indivisible atoms (paramāṇu). One of the world’s earliest atomic theories.',
    feelings: 'Break a huge problem into its parts. A feeling that seems like one solid mass is usually several smaller things, each easier to handle.',
    practices: ['pramana'],
  },
  {
    id: 'samkhya', name: 'Sāṃkhya', native: 'Enumeration', region: 'india', group: 'astika', era: 'Roots c. 6th century BCE; Kārikā c. 4th century CE',
    people: 'Kapila, Īśvarakṛṣṇa', texts: 'Sāṃkhya Kārikā',
    core: 'Two realities: pure awareness (puruṣa) and nature (prakṛti). Nature is made of three qualities (guṇas): sattva (clarity), rajas (restless energy) and tamas (heaviness). Freedom comes from seeing that you are the witness, not the changing stuff of nature.',
    feelings: 'Feelings are movements of nature, mixes of the three guṇas. You can notice which one is strong right now and gently balance it.',
    practices: ['gunas', 'sakshi'],
  },
  {
    id: 'yoga', name: 'Yoga', region: 'india', group: 'astika', era: 'Sūtras c. 2nd century BCE–4th century CE',
    people: 'Patañjali, Vyāsa (commentary)', texts: 'Yoga Sūtras',
    core: '“Yoga is the stilling of the movements of the mind” (Yoga Sūtra 1.2). An eight-limbed path, from ethics and posture to breath, focus and absorption.',
    feelings: 'Five afflictions (kleśas) lie behind most distress: not seeing clearly, ego, clinging, aversion and fear of death (2.3). When a harmful thought arises, cultivate its opposite (2.33).',
    practices: ['pratipaksha', 'four-attitudes', 'pranayama'],
  },
  {
    id: 'mimamsa', name: 'Pūrva Mīmāṃsā', native: 'Inquiry', region: 'india', group: 'astika', era: 'c. 3rd–1st century BCE onward',
    people: 'Jaimini, Śabara, Kumārila Bhaṭṭa, Prabhākara', texts: 'Mīmāṃsā Sūtras',
    core: 'Dharma is the right action, and the world of action is real. Careful interpretation of duty and ritual, plus a strong theory of language and meaning.',
    feelings: 'When everything feels uncertain, do the next right duty well. Meaning comes from the action done properly, not from waiting to feel ready.',
  },
  {
    id: 'upanishads', name: 'Upaniṣadic thought', region: 'india', group: 'astika', era: 'c. 800–200 BCE',
    people: 'Yājñavalkya, Uddālaka Āruṇi, Gārgī, Maitreyī', texts: 'Bṛhadāraṇyaka, Chāndogya, Kaṭha and other Upaniṣads',
    core: 'The search for the self (ātman) and the ground of everything (brahman). “You are that” (tat tvam asi, Chāndogya 6.8.7). The root of all Vedānta.',
    feelings: 'What you most deeply are is not hurt by what passes through you. Feelings are like weather; the sky is not damaged by storms.',
    practices: ['neti-neti'],
  },
  {
    id: 'advaita', name: 'Advaita Vedānta', native: 'Non-dual Vedānta', region: 'india', group: 'astika', era: 'Gauḍapāda c. 6th century; Śaṅkara c. 8th century CE',
    people: 'Gauḍapāda, Ādi Śaṅkara, later Ramana Maharshi', texts: 'Brahma Sūtra commentary, Vivekacūḍāmaṇi (attributed)',
    core: 'Only brahman is ultimately real, and your true self is not different from it. The sense of being a small separate person is a mistake born of ignorance (avidyā).',
    feelings: 'Ask who is feeling this. Anger, fear and sadness are seen by awareness; awareness itself is not angry, afraid or sad.',
    practices: ['neti-neti', 'self-inquiry', 'sakshi'],
  },
  {
    id: 'vishishtadvaita', name: 'Viśiṣṭādvaita', native: 'Qualified non-dualism', region: 'india', group: 'astika', era: '11th–12th century CE',
    people: 'Rāmānuja, Yāmuna, Vedānta Deśika', texts: 'Śrī Bhāṣya',
    core: 'Souls and the world are real and form the “body” of God; they are distinct yet inseparable from God. Devotion and surrender (prapatti) are the way.',
    feelings: 'You do not have to carry everything alone. Do your part, then surrender the weight you cannot hold.',
  },
  {
    id: 'dvaita', name: 'Dvaita', native: 'Dualism', region: 'india', group: 'astika', era: '13th century CE',
    people: 'Madhvācārya', texts: 'Commentaries on the Brahma Sūtra and Gītā',
    core: 'God and individual souls are eternally distinct. Liberation comes through knowledge, devotion and grace.',
    feelings: 'Humility is a relief: you are not in charge of the whole universe, only of your own effort and devotion.',
  },
  // ───────────────────────── India: nāstika ─────────────────────────
  {
    id: 'buddhism', name: 'Early Buddhism', native: 'Theravāda and early schools', region: 'india', group: 'nastika', era: 'c. 5th century BCE onward',
    people: 'Siddhārtha Gautama (the Buddha), Sāriputta, Buddhaghosa', texts: 'Pāli Canon, Dhammapada',
    core: 'Four Noble Truths: there is suffering; it comes from craving; it can end; the Eightfold Path ends it. All things are impermanent, unsatisfying when clung to, and without a fixed self.',
    feelings: 'Pain is the first arrow; our reaction to it is the second arrow we fire at ourselves (Sallatha Sutta). Notice the feeling, let it be, and watch it change.',
    practices: ['second-arrow', 'noting', 'metta', 'five-remembrances'],
  },
  {
    id: 'madhyamaka', name: 'Madhyamaka', native: 'The Middle Way', region: 'india', group: 'nastika', era: 'c. 2nd century CE',
    people: 'Nāgārjuna, Āryadeva, Candrakīrti', texts: 'Mūlamadhyamakakārikā',
    core: 'Emptiness (śūnyatā): nothing exists on its own; everything arises dependent on other things. Avoids both “everything exists” and “nothing exists”.',
    feelings: 'The fixed story (“I am a failure”, “they are awful”) has no solid core. It depends on conditions, and conditions change.',
    practices: ['epoche'],
  },
  {
    id: 'yogacara', name: 'Yogācāra', native: 'Practice of yoga', region: 'india', group: 'nastika', era: 'c. 4th century CE',
    people: 'Asaṅga, Vasubandhu', texts: 'Thirty Verses (Triṃśikā)',
    core: 'Experience is shaped by consciousness. Habits plant “seeds” (bīja) in a storehouse mind that ripen into later experience.',
    feelings: 'Each time you act on a feeling you water that seed. Choose which seeds to water.',
    practices: ['metta'],
  },
  {
    id: 'jainism', name: 'Jainism', region: 'india', group: 'nastika', era: 'Mahāvīra c. 6th–5th century BCE; older roots',
    people: 'Mahāvīra, Pārśvanātha, Kundakunda, Umāsvāti', texts: 'Tattvārtha Sūtra, Āgamas',
    core: 'Non-harm (ahiṃsā), non-possessiveness (aparigraha) and many-sidedness (anekāntavāda): every truth is seen from a standpoint, so no single view is complete.',
    feelings: 'Four passions (kaṣāyas) bind the soul: anger, pride, deceit and greed. They are softened by forgiveness, humility, honesty and contentment. Every year Jains ask and give forgiveness: “Micchāmi dukkaḍaṃ.”',
    practices: ['anekanta', 'kshama'],
  },
  {
    id: 'charvaka', name: 'Cārvāka', native: 'Lokāyata', region: 'india', group: 'nastika', era: 'c. 6th century BCE onward',
    people: 'Bṛhaspati (traditional founder), Jayarāśi Bhaṭṭa', texts: 'Original sūtras lost; known through critics and Tattvopaplavasiṃha',
    core: 'Only what can be perceived is certain. No afterlife, no soul apart from the body. Enjoy this life wisely; it is the only one we know of.',
    feelings: 'Do not spoil the present with fear of imagined futures or worlds. Take simple, real pleasure seriously.',
  },
  {
    id: 'ajivika', name: 'Ājīvika', region: 'india', group: 'nastika', era: 'c. 5th century BCE',
    people: 'Makkhali Gosāla', texts: 'Lost; known through Buddhist and Jain sources',
    core: 'Strict fate (niyati): everything unfolds as it must, and effort cannot change it.',
    feelings: 'Even if you do not accept full fatalism, it is a useful reminder: much of what happened was never yours to control, so drop the self-blame.',
    practices: ['control'],
  },
  // ───────────────────────── India: devotion / Tantra ─────────────────────────
  {
    id: 'gita', name: 'Bhagavad Gītā', native: 'Song of the Lord', region: 'india', group: 'devotion', era: 'c. 2nd century BCE–2nd century CE',
    people: 'Kṛṣṇa and Arjuna in the Mahābhārata; commentators Śaṅkara, Rāmānuja, Tilak, Gandhi', texts: 'Bhagavad Gītā (700 verses)',
    core: 'Do your duty without clinging to its results (2.47). Three paths: action (karma), knowledge (jñāna) and devotion (bhakti). The wise one stays steady in pleasure and pain (sthitaprajña, 2.55–72).',
    feelings: '“Evenness of mind is called yoga” (2.48). Arjuna himself starts the Gītā paralysed by grief and fear; the whole text is a way out of that state.',
    practices: ['nishkama'],
  },
  {
    id: 'bhakti', name: 'Bhakti', native: 'Devotion', region: 'india', group: 'devotion', era: '6th century CE onward',
    people: 'Āḻvārs and Nāyaṉmārs, Basava, Kabir, Mirabai, Tulsidas, Chaitanya, Tukaram', texts: 'Tiruvāymoḻi, Tēvāram, Vacanas, Bījak, Rāmcaritmānas',
    core: 'Loving devotion matters more than ritual, caste or learning. The heart’s longing is itself the path.',
    feelings: 'Do not hide feelings: pour them out, in song, poem or prayer. Mirabai and Kabir turned longing and loneliness into some of India’s best-loved poetry.',
  },
  {
    id: 'kashmir-shaivism', name: 'Kashmir Śaivism', native: 'Trika, Pratyabhijñā', region: 'india', group: 'devotion', era: '9th–11th century CE',
    people: 'Vasugupta, Utpaladeva, Abhinavagupta, Kṣemarāja', texts: 'Śiva Sūtras, Vijñāna Bhairava Tantra, Tantrāloka',
    core: 'Everything is the free play of one consciousness (Śiva). Liberation is recognition (pratyabhijñā) of what you already are.',
    feelings: 'Do not suppress strong emotion: the Vijñāna Bhairava suggests resting attention on the raw energy of a feeling, or the pause between breaths.',
    practices: ['vbt-gap'],
  },
  // ───────────────────────── India: Tamil & Sikh ─────────────────────────
  {
    id: 'thirukkural', name: 'Thirukkural', native: 'Tirukkuṟaḷ', region: 'india', group: 'tamil-sikh', era: 'c. 1st century BCE–5th century CE',
    people: 'Thiruvalluvar', texts: '1,330 couplets on virtue, wealth and love',
    core: 'A practical, universal ethics for ordinary life: kindness, truthfulness, patience, gratitude and good work.',
    feelings: 'Whole chapters cover patience (forbearance) and not being angry. Anger harms the one who holds it. The way to answer harm is with kindness, and then forget both (Kural 314).',
    practices: ['kural-kindness'],
  },
  {
    id: 'saiva-siddhanta', name: 'Śaiva Siddhānta', region: 'india', group: 'tamil-sikh', era: 'Tirumantiram c. 6th–8th century; Meykaṇṭār 13th century',
    people: 'Tirumūlar, Meykaṇṭār, Umāpati Śivācārya', texts: 'Tirumantiram, Śivañāṉabōtam',
    core: 'Three realities: God (pati), the soul (paśu) and its bonds (pāśa). The deepest bond is āṇava, the ego-knot that makes the soul feel small and separate.',
    feelings: 'Hurt pride and shame are the ego-knot pulling tight. Loosening it, through love and service, loosens the pain.',
  },
  {
    id: 'sikh', name: 'Sikh philosophy', native: 'Gurmat', region: 'india', group: 'tamil-sikh', era: '15th century CE onward',
    people: 'Guru Nanak and the nine Gurus after him', texts: 'Guru Granth Sahib',
    core: 'One Creator (Ik Onkar). Three pillars: remember the Name (naam japna), earn honestly (kirat karni) and share (vand chhakna). Serve others (seva) and keep rising spirits (chardi kala).',
    feelings: 'Five “thieves” steal peace: lust, anger, greed, attachment and ego. Answer them with their opposites: contentment, compassion, humility, service. Chardi kala is optimism that does not depend on circumstances.',
    practices: ['chardi-kala'],
  },
  // ───────────────────────── India: modern ─────────────────────────
  {
    id: 'vivekananda', name: 'Swami Vivekananda', native: 'Practical Vedānta', region: 'india', group: 'modern-india', era: '1863–1902',
    people: 'Swami Vivekananda, Ramakrishna (teacher)', texts: 'Complete Works; Chicago addresses (1893)',
    core: 'Vedānta for daily life: every person is divine, so serving people is worship. Strength, fearlessness and self-belief.',
    feelings: 'Weakness and fear shrink us; remember your strength. “Arise, awake, and stop not till the goal is reached” (adapted from the Kaṭha Upaniṣad).',
  },
  {
    id: 'aurobindo', name: 'Sri Aurobindo', native: 'Integral Yoga', region: 'india', group: 'modern-india', era: '1872–1950',
    people: 'Sri Aurobindo, Mirra Alfassa (the Mother)', texts: 'The Life Divine, The Synthesis of Yoga',
    core: 'Consciousness is evolving; life itself, not escape from it, is the field of yoga. Equality of mind (samatā) is the foundation.',
    feelings: 'Meet both praise and insult with the same inner steadiness, then act from that steadiness.',
  },
  {
    id: 'ramana', name: 'Ramana Maharshi', region: 'india', group: 'modern-india', era: '1879–1950',
    people: 'Ramana Maharshi', texts: 'Who Am I? (Nāṉ Yār?)',
    core: 'Self-inquiry: trace every thought back to the “I” that has it, and rest as the awareness that remains.',
    feelings: 'When a feeling rises, ask “To whom does this arise?” The question turns attention from the story to the one who notices it.',
    practices: ['self-inquiry'],
  },
  {
    id: 'tagore', name: 'Rabindranath Tagore', region: 'india', group: 'modern-india', era: '1861–1941',
    people: 'Rabindranath Tagore', texts: 'Gitanjali, The Religion of Man, Sadhana',
    core: 'A humanism of harmony: between people, nature and the infinite. Freedom of mind and creativity matter more than narrow nationalism.',
    feelings: 'Fear and smallness ease in open spaces, art and nature. Make room for joy and beauty, even in hard times.',
  },
  {
    id: 'gandhi', name: 'Mahatma Gandhi', native: 'Satyāgraha', region: 'india', group: 'modern-india', era: '1869–1948',
    people: 'M. K. Gandhi', texts: 'Hind Swaraj, An Autobiography, his Gītā commentary',
    core: 'Truth-force (satyāgraha) and non-violence (ahiṃsā). Real self-rule (swaraj) starts with ruling yourself.',
    feelings: 'Gandhi spoke of learning to conserve anger: like heat stored and turned into power, controlled anger can drive firm, peaceful action.',
  },
  {
    id: 'ambedkar', name: 'B. R. Ambedkar', native: 'Navayāna', region: 'india', group: 'modern-india', era: '1891–1956',
    people: 'B. R. Ambedkar', texts: 'Annihilation of Caste, The Buddha and His Dhamma',
    core: 'Liberty, equality and fraternity, grounded in a rational, socially engaged Buddhism. “Educate, agitate, organise.”',
    feelings: 'Shame imposed by others’ hierarchies is not a truth about you. Self-respect is a right; injustice calls for reasoned, organised action, not self-blame.',
  },
  {
    id: 'krishnamurti', name: 'J. Krishnamurti', region: 'india', group: 'modern-india', era: '1895–1986',
    people: 'Jiddu Krishnamurti', texts: 'Freedom from the Known, The First and Last Freedom',
    core: 'Truth is a pathless land: no guru or system can give it. Choiceless awareness: observe without judging, comparing or running away.',
    feelings: 'Look at fear directly, without naming it or fighting it. Krishnamurti held that full attention without escape changes the fear itself.',
  },
  // ───────────────────────── China & East Asia ─────────────────────────
  {
    id: 'confucianism', name: 'Confucianism', region: 'east-asia', era: 'Confucius 551–479 BCE',
    people: 'Confucius, Mencius, Xunzi, Zengzi', texts: 'Analects, Mencius',
    core: 'Become a good person through relationships, learning and ritual: humaneness (ren), right conduct (li) and daily self-cultivation.',
    feelings: '“To make a mistake and not correct it: that is a real mistake” (Analects 15.30). Zengzi examined himself three times a day.',
    practices: ['three-examinations'],
  },
  {
    id: 'taoism', name: 'Taoism', native: 'Daoism', region: 'east-asia', era: 'c. 4th century BCE',
    people: 'Laozi, Zhuangzi', texts: 'Dao De Jing, Zhuangzi',
    core: 'Follow the Dao, the natural way. Effortless action (wu wei), simplicity and flexibility: water is soft yet wears away stone (Dao De Jing 78).',
    feelings: 'Do not force; flow around the obstacle. Good luck or bad luck? Often we cannot tell yet.',
    practices: ['sai-weng', 'water'],
  },
  {
    id: 'mohism', name: 'Mohism', region: 'east-asia', era: 'c. 470–391 BCE',
    people: 'Mozi', texts: 'Mozi',
    core: 'Impartial care (jian ai) for everyone, not only family or tribe. Against waste, war and empty ritual.',
    feelings: 'Envy and rivalry shrink when you widen your circle of care. Another’s good can be counted as good too.',
  },
  {
    id: 'wang-yangming', name: 'Wang Yangming', native: 'Neo-Confucian School of Mind', region: 'east-asia', era: '1472–1529',
    people: 'Wang Yangming', texts: 'Instructions for Practical Living (Chuanxi Lu)',
    core: 'Knowing and acting are one: to truly know the good is to do it. Everyone has innate knowing of the good (liangzhi).',
    feelings: 'Guilt and procrastination fade when knowing turns into doing. You already know the next right step.',
  },
  {
    id: 'zen', name: 'Chan / Zen Buddhism', region: 'east-asia', era: 'China from c. 6th century; Japan from 12th century',
    people: 'Bodhidharma, Huineng, Linji, Dōgen, Shunryu Suzuki', texts: 'Platform Sutra, Shōbōgenzō, koans',
    core: 'Direct experience over theory. Just sitting (zazen), ordinary mind, and beginner’s mind.',
    feelings: 'Be fully here with this one thing. Feelings are allowed to come and go while you sit.',
    practices: ['zazen'],
  },
  {
    id: 'tibetan', name: 'Mahāyāna mind training', native: 'Lojong (Tibet), from Indian masters', region: 'east-asia', era: 'Śāntideva c. 8th century; Atiśa 11th century',
    people: 'Śāntideva (from Nālandā, India), Atiśa, Tsongkhapa, the Dalai Lama', texts: 'Bodhicaryāvatāra, Seven-Point Mind Training',
    core: 'Train the mind to turn every difficulty into compassion. Developed from Indian Buddhist teachers who carried it to Tibet.',
    feelings: 'Śāntideva: if something can be fixed, why be upset? If it cannot be fixed, what use is being upset? (Bodhicaryāvatāra 6.10)',
    practices: ['shantideva', 'tonglen'],
  },
  {
    id: 'japanese-aesthetics', name: 'Wabi-sabi and mono no aware', region: 'east-asia', era: 'Japan, 12th–18th century',
    people: 'Sen no Rikyū, Motoori Norinaga', texts: 'Tea ceremony tradition, waka poetry',
    core: 'Beauty in what is imperfect, incomplete and passing. The gentle sadness of things (mono no aware) makes them precious.',
    feelings: 'Loss and imperfection are not failures of life: they are what make moments matter.',
    practices: ['wabi-sabi'],
  },
  // ───────────────────────── Greece & Rome ─────────────────────────
  {
    id: 'stoicism', name: 'Stoicism', region: 'greco-roman', era: 'c. 300 BCE–3rd century CE',
    people: 'Zeno of Citium, Epictetus, Seneca, Marcus Aurelius', texts: 'Enchiridion, Letters to Lucilius, Meditations',
    core: 'Some things are up to us (our judgements and actions), others are not. Live by reason and virtue; let the rest go.',
    feelings: '“People are disturbed not by things, but by their opinions about things” (Enchiridion 5). Change the judgement and the feeling changes.',
    practices: ['control', 'view-above', 'premeditatio', 'evening-review'],
  },
  {
    id: 'epicureanism', name: 'Epicureanism', region: 'greco-roman', era: 'c. 307 BCE onward',
    people: 'Epicurus, Lucretius, Philodemus', texts: 'Letter to Menoeceus, Principal Doctrines, On the Nature of Things',
    core: 'The good life is calm pleasure: freedom from pain and worry (ataraxia). Friends, simple food and clear thinking are enough.',
    feelings: 'Most fears (of gods, of death) are empty. “Death is nothing to us”: where death is, we are not.',
    practices: ['tetrapharmakos'],
  },
  {
    id: 'cynicism', name: 'Cynicism', region: 'greco-roman', era: 'c. 4th century BCE',
    people: 'Antisthenes, Diogenes of Sinope, Crates, Hipparchia', texts: 'Anecdotes in Diogenes Laërtius',
    core: 'Live simply and by nature; ignore status, wealth and convention.',
    feelings: 'Much shame and envy come from rules about status that you never agreed to. Need less, and you can lose less.',
    practices: ['cynic-need'],
  },
  {
    id: 'pyrrhonism', name: 'Pyrrhonian Scepticism', region: 'greco-roman', era: 'c. 360 BCE onward',
    people: 'Pyrrho of Elis, Sextus Empiricus', texts: 'Outlines of Pyrrhonism',
    core: 'For every argument there is an equal argument against it. Suspending judgement (epochē) brings calm. Pyrrho travelled to India with Alexander and is said to have met Indian sages there.',
    feelings: 'Your certainty that this is a disaster is a judgement. You can hold it more loosely: “maybe”.',
    practices: ['epoche'],
  },
  {
    id: 'socratic', name: 'Socrates and Plato', region: 'greco-roman', era: '5th–4th century BCE',
    people: 'Socrates, Plato', texts: 'Apology, Republic, Phaedo',
    core: '“The unexamined life is not worth living” (Apology 38a). Question your beliefs until you find what is true.',
    feelings: 'Socratic questioning, examining a belief instead of obeying it, is now a core tool of modern therapy.',
    practices: ['socratic'],
  },
  {
    id: 'aristotle', name: 'Aristotle', native: 'Virtue ethics', region: 'greco-roman', era: '384–322 BCE',
    people: 'Aristotle', texts: 'Nicomachean Ethics',
    core: 'Flourishing (eudaimonia) comes from virtue: the mean between too much and too little, built by practice.',
    feelings: 'Feelings are not bad in themselves. The skill is feeling them toward the right person, to the right degree, at the right time (Nicomachean Ethics II.9).',
    practices: ['golden-mean'],
  },
  {
    id: 'neoplatonism', name: 'Neoplatonism', region: 'greco-roman', era: '3rd century CE',
    people: 'Plotinus, Porphyry', texts: 'Enneads',
    core: 'All things flow from the One; the soul can return to it by turning inward toward beauty and goodness.',
    feelings: 'Plotinus: never stop working on your own statue, cutting away what is excess until the inner beauty shows (Enneads I.6.9).',
  },
  // ───────────────────────── Middle East & Abrahamic ─────────────────────────
  {
    id: 'sufism', name: 'Sufism', region: 'abrahamic', era: '8th century CE onward',
    people: 'Rabia of Basra, al-Ghazālī, Rumi, Hafez', texts: 'Masnavi, The Revival of the Religious Sciences',
    core: 'The path of love: polish the mirror of the heart until it reflects the divine.',
    feelings: 'Rumi’s poem “The Guest House” treats every feeling, even sorrow, as a visitor to welcome: it may be clearing you out for something new.',
    practices: ['guest-house'],
  },
  {
    id: 'falsafa', name: 'Islamic philosophy', native: 'Falsafa', region: 'abrahamic', era: '9th–12th century CE',
    people: 'al-Kindī, al-Fārābī, Ibn Sīnā (Avicenna), Ibn Rushd (Averroes)', texts: 'On Dispelling Sorrows (al-Kindī)',
    core: 'Reason and revelation working together; Greek philosophy carried forward and developed.',
    feelings: 'Al-Kindī wrote a whole treatise on dispelling sorrow: what we own is on loan, and the lender may take it back any time.',
    practices: ['al-kindi'],
  },
  {
    id: 'jewish', name: 'Jewish ethics and Musar', region: 'abrahamic', era: 'Hillel 1st century BCE; Maimonides 12th century; Musar 19th century',
    people: 'Hillel, Maimonides, Rabbi Israel Salanter', texts: 'Pirkei Avot, Mishneh Torah',
    core: 'Character traits (middot) can be trained, steering each toward a balanced middle path.',
    feelings: '“If I am not for myself, who will be for me? If I am only for myself, what am I? If not now, when?” (Pirkei Avot 1:14)',
  },
  {
    id: 'boethius', name: 'Christian philosophy', native: 'Augustine, Boethius, the contemplatives', region: 'abrahamic', era: '4th–15th century CE',
    people: 'Augustine, Boethius, Thomas Aquinas, Thomas à Kempis', texts: 'Confessions, The Consolation of Philosophy',
    core: 'The restless heart looks for rest in something lasting. Boethius, awaiting execution, wrote that Fortune’s wheel always turns.',
    feelings: 'Good and bad fortune both pass; what you are inside is not Fortune’s to give or take.',
  },
  // ───────────────────────── Modern West ─────────────────────────
  {
    id: 'spinoza', name: 'Spinoza', region: 'modern-west', era: '1632–1677',
    people: 'Baruch Spinoza', texts: 'Ethics',
    core: 'Everything is part of one nature. Freedom is understanding the causes that move us.',
    feelings: 'A passion stops being a passion as soon as we form a clear idea of it (Ethics V, Prop. 3). Understanding a feeling changes it.',
    practices: ['spinoza-understand'],
  },
  {
    id: 'kant', name: 'Kant', region: 'modern-west', era: '1724–1804',
    people: 'Immanuel Kant', texts: 'Groundwork of the Metaphysics of Morals',
    core: 'Act only on rules you could want everyone to follow. Treat people always as ends, never merely as means.',
    feelings: 'Guilt points to a duty. Repair what you can, and treat yourself with the same dignity you owe others.',
  },
  {
    id: 'utilitarianism', name: 'Utilitarianism', region: 'modern-west', era: '18th–19th century',
    people: 'Jeremy Bentham, John Stuart Mill', texts: 'Utilitarianism, Autobiography (Mill)',
    core: 'The right act brings the greatest happiness to the greatest number.',
    feelings: 'Mill describes his own breakdown at 20 and how poetry and feeling, not only logic, brought him back. Feelings need care too.',
  },
  {
    id: 'schopenhauer', name: 'Schopenhauer', region: 'modern-west', era: '1788–1860',
    people: 'Arthur Schopenhauer', texts: 'The World as Will and Representation',
    core: 'Life is driven by restless will, which causes suffering. Relief comes through art, compassion and quieting desire. He openly drew on the Upaniṣads and Buddhism.',
    feelings: 'In music or art you briefly step out of wanting. Compassion, seeing yourself in others, softens the ego.',
  },
  {
    id: 'nietzsche', name: 'Nietzsche', region: 'modern-west', era: '1844–1900',
    people: 'Friedrich Nietzsche', texts: 'The Gay Science, Twilight of the Idols',
    core: 'Create your own values; affirm life, including its pain. Amor fati: love your fate.',
    feelings: 'Could you want this moment, even the hard part, to return again and again? Turn suffering into strength.',
    practices: ['amor-fati'],
  },
  {
    id: 'existentialism', name: 'Existentialism', region: 'modern-west', era: '19th–20th century',
    people: 'Kierkegaard, Sartre, Simone de Beauvoir', texts: 'The Concept of Anxiety, Being and Nothingness, The Ethics of Ambiguity',
    core: 'Existence comes before essence: you are not born with a fixed purpose; you make yourself by your choices.',
    feelings: 'Kierkegaard called anxiety the dizziness of freedom. It can be a sign that a real choice is in front of you.',
  },
  {
    id: 'absurdism', name: 'Absurdism', region: 'modern-west', era: '20th century',
    people: 'Albert Camus', texts: 'The Myth of Sisyphus',
    core: 'We want meaning; the universe stays silent. Do not escape that gap: live fully and defiantly within it.',
    feelings: '“One must imagine Sisyphus happy.” Meaninglessness can be met with revolt, freedom and passion for the small things.',
    practices: ['sisyphus'],
  },
  {
    id: 'pragmatism', name: 'Pragmatism', region: 'modern-west', era: '19th–20th century',
    people: 'William James, John Dewey, C. S. Peirce', texts: 'The Will to Believe, Principles of Psychology',
    core: 'Judge ideas by their effects in practice. Some beliefs help make themselves true.',
    feelings: 'James noted that action and feeling go together: by changing what you do, you can change what you feel.',
  },
  {
    id: 'transcendentalism', name: 'Transcendentalism', region: 'modern-west', era: '1830s–1860s',
    people: 'Ralph Waldo Emerson, Henry David Thoreau', texts: 'Self-Reliance, Walden',
    core: 'Trust your own insight; find the divine in nature. Thoreau took the Bhagavad Gītā to Walden Pond.',
    feelings: 'Step outside. Simplicity and nature put worries in proportion.',
  },
  // ───────────────────────── Africa ─────────────────────────
  {
    id: 'ubuntu', name: 'Ubuntu', region: 'africa', era: 'Long-standing Southern African tradition',
    people: 'Popularised by Desmond Tutu, Nelson Mandela, Mogobe Ramose', texts: 'Oral tradition',
    core: '“Umuntu ngumuntu ngabantu”: a person is a person through other people.',
    feelings: 'Loneliness and shame shrink in community. Your worth and healing are shared, not solo projects.',
    practices: ['ubuntu-reach'],
  },
  {
    id: 'maat', name: 'Ancient Egyptian Maʿat', region: 'africa', era: 'c. 2500 BCE onward',
    people: 'Ptahhotep and other teachers', texts: 'The Instruction of Ptahhotep',
    core: 'Maʿat: truth, balance and cosmic order, kept by right speech and fair conduct.',
    feelings: 'Ptahhotep warns against pride in your knowledge and praises calm, measured speech, especially with someone who is angry.',
  },
  // ───────────────────────── Modern therapies ─────────────────────────
  {
    id: 'cbt', name: 'Cognitive therapy (CBT, REBT)', region: 'psychology', era: '1950s onward',
    people: 'Albert Ellis, Aaron T. Beck', texts: 'Reason and Emotion in Psychotherapy, Cognitive Therapy of Depression',
    core: 'Feelings follow from how we interpret events; testing those interpretations changes the feelings. Ellis credited Epictetus directly.',
    feelings: 'Write down the event, the thought and the feeling, then look for evidence and a more balanced thought. The Feel tab builds a page like this for you.',
    practices: ['socratic', 'pramana'],
  },
  {
    id: 'act', name: 'Acceptance and Commitment Therapy', region: 'psychology', era: '1980s onward',
    people: 'Steven C. Hayes', texts: 'Get Out of Your Mind and Into Your Life',
    core: 'Accept what you cannot control, step back from thoughts, and act on your values. Close to Buddhist and Stoic ideas.',
    feelings: 'You can have a thought without obeying it: “I’m having the thought that…”',
    practices: ['defusion'],
  },
  {
    id: 'logotherapy', name: 'Logotherapy', region: 'psychology', era: '1940s onward',
    people: 'Viktor Frankl', texts: 'Man’s Search for Meaning',
    core: 'The main human drive is the search for meaning. Even in suffering, you keep the freedom to choose your attitude.',
    feelings: 'Ask not “Why me?” but “What is this asking of me?”',
    practices: ['meaning'],
  },
  {
    id: 'mindfulness', name: 'Mindfulness-based therapies', region: 'psychology', era: '1979 onward',
    people: 'Jon Kabat-Zinn, Thich Nhat Hanh (teacher), Zindel Segal', texts: 'Full Catastrophe Living',
    core: 'Non-judging, present-moment attention, adapted from Buddhist vipassanā for hospitals and clinics.',
    feelings: 'Notice the feeling in the body, breathe with it, and let it change in its own time.',
    practices: ['noting', 'pranayama'],
  },
];

// ───────────────────────── Feelings (mood meter) ─────────────────────────

/** The four quadrants of a mood meter: energy (high/low) × pleasantness. */
export type Quadrant = 'red' | 'yellow' | 'blue' | 'green';

export const QUADRANTS: { id: Quadrant; label: string; hint: string; color: string }[] = [
  { id: 'red', label: 'High energy, unpleasant', hint: 'Angry, anxious, tense', color: '#ec4647' },
  { id: 'yellow', label: 'High energy, pleasant', hint: 'Excited, proud', color: '#f2a600' },
  { id: 'blue', label: 'Low energy, unpleasant', hint: 'Sad, lonely, flat', color: '#257de0' },
  { id: 'green', label: 'Low energy, pleasant', hint: 'Calm, grateful', color: '#00b894' },
];

export type Emotion = { id: string; name: string; quadrant: Quadrant; note: string };

export const EMOTIONS: Emotion[] = [
  { id: 'anger', name: 'Angry', quadrant: 'red', note: 'Something feels unfair or blocked.' },
  { id: 'anxiety', name: 'Anxious', quadrant: 'red', note: 'Worry about what might happen.' },
  { id: 'fear', name: 'Afraid', quadrant: 'red', note: 'A sense of threat or danger.' },
  { id: 'frustration', name: 'Frustrated', quadrant: 'red', note: 'Things are not going the way you want.' },
  { id: 'envy', name: 'Jealous', quadrant: 'red', note: 'Someone has what you want.' },
  { id: 'overwhelm', name: 'Overwhelmed', quadrant: 'red', note: 'Too much at once.' },
  { id: 'excited', name: 'Excited', quadrant: 'yellow', note: 'Looking forward to something.' },
  { id: 'proud', name: 'Proud', quadrant: 'yellow', note: 'You did well, or were praised.' },
  { id: 'sadness', name: 'Sad', quadrant: 'blue', note: 'Low, heavy, tearful.' },
  { id: 'grief', name: 'Grieving', quadrant: 'blue', note: 'Missing someone or something lost.' },
  { id: 'loneliness', name: 'Lonely', quadrant: 'blue', note: 'Cut off or not understood.' },
  { id: 'guilt', name: 'Guilty', quadrant: 'blue', note: 'You did something you regret.' },
  { id: 'shame', name: 'Ashamed', quadrant: 'blue', note: 'Feeling that you are not good enough.' },
  { id: 'empty', name: 'Empty', quadrant: 'blue', note: 'Nothing seems to mean much.' },
  { id: 'unmotivated', name: 'Unmotivated', quadrant: 'blue', note: 'Stuck, can’t get started.' },
  { id: 'calm', name: 'Calm', quadrant: 'green', note: 'Settled and at ease.' },
  { id: 'grateful', name: 'Grateful', quadrant: 'green', note: 'Thankful for what you have.' },
];

/** One school’s way of looking at a feeling. */
export type Lens = { school: string; idea: string; tryThis: string; practice?: string };

export const LENSES: Record<string, Lens[]> = {
  anger: [
    { school: 'thirukkural', idea: 'Valluvar gives a whole chapter to not being angry: anger burns the one who holds it before anyone else.', tryThis: 'Think of one kind act toward the person, even a small one, and imagine letting both their harm and your kindness be forgotten.', practice: 'kural-kindness' },
    { school: 'yoga', idea: 'When a harmful thought arises, cultivate its opposite (Yoga Sūtra 2.33). Feeding the angry thought makes it grow.', tryThis: 'Write the angry thought, then write its opposite and dwell on that for a minute.', practice: 'pratipaksha' },
    { school: 'stoicism', idea: 'It is your judgement that you were wronged that hurts you. Seneca’s greatest remedy for anger: delay.', tryThis: 'Wait before replying: an hour, or until tomorrow. Then ask what part of this is actually up to you.', practice: 'control' },
    { school: 'aristotle', idea: 'Anger is not wrong in itself. The skill is to be angry with the right person, to the right degree, at the right time, for the right reason.', tryThis: 'Rate how strong your anger is against how serious the event really was. Adjust toward the middle.', practice: 'golden-mean' },
    { school: 'gandhi', idea: 'Conserve anger like stored heat, and turn it into firm, peaceful action instead of an outburst.', tryThis: 'Name one calm, concrete step that would put this right.' },
  ],
  anxiety: [
    { school: 'gita', idea: 'You have a right to your work, but not to its fruits (Bhagavad Gītā 2.47). Worry lives in the fruits.', tryThis: 'Write what you will do, then write the outcome you are worried about, and consciously hand the outcome over.', practice: 'nishkama' },
    { school: 'tibetan', idea: 'Śāntideva: if it can be fixed, why worry? If it can’t be fixed, what use is worry? (Bodhicaryāvatāra 6.10)', tryThis: 'Ask: can anything be done about this? If yes, plan the first step. If no, practise letting go.', practice: 'shantideva' },
    { school: 'stoicism', idea: 'Separate what is up to you from what is not. Anxiety usually comes from trying to control the second list.', tryThis: 'Sort your worries into two columns and act only on the first.', practice: 'control' },
    { school: 'yoga', idea: 'Breath and mind move together. Slow the breath, especially the out-breath, and the mind follows.', tryThis: 'Breathe in for 4, out for 6, for two minutes.', practice: 'pranayama' },
    { school: 'buddhism', idea: 'The worry is a passing event in the mind, not a prediction. Name it and it loosens its grip.', tryThis: 'Silently label what arises: “worrying… planning… tightness in the chest…”', practice: 'noting' },
  ],
  fear: [
    { school: 'stoicism', idea: 'Rehearse the worst calmly (premeditatio malorum). Fear shrinks when you look at it directly.', tryThis: 'Picture the feared outcome, then ask: could I survive this? What would I do next?', practice: 'premeditatio' },
    { school: 'krishnamurti', idea: 'Do not run from fear or argue with it. Look at it with full attention, without naming or judging.', tryThis: 'For one minute, just watch the sensations of fear in your body, as if meeting them for the first time.' },
    { school: 'epicureanism', idea: 'Most fears are empty. Even death “is nothing to us”: where death is, we are not.', tryThis: 'Ask how much of this fear is about something real and present, and how much about an imagined future.', practice: 'tetrapharmakos' },
    { school: 'vivekananda', idea: 'Fear feeds on a sense of weakness. Remember the strength you already have.', tryThis: 'List three hard things you have already come through.' },
    { school: 'buddhism', idea: 'The Five Remembrances face ageing, illness, death and change head on, so they lose their power to ambush you.', tryThis: 'Read the five remembrances slowly and notice how you feel afterwards.', practice: 'five-remembrances' },
  ],
  frustration: [
    { school: 'stoicism', idea: '“What stands in the way becomes the way” (Marcus Aurelius, Meditations 5.20). The obstacle is a chance to practise patience or skill.', tryThis: 'Ask what this obstacle could train in you.', practice: 'view-above' },
    { school: 'taoism', idea: 'Nothing is softer than water, yet nothing beats it at wearing down the hard (Dao De Jing 78).', tryThis: 'Instead of pushing harder, find one way around the block.', practice: 'water' },
    { school: 'gita', idea: '“Evenness of mind is called yoga” (2.48): do your best and stay steady whether it works or not.', tryThis: 'Do the next step as well as you can, without checking the result for a while.', practice: 'nishkama' },
    { school: 'zen', idea: 'Beginner’s mind: drop how it “should” go and see how it actually is.', tryThis: 'Describe the situation as if you had never seen it before.' },
  ],
  envy: [
    { school: 'yoga', idea: 'Patañjali recommends gladness (muditā) toward those who are happy or successful (Yoga Sūtra 1.33).', tryThis: 'Silently wish them well, and notice that their good fortune takes nothing from you.', practice: 'four-attitudes' },
    { school: 'jainism', idea: 'Greed and possessiveness are passions that bind. Non-possessiveness (aparigraha) brings freedom.', tryThis: 'List what you already have that you would hate to lose.' },
    { school: 'stoicism', idea: 'Epictetus: if someone got the lettuce, they paid its price. You kept your coins (Enchiridion 25).', tryThis: 'Ask what they gave up to get it, and whether you would really pay that price.' },
    { school: 'cynicism', idea: 'Much of what we envy we do not need. Diogenes threw away his cup when he saw a child drink from his hands.', tryThis: 'Ask: would this actually make my days better, or does it just look good?', practice: 'cynic-need' },
  ],
  overwhelm: [
    { school: 'vaisheshika', idea: 'Break the whole into its parts. A huge mass of worry is made of small, separate pieces.', tryThis: 'List every piece separately, then circle the smallest one you can do now.' },
    { school: 'taoism', idea: 'A journey of a thousand miles begins beneath your feet (Dao De Jing 64). Do the great while it is still small.', tryThis: 'Do one small piece in the next ten minutes.' },
    { school: 'samkhya', idea: 'Overwhelm is rajas, restless energy, at full blast. Balance it with calm and order (sattva).', tryThis: 'Slow down on purpose: tidy one surface, then pick one task.', practice: 'gunas' },
    { school: 'zen', idea: 'When washing the dishes, just wash the dishes. Only one thing is happening right now.', tryThis: 'Give the next task your full attention for five minutes.', practice: 'zazen' },
    { school: 'mimamsa', idea: 'Do the duty in front of you, properly. You do not have to solve everything today.', tryThis: 'Name the one duty that matters most today.' },
  ],
  excited: [
    { school: 'gita', idea: 'Stay even in success and failure (2.48). Enjoy the high without needing it to last.', tryThis: 'Savour this, and note what you’ll do if it does not turn out as hoped.' },
    { school: 'buddhism', idea: 'Pleasant feelings are impermanent too. Enjoy them fully without clinging.', tryThis: 'Feel the excitement in your body for a minute, just as it is.' },
    { school: 'epicureanism', idea: 'Good pleasures are the ones that bring no pain after them.', tryThis: 'Ask whether this excitement leads somewhere you will be glad of tomorrow.' },
  ],
  proud: [
    { school: 'taoism', idea: 'Do the work, then do not dwell on it (Dao De Jing 2). Holding on to credit makes it heavy.', tryThis: 'Enjoy the achievement, and name who helped make it possible.' },
    { school: 'jainism', idea: 'Pride (māna) is one of the four passions that bind; humility (mārdava) loosens it.', tryThis: 'Notice what you still have to learn here.' },
    { school: 'sikh', idea: 'Ego (ahankar) is one of the five thieves; humility (nimrata) is its answer.', tryThis: 'Do a small act of service today with no credit attached.', practice: 'chardi-kala' },
    { school: 'stoicism', idea: 'Marcus Aurelius reminded himself how soon all fame is forgotten. That is freeing, not sad.', tryThis: 'Look at your success from far above.', practice: 'view-above' },
  ],
  sadness: [
    { school: 'buddhism', idea: 'The pain is the first arrow. Telling yourself you should not feel it is the second.', tryThis: 'Let the sadness be here without adding a story about it.', practice: 'second-arrow' },
    { school: 'samkhya', idea: 'Sadness is a movement in nature (prakṛti). You are the one who sees it, and the seer is not the seen.', tryThis: 'Watch the sadness like a cloud passing across the sky.', practice: 'sakshi' },
    { school: 'sufism', idea: 'Rumi treats sorrow as a guest who may be clearing your house for something new.', tryThis: 'Greet the feeling: “Welcome. What have you come to show me?”', practice: 'guest-house' },
    { school: 'sikh', idea: 'Chardi kala: rising spirits that do not wait for circumstances to improve.', tryThis: 'Name one small thing you can still look forward to today.', practice: 'chardi-kala' },
    { school: 'spinoza', idea: 'Understanding a feeling clearly changes it from something that happens to you into something you see.', tryThis: 'Write down what caused this sadness, as precisely as you can.', practice: 'spinoza-understand' },
  ],
  grief: [
    { school: 'buddhism', idea: 'Kisa Gotami, grieving her child, was asked to bring a mustard seed from a house where no one had died. She found none, and understood she was not alone.', tryThis: 'Remember that loss joins you to everyone who has ever loved.' },
    { school: 'gita', idea: 'As a person sheds worn-out clothes and puts on new ones, the self passes on (Bhagavad Gītā 2.22).', tryThis: 'Spend a moment with what of them still lives on in you.' },
    { school: 'falsafa', idea: 'Al-Kindī: what we love is on loan to us. Grief is the price of having had it at all.', tryThis: 'Write three things you are grateful you had with them.', practice: 'al-kindi' },
    { school: 'japanese-aesthetics', idea: 'Mono no aware: things are precious because they pass.', tryThis: 'Let yourself feel both the sadness and the beauty of what was.', practice: 'wabi-sabi' },
  ],
  loneliness: [
    { school: 'ubuntu', idea: 'A person is a person through other people. Reaching out is not weakness, it is how people are made.', tryThis: 'Send one message to someone, even just “thinking of you”.', practice: 'ubuntu-reach' },
    { school: 'bhakti', idea: 'The bhakti poets turned longing into song. The ache of loneliness is also a capacity for love.', tryThis: 'Write a few lines to someone or something you love, even if you never send them.' },
    { school: 'sikh', idea: 'Seva (selfless service) and sangat (good company) are the cure for isolation.', tryThis: 'Find one small way to help someone this week.' },
    { school: 'epicureanism', idea: 'Of all the things wisdom provides for a happy life, friendship is the greatest (Principal Doctrines 27).', tryThis: 'Plan one simple meal or walk with a friend.' },
    { school: 'advaita', idea: 'In the deepest sense, there is no “other”: “You are that.”', tryThis: 'Look at a stranger and remember they feel just as you do.', practice: 'self-inquiry' },
  ],
  guilt: [
    { school: 'jainism', idea: 'In pratikramaṇa you look back, admit the fault and ask forgiveness: “Micchāmi dukkaḍaṃ.”', tryThis: 'Name what you did, ask forgiveness (aloud or in writing), and forgive yourself too.', practice: 'kshama' },
    { school: 'confucianism', idea: '“To make a mistake and not correct it: that is a real mistake” (Analects 15.30).', tryThis: 'Write one action that would correct or repair it.', practice: 'three-examinations' },
    { school: 'stoicism', idea: 'Seneca reviewed his day every night and said: “See that you never do it again; this time I forgive you.”', tryThis: 'Do a short evening review, kindly.', practice: 'evening-review' },
    { school: 'wang-yangming', idea: 'Knowing the right thing and doing it are one. Guilt fades when knowing becomes action.', tryThis: 'Do the repair now, or schedule it.' },
  ],
  shame: [
    { school: 'ambedkar', idea: 'Shame imposed by other people’s hierarchies is not a truth about you. Self-respect is your right.', tryThis: 'Ask whose rule you are being measured by, and whether you agree with it.' },
    { school: 'cynicism', idea: 'Diogenes laughed at conventions of status and shame. Much shame is about rules no one should follow.', tryThis: 'Separate “I did something wrong” from “I broke an arbitrary rule”.' },
    { school: 'buddhism', idea: 'Loving-kindness (mettā) starts with yourself.', tryThis: 'Say to yourself: “May I be safe. May I be kind to myself.”', practice: 'metta' },
    { school: 'neoplatonism', idea: 'You are a statue still being carved, not a finished failure (Plotinus, Enneads I.6.9).', tryThis: 'Name one thing you are working on rather than one thing you are.' },
  ],
  empty: [
    { school: 'logotherapy', idea: 'Frankl: meaning can come from what you create, what you experience or love, and the attitude you take to suffering.', tryThis: 'Find one small meaning in each of the three today.', practice: 'meaning' },
    { school: 'gita', idea: 'Better your own duty done imperfectly than another’s done well (Bhagavad Gītā 3.35).', tryThis: 'Ask what is yours to do, not what looks impressive.' },
    { school: 'absurdism', idea: 'Camus: the universe is silent, yet “one must imagine Sisyphus happy.”', tryThis: 'Throw yourself fully into one ordinary thing today: a walk, a meal, a song.', practice: 'sisyphus' },
    { school: 'vivekananda', idea: 'Serving people is worship. Meaning comes back when you are useful to someone.', tryThis: 'Do one useful thing for someone today.' },
    { school: 'existentialism', idea: 'There is no meaning handed to you, so you are free to choose one.', tryThis: 'Choose one value to live by this week, and one act that expresses it.' },
  ],
  unmotivated: [
    { school: 'samkhya', idea: 'Heaviness is tamas. The answer is a little rajas: movement and energy.', tryThis: 'Stand up, move for two minutes, then start the smallest task.', practice: 'gunas' },
    { school: 'aristotle', idea: 'We become what we repeatedly do. Motivation often follows action, not the reverse.', tryThis: 'Do the task badly for five minutes.' },
    { school: 'wang-yangming', idea: 'You already know what to do; knowing is complete only in doing.', tryThis: 'Write the next physical action (“open the file”) and do just that.' },
    { school: 'pragmatism', idea: 'Action and feeling go together: change what you do and the feeling follows.', tryThis: 'Act as if you were motivated for ten minutes.' },
    { school: 'vivekananda', idea: '“Arise, awake, and stop not till the goal is reached.”', tryThis: 'Write the goal in one line and put it where you will see it.' },
  ],
  calm: [
    { school: 'yoga', idea: 'This is the mind settling (Yoga Sūtra 1.2). Notice what helped it settle.', tryThis: 'Write down what led to this calm, so you can return to it.' },
    { school: 'zen', idea: 'Just this. Nothing to add.', tryThis: 'Sit quietly for two minutes and enjoy it.', practice: 'zazen' },
    { school: 'epicureanism', idea: 'Ataraxia, untroubled calm, is the goal of life. You have it right now.', tryThis: 'Notice that, at this moment, nothing more is needed.' },
  ],
  grateful: [
    { school: 'stoicism', idea: 'Marcus Aurelius opens the Meditations with a list of people he is grateful to and what each taught him.', tryThis: 'Write one person and what they taught you.' },
    { school: 'sikh', idea: 'Share what you have (vand chhakna): gratitude grows when it is passed on.', tryThis: 'Share something today: time, food or thanks.' },
    { school: 'epicureanism', idea: 'Nothing is enough for someone to whom enough is too little.', tryThis: 'Name three things that are already enough.' },
  ],
};

// ───────────────────────── Practices ─────────────────────────

/** Interactive helper shown with some practices. */
export type PracticeKind = 'breath' | 'control' | 'remedy';

export type Practice = {
  id: string;
  name: string;
  schools: string[];
  minutes: number;
  /** Feelings it helps with (emotion ids). */
  for: string[];
  why: string;
  steps: string[];
  kind?: PracticeKind;
};

export const PRACTICES: Practice[] = [
  // India
  {
    id: 'pranayama', name: 'Slow breathing (prāṇāyāma)', schools: ['yoga', 'mindfulness'], minutes: 3, for: ['anxiety', 'anger', 'fear', 'overwhelm'], kind: 'breath',
    why: 'Yoga treats breath as the bridge between body and mind. A longer out-breath calms the body.',
    steps: ['Sit upright and relax your shoulders.', 'Breathe in through the nose for 4 counts.', 'Breathe out slowly for 6 counts.', 'Follow the circle below for a few minutes.'],
  },
  {
    id: 'pratipaksha', name: 'Cultivate the opposite (pratipakṣa bhāvanā)', schools: ['yoga'], minutes: 5, for: ['anger', 'envy', 'shame', 'sadness'],
    why: 'Yoga Sūtra 2.33: when disturbed by harmful thoughts, cultivate their opposites.',
    steps: ['Notice and name the harmful thought (“I hate them”, “I’m useless”).', 'Write its opposite (“I wish them peace”, “I am learning”).', 'Recall a real moment that fits the opposite.', 'Stay with that memory for a minute and feel it in your body.'],
  },
  {
    id: 'four-attitudes', name: 'The four attitudes (Yoga Sūtra 1.33)', schools: ['yoga', 'buddhism'], minutes: 5, for: ['envy', 'anger', 'loneliness'],
    why: 'Patañjali’s recipe for a clear mind: friendliness to the happy, compassion to the suffering, gladness for the good, and calm indifference to the harmful. The same four appear in Buddhism.',
    steps: ['Think of someone who is happy: offer them friendliness (maitrī).', 'Think of someone who is suffering: offer compassion (karuṇā).', 'Think of someone doing good or succeeding: feel gladness (muditā).', 'Think of someone behaving badly: let go and keep your peace (upekṣā).'],
  },
  {
    id: 'gunas', name: 'Guṇa check', schools: ['samkhya', 'gita'], minutes: 3, for: ['overwhelm', 'unmotivated', 'anxiety', 'anger'],
    why: 'Sāṃkhya says every state is a mix of three qualities. Name the strongest one, then add a little of what is missing.',
    steps: ['Rajas (restless, racing, agitated)? Add sattva: slow down, breathe, tidy, simplify.', 'Tamas (heavy, dull, stuck)? Add rajas: move, get light and fresh air, start something tiny.', 'Sattva (clear, calm)? Protect it: do the important task now.', 'Choose one action and do it for five minutes.'],
  },
  {
    id: 'sakshi', name: 'The witness (sākṣī bhāva)', schools: ['samkhya', 'advaita'], minutes: 5, for: ['sadness', 'anger', 'anxiety', 'shame'],
    why: 'In Sāṃkhya and Vedānta you are the one who sees thoughts and feelings, not the thoughts and feelings themselves.',
    steps: ['Sit and notice what you are feeling.', 'Say inwardly: “Sadness is here” instead of “I am sad”.', 'Notice that the one who sees the feeling is calm and unchanged.', 'Rest as that seeing for a few breaths.'],
  },
  {
    id: 'self-inquiry', name: 'Who am I? (ātma vicāra)', schools: ['ramana', 'advaita'], minutes: 10, for: ['loneliness', 'anger', 'empty', 'anxiety'],
    why: 'Ramana Maharshi’s method: trace every thought back to the “I” that has it.',
    steps: ['When a thought or feeling comes, ask: “To whom does this come?”', 'The answer is “to me”. Then ask: “Who am I?”', 'Do not answer with words; just turn attention toward the sense of “I”.', 'Rest there. When thoughts return, ask again.'],
  },
  {
    id: 'neti-neti', name: 'Not this, not this (neti neti)', schools: ['upanishads', 'advaita'], minutes: 5, for: ['shame', 'sadness', 'empty'],
    why: 'From the Bṛhadāraṇyaka Upaniṣad: find the self by setting aside everything it is not.',
    steps: ['Notice your body. “I am aware of it, so I am not only this.”', 'Notice your feeling. “I am aware of it, so I am not only this.”', 'Notice your thoughts and labels (“failure”, “lonely”). “Not this, not this.”', 'Rest in what remains: plain awareness.'],
  },
  {
    id: 'nishkama', name: 'Act without clinging (niṣkāma karma)', schools: ['gita'], minutes: 5, for: ['anxiety', 'frustration', 'fear', 'excited'],
    why: 'Bhagavad Gītā 2.47: your right is to the work, never to its results.',
    steps: ['Write the outcome you are worried about.', 'Write what is actually in your hands: your effort, preparation and conduct.', 'Offer the outcome away: say “The result is not mine to hold.”', 'Now give the work your full effort.'],
  },
  {
    id: 'anekanta', name: 'Many-sided view (anekāntavāda)', schools: ['jainism'], minutes: 10, for: ['anger', 'frustration', 'envy', 'guilt'],
    why: 'The blind men and the elephant: each touches one part and is partly right. Jain logic says every claim is true “in some respect” (syāt).',
    steps: ['Describe what happened from your side.', 'Describe it honestly from the other person’s side.', 'Describe it as a fair stranger would.', 'Describe it as you might see it a year from now.', 'Notice: in some respect, each of these is true.'],
  },
  {
    id: 'kshama', name: 'Ask and give forgiveness (kṣamāpanā)', schools: ['jainism'], minutes: 5, for: ['guilt', 'anger', 'shame'],
    why: 'Jains end the festival of Paryuṣaṇa by asking forgiveness from all beings: “Micchāmi dukkaḍaṃ”, may any harm I caused be undone.',
    steps: ['Name one person you hurt, and how.', 'Ask forgiveness: in person, by message, or in writing for yourself.', 'Name one person who hurt you, and forgive them in your mind.', 'Finally, forgive yourself.'],
  },
  {
    id: 'pramana', name: 'Evidence check (pramāṇa)', schools: ['nyaya', 'cbt'], minutes: 5, for: ['anxiety', 'shame', 'anger', 'fear'],
    why: 'Nyāya accepts knowledge only from valid sources. Most painful thoughts are inferences we never checked.',
    steps: ['Write the thought (“They’re ignoring me on purpose”).', 'Perception: what did you directly see or hear?', 'Inference: what are you concluding from it? List two other explanations.', 'Testimony: who told you this, and how reliable are they?', 'Rewrite the thought so it says only what you actually know.'],
  },
  {
    id: 'vbt-gap', name: 'The pause between breaths', schools: ['kashmir-shaivism'], minutes: 5, for: ['anger', 'anxiety', 'excited'],
    why: 'The Vijñāna Bhairava Tantra gives 112 ways to rest in awareness. Its first: notice the turning point between the in-breath and out-breath.',
    steps: ['Breathe naturally.', 'Notice the tiny pause at the top of the in-breath.', 'Notice the pause at the bottom of the out-breath.', 'When a strong feeling arises, rest your attention in that pause rather than in the story.'],
  },
  {
    id: 'kural-kindness', name: 'Answer harm with kindness', schools: ['thirukkural'], minutes: 5, for: ['anger', 'guilt'],
    why: 'Kural 314: the way to punish those who harm you is to shame them with kindness, and then forget both the harm and the kindness.',
    steps: ['Name the harm done to you.', 'Think of one kind act toward that person that costs you little.', 'Do it, or decide to do it.', 'Then let go of both: no scorekeeping.'],
  },
  {
    id: 'chardi-kala', name: 'Chardi kala and seva', schools: ['sikh'], minutes: 10, for: ['sadness', 'proud', 'loneliness', 'empty'],
    why: 'Sikh teaching pairs rising spirits (chardi kala) with selfless service (seva): optimism you practise with your hands.',
    steps: ['Say one thing you trust will be okay, whatever happens.', 'Choose one small act of service for someone else.', 'Do it without seeking credit.', 'Notice how your mood has changed.'],
  },
  // Buddhist and East Asian
  {
    id: 'second-arrow', name: 'The second arrow', schools: ['buddhism'], minutes: 3, for: ['sadness', 'anger', 'anxiety', 'shame'],
    why: 'In the Sallatha Sutta the Buddha compares pain to being shot by an arrow, and our reaction to firing a second arrow into the same wound.',
    steps: ['Name the first arrow: what actually happened, or the plain feeling.', 'Name the second arrow: what you are telling yourself about it (“this always happens”, “I shouldn’t feel this”).', 'Put the second arrow down. Let the first one simply hurt.', 'Notice whether the pain eases when it is not being added to.'],
  },
  {
    id: 'noting', name: 'Mental noting', schools: ['buddhism', 'mindfulness'], minutes: 5, for: ['anxiety', 'overwhelm', 'anger'],
    why: 'Labelling what arises, without judging, turns you from the actor into the observer.',
    steps: ['Sit and breathe normally.', 'Whatever arises, label it softly: “thinking”, “worrying”, “hearing”, “tightness”.', 'Do not follow the content; just note it and return to the breath.', 'Continue for a few minutes.'],
  },
  {
    id: 'metta', name: 'Loving-kindness (mettā)', schools: ['buddhism', 'yogacara'], minutes: 10, for: ['shame', 'loneliness', 'anger', 'envy'],
    why: 'From the Mettā Sutta: wish all beings well, starting where it is easiest.',
    steps: ['To yourself: “May I be safe. May I be well. May I be at ease.”', 'To someone you love.', 'To someone neutral, like a shopkeeper.', 'To someone difficult.', 'To all beings everywhere.'],
  },
  {
    id: 'five-remembrances', name: 'The five remembrances', schools: ['buddhism'], minutes: 3, for: ['fear', 'grief'],
    why: 'From the Upajjhatthana Sutta: face life’s facts calmly, so they stop ambushing you.',
    steps: ['I am of the nature to grow old.', 'I am of the nature to have ill health.', 'I am of the nature to die.', 'All that is dear to me will change and I will be parted from it.', 'My actions are my only true belongings.'],
  },
  {
    id: 'shantideva', name: 'Is there a remedy?', schools: ['tibetan'], minutes: 2, for: ['anxiety', 'frustration', 'fear'], kind: 'remedy',
    why: 'Śāntideva (Bodhicaryāvatāra 6.10): if it can be fixed, why be upset? If not, what use is being upset?',
    steps: ['Name the problem.', 'Ask: can anything be done about it?', 'If yes: write the first step and when you will do it.', 'If no: breathe, and let it go.'],
  },
  {
    id: 'tonglen', name: 'Taking and sending (tonglen)', schools: ['tibetan'], minutes: 10, for: ['grief', 'loneliness', 'sadness'],
    why: 'Tibetan mind training: breathe in others’ suffering, breathe out relief. It turns your own pain into a bridge to others.',
    steps: ['Breathe in your own pain, imagining it as heavy, dark smoke.', 'Breathe out lightness and relief toward yourself.', 'Widen it: breathe in the same pain for everyone who feels it right now.', 'Breathe out relief to all of them.'],
  },
  {
    id: 'three-examinations', name: 'Three daily examinations', schools: ['confucianism'], minutes: 3, for: ['guilt', 'proud'],
    why: 'Zengzi (Analects 1.4): “Each day I examine myself on three counts.”',
    steps: ['In working for others, was I faithful?', 'With friends, was I trustworthy?', 'Did I practise what I was taught?', 'Choose one thing to do better tomorrow.'],
  },
  {
    id: 'sai-weng', name: 'Good luck, bad luck, who knows?', schools: ['taoism'], minutes: 2, for: ['frustration', 'sadness', 'excited'],
    why: 'An old Chinese tale: a farmer’s horse runs away; neighbours say “bad luck”, he says “maybe”. It returns with wild horses: “maybe”. His son breaks a leg riding one: “maybe”. The army takes every healthy young man: “maybe”.',
    steps: ['Name the event you have labelled good or bad.', 'List two ways it could turn out the other way.', 'Say “maybe”, and wait to see.'],
  },
  {
    id: 'water', name: 'Be like water', schools: ['taoism'], minutes: 3, for: ['frustration', 'anger', 'overwhelm'],
    why: 'Water flows around rocks, takes the shape of any container, and still wears down stone (Dao De Jing 8, 78).',
    steps: ['Name what is blocking you.', 'Ask how water would get around it: lower, slower, a different path?', 'Choose one softer approach.', 'Try it, and keep the persistence.'],
  },
  {
    id: 'zazen', name: 'Just sitting (zazen)', schools: ['zen'], minutes: 10, for: ['overwhelm', 'calm', 'anxiety'],
    why: 'Dōgen’s shikantaza: sit without a goal. Let thoughts and feelings come and go.',
    steps: ['Sit upright, eyes half open, looking down.', 'Breathe naturally and count breaths 1 to 10, then start again.', 'When you lose count, notice and start again at 1. No blame.', 'Sit for as long as you planned.'],
  },
  {
    id: 'wabi-sabi', name: 'Find the beauty in the crack', schools: ['japanese-aesthetics'], minutes: 5, for: ['shame', 'grief', 'frustration'],
    why: 'Kintsugi repairs broken pottery with gold, making the break part of the beauty.',
    steps: ['Name something imperfect, broken or lost.', 'Ask what it shows that a perfect version could not.', 'Write one way the “crack” has shaped you for the better.'],
  },
  // Greece & Rome
  {
    id: 'control', name: 'Dichotomy of control', schools: ['stoicism', 'ajivika'], minutes: 5, for: ['anxiety', 'anger', 'frustration', 'fear'], kind: 'control',
    why: 'Epictetus opens the Enchiridion with it: some things are up to us, and some are not.',
    steps: ['List everything about the situation that is bothering you.', 'Sort each item: up to me, or not up to me.', 'Make a plan only for the “up to me” list.', 'For the rest, practise accepting it.'],
  },
  {
    id: 'view-above', name: 'The view from above', schools: ['stoicism'], minutes: 5, for: ['frustration', 'proud', 'anger', 'overwhelm'],
    why: 'Marcus Aurelius often pictured life from high above: cities, crowds and ages passing.',
    steps: ['Picture yourself in the room from the ceiling.', 'Rise above your town, then your country, then the Earth.', 'See billions of lives, each with their own worries.', 'Come back down. How big is your problem now?'],
  },
  {
    id: 'premeditatio', name: 'Rehearse the worst (premeditatio malorum)', schools: ['stoicism'], minutes: 5, for: ['fear', 'anxiety'],
    why: 'Seneca: what you have prepared for hits less hard.',
    steps: ['Name the outcome you fear.', 'Picture it calmly, as if it has already happened.', 'Ask: how would I cope? Who could help? What would I do next?', 'Name one thing you can do now to make it less likely or less painful.'],
  },
  {
    id: 'evening-review', name: 'Evening review', schools: ['stoicism', 'confucianism', 'jainism'], minutes: 5, for: ['guilt', 'proud', 'anger'],
    why: 'Seneca reviewed each day at bedtime (On Anger 3.36), like the Jain pratikramaṇa and Zengzi’s three examinations. The Write tab has a page for it.',
    steps: ['What did I do well today?', 'Where did I fall short, and what will I do next time?', 'Whom do I need to forgive, or ask forgiveness from?', 'Then let the day go.'],
  },
  {
    id: 'tetrapharmakos', name: 'The four-part cure (tetrapharmakos)', schools: ['epicureanism'], minutes: 2, for: ['fear', 'anxiety'],
    why: 'Epicurus’ teaching, summed up by Philodemus as a four-part medicine.',
    steps: ['Do not fear the gods.', 'Do not worry about death.', 'What is good is easy to get.', 'What is terrible is easy to endure.'],
  },
  {
    id: 'cynic-need', name: 'What can I do without?', schools: ['cynicism'], minutes: 3, for: ['envy', 'shame', 'overwhelm'],
    why: 'Diogenes owned almost nothing and was famously unworried. Each thing you don’t need is one less thing to fear losing.',
    steps: ['Name what you want or are afraid to lose.', 'Ask: what would my life be like without it, honestly?', 'Name one thing you already live well without.'],
  },
  {
    id: 'epoche', name: 'Suspend judgement (epochē)', schools: ['pyrrhonism', 'madhyamaka'], minutes: 3, for: ['anxiety', 'anger', 'shame'],
    why: 'The sceptic sets an argument against every argument until judgement is suspended, and calm follows.',
    steps: ['Write your judgement (“This is a disaster”).', 'Write the best argument against it.', 'Notice they balance each other.', 'Hold both loosely and say “it may be so, or not”.'],
  },
  {
    id: 'socratic', name: 'Socratic questions', schools: ['socratic', 'cbt'], minutes: 5, for: ['shame', 'anxiety', 'anger'],
    why: 'Socrates examined beliefs by questioning them. Modern cognitive therapy uses the same method.',
    steps: ['What exactly do I believe here?', 'What is the evidence for and against it?', 'What would I say to a friend who believed this?', 'Is there a fairer way to see it?'],
  },
  {
    id: 'golden-mean', name: 'Find the mean', schools: ['aristotle'], minutes: 3, for: ['anger', 'proud', 'fear'],
    why: 'Aristotle: every virtue sits between two extremes; courage between cowardice and recklessness.',
    steps: ['Name the feeling and how strong it is (0–10).', 'How serious is the situation, really (0–10)?', 'What would “too little” and “too much” look like here?', 'Choose a response in the middle.'],
  },
  // Abrahamic & modern
  {
    id: 'guest-house', name: 'Welcome the guest', schools: ['sufism'], minutes: 3, for: ['sadness', 'grief', 'anger', 'shame'],
    why: 'From Rumi’s image of being a guest house: every feeling is a visitor that will leave in time.',
    steps: ['Name the visitor (sadness, anger…).', 'Instead of pushing it out, say “Welcome”.', 'Ask what it might be here to show you.', 'Let it stay as long as it needs.'],
  },
  {
    id: 'al-kindi', name: 'Things on loan', schools: ['falsafa', 'stoicism'], minutes: 3, for: ['grief', 'sadness', 'envy'],
    why: 'Al-Kindī’s On Dispelling Sorrows: what we have is lent to us by the world, and the lender may ask for it back.',
    steps: ['Name what you lost or fear losing.', 'Remember it was always on loan.', 'Write what you were given while you had it.', 'Say thank you for the loan.'],
  },
  {
    id: 'spinoza-understand', name: 'Understand the feeling', schools: ['spinoza'], minutes: 5, for: ['sadness', 'anger', 'envy'],
    why: 'Spinoza: a passion stops being a passion once we form a clear idea of it.',
    steps: ['Name the feeling precisely.', 'List its causes: the event, your history, your body (tired? hungry?).', 'See it as a natural result of those causes, nothing mysterious.', 'Notice how its grip changes once it is understood.'],
  },
  {
    id: 'amor-fati', name: 'Love your fate (amor fati)', schools: ['nietzsche', 'stoicism'], minutes: 3, for: ['frustration', 'sadness', 'empty'],
    why: 'Nietzsche: want nothing to be different, not forward, not backward, not in all eternity.',
    steps: ['Name what happened.', 'Imagine choosing it, as if you had wanted it.', 'Ask what it makes possible that would not exist otherwise.'],
  },
  {
    id: 'sisyphus', name: 'Revolt and small joy', schools: ['absurdism'], minutes: 5, for: ['empty', 'unmotivated'],
    why: 'Camus: the struggle itself is enough to fill a heart.',
    steps: ['Admit it: there may be no grand meaning.', 'Choose one ordinary thing to do with full attention.', 'Do it with care, as an act of defiance.', 'Notice the small satisfaction.'],
  },
  {
    id: 'meaning', name: 'Three paths to meaning', schools: ['logotherapy'], minutes: 5, for: ['empty', 'grief', 'sadness'],
    why: 'Viktor Frankl, who survived the camps, saw meaning in three places.',
    steps: ['Creating: what can I make or give today?', 'Experiencing: whom or what can I love or enjoy today?', 'Attitude: if I can’t change this, how do I want to carry it?'],
  },
  {
    id: 'ubuntu-reach', name: 'Reach out', schools: ['ubuntu'], minutes: 5, for: ['loneliness', 'shame', 'sadness'],
    why: 'Ubuntu: we become ourselves through others, so healing is also shared.',
    steps: ['Name one person who would be glad to hear from you.', 'Send a short message: no need for a reason.', 'Offer something small: help, thanks or a question.'],
  },
  {
    id: 'defusion', name: '“I’m having the thought that…”', schools: ['act'], minutes: 2, for: ['shame', 'anxiety', 'sadness'],
    why: 'ACT: step back from a thought so it is something you have, not something you are.',
    steps: ['Write the thought: “I’m a failure.”', 'Rewrite it: “I’m having the thought that I’m a failure.”', 'Then: “I notice I’m having the thought that I’m a failure.”', 'Notice the distance that opens up.'],
  },
];

// ───────────────────────── Journaling helper ─────────────────────────
// The app never stores what you write: these methods and prompts are for your own notebook or notes app.

export type JournalWhen = 'morning' | 'evening' | 'anytime' | 'feeling';

export const JOURNAL_WHEN: { id: JournalWhen; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'evening', label: 'Evening' },
  { id: 'anytime', label: 'Anytime' },
  { id: 'feeling', label: 'After a strong feeling' },
];

export type JournalMethod = {
  id: string;
  name: string;
  /** Schools it comes from (may be empty for modern methods). */
  schools: string[];
  /** Origin when it is not one of the schools above. */
  source?: string;
  when: JournalWhen;
  minutes: number;
  idea: string;
  prompts: string[];
  /** Helper notes: how to get the most out of it. */
  tips: string[];
};

export const JOURNAL_METHODS: JournalMethod[] = [
  // India
  {
    id: 'gita-intention', name: 'Intention without clinging', schools: ['gita'], when: 'morning', minutes: 5,
    idea: 'Bhagavad Gītā 2.47: your right is to the work, never to its fruits. Set the work for the day and consciously let go of the result.',
    prompts: ['My work today is…', 'I will do it well by…', 'The result I am letting go of is…'],
    tips: ['Write the result down in plain words: naming it makes it easier to release.', 'At night, glance back: did you judge the day by the work or by the result?'],
  },
  {
    id: 'pratikramana', name: 'Pratikramaṇa: turning back', schools: ['jainism'], when: 'evening', minutes: 10,
    idea: 'Observant Jains review each day to admit faults and ask forgiveness, and do it for the whole year at Paryuṣaṇa: “Micchāmi dukkaḍaṃ”, may any harm I caused be undone.',
    prompts: ['Where did I cause harm today, in action, word or thought?', 'Which passion was behind it: anger, pride, deceit or greed?', 'Whom do I ask forgiveness from?', 'Whom do I forgive?'],
    tips: ['Small harms count: a sharp word or an impatient look.', 'If you can, end by sending one real apology.'],
  },
  {
    id: 'svadhyaya', name: 'Svādhyāya: read, copy, reflect', schools: ['yoga', 'thirukkural', 'buddhism'], when: 'anytime', minutes: 10,
    idea: 'Self-study is one of the five observances (niyamas) of the Yoga Sūtras (2.32, 2.44). Read one short passage, copy it by hand, and write what it says to your life now.',
    prompts: ['Copy the line or verse by hand.', 'What does it say, in my own words?', 'Where does it apply in my life this week?'],
    tips: ['One a day is plenty: a Thirukkural couplet, a Gītā verse or a Dhammapada verse.', 'Copying by hand slows you down enough to notice each word.'],
  },
  {
    id: 'sakshi-writing', name: 'Witness writing', schools: ['samkhya', 'advaita'], when: 'feeling', minutes: 10,
    idea: 'Write about yourself in the third person, using your name, as a calm witness (sākṣī) would. Psychology research on “distanced self-talk” finds this cools strong feelings too.',
    prompts: ['[My name] is feeling… because…', 'What [my name] can’t see right now is…', 'A wise friend would tell [my name]…'],
    tips: ['Use your name, not “I”. It feels odd at first; that distance is the point.'],
  },
  {
    id: 'karma-ledger', name: 'Action and result ledger', schools: ['gita'], when: 'anytime', minutes: 5,
    idea: 'Draw a line down the page. Left: what you did and how well. Right: what happened. The Gītā asks you to judge yourself by the left column only.',
    prompts: ['Left column: what I did, and how well I did it.', 'Right column: what happened as a result.', 'Which column have I been judging myself by?'],
    tips: ['Good after an exam, interview, pitch or difficult conversation.'],
  },
  {
    id: 'five-thieves', name: 'Five thieves check', schools: ['sikh'], when: 'evening', minutes: 5,
    idea: 'Sikh teaching names five thieves of peace: lust, anger, greed, attachment and ego (kaam, krodh, lobh, moh, ahankar). Note which one visited, and which virtue will guard the door.',
    prompts: ['Which thief visited today, and when?', 'What did it steal: time, peace, a relationship?', 'Which virtue will guard the door tomorrow: contentment, compassion, humility, love or truth?'],
    tips: ['Write the thief’s first letter in the margin. After a month you’ll see who visits most.'],
  },
  {
    id: 'guna-log', name: 'Guṇa log', schools: ['samkhya'], when: 'anytime', minutes: 2,
    idea: 'Three times a day, note which of the three qualities is strongest: sattva (clear), rajas (restless) or tamas (heavy). Over a week, patterns appear.',
    prompts: ['Morning: S, R or T? Why?', 'Afternoon: S, R or T? Why?', 'Night: S, R or T? Why?', 'What raised sattva today: sleep, food, company, work?'],
    tips: ['One letter is enough during the day; reflect at night.', 'Look back every Sunday for what tips you into rajas or tamas.'],
  },
  {
    id: 'unsent-letter', name: 'The unsent letter', schools: ['bhakti'], source: 'Also used in grief counselling', when: 'feeling', minutes: 15,
    idea: 'The bhakti poets poured longing into letters and songs to the beloved. Write to someone, living, gone or estranged, knowing you will never send it.',
    prompts: ['Dear…', 'What I wish you knew is…', 'What hurt, and what I’m grateful for…', 'What I want now is…'],
    tips: ['Don’t send it. Keep it, tear it up or burn it: the writing is the point.', 'Good for grief, anger and loneliness.'],
  },
  // Greece & Rome
  {
    id: 'stoic-morning', name: 'Morning preparation', schools: ['stoicism'], when: 'morning', minutes: 5,
    idea: 'Marcus Aurelius began his days expecting to meet difficult people (Meditations 2.1) and decided in advance how he would meet them.',
    prompts: ['What is ahead of me today?', 'Who or what might test me, and how do I want to respond?', 'Which virtue will I practise today: patience, courage, honesty or kindness?'],
    tips: ['Three lines is enough.', 'Write it before you check your phone.'],
  },
  {
    id: 'seneca-review', name: 'Seneca’s evening review', schools: ['stoicism'], when: 'evening', minutes: 5,
    idea: 'Each night Seneca examined his whole day, hiding nothing from himself, and then slept well (On Anger 3.36).',
    prompts: ['What bad habit did I resist today?', 'Where did I fall short?', 'In what way am I better than yesterday?', 'What will I do differently tomorrow?'],
    tips: ['Be a fair judge, not a harsh one. Seneca’s verdict was: “See that you never do it again; this time I forgive you.”'],
  },
  {
    id: 'fear-setting', name: 'Fear-setting', schools: ['stoicism'], source: 'Seneca’s premeditatio, popularised by Tim Ferriss', when: 'feeling', minutes: 15,
    idea: 'Seneca: “We suffer more often in imagination than in reality” (Letter 13). Put the fear on paper, in detail, so it can be handled.',
    prompts: ['Define: what are the worst things that could happen?', 'Prevent: what could make each one less likely?', 'Repair: if it happened, how would I recover, and who could help?', 'What does doing nothing cost me in six months? In a year?'],
    tips: ['Use three columns for define, prevent and repair.', 'Good before a big decision you keep putting off.'],
  },
  {
    id: 'commonplace', name: 'Commonplace book', schools: ['stoicism'], when: 'anytime', minutes: 5,
    idea: 'Seneca advised taking one thought each day to digest (Letter 2). Thinkers from Marcus Aurelius to the Renaissance kept books of lines worth keeping.',
    prompts: ['The line that struck me today (and where it came from).', 'Why it matters to me now.', 'One way to act on it.'],
    tips: ['Use the Schools tab: every school has an idea worth copying.'],
  },
  {
    id: 'socratic-dialogue', name: 'A dialogue with yourself', schools: ['socratic'], when: 'feeling', minutes: 10,
    idea: 'Plato wrote philosophy as conversations. Write one between two voices: your Feeling, and a calm Questioner.',
    prompts: ['Feeling: says what it believes.', 'Questioner: “How do you know that?”', 'Feeling: answers honestly.', 'Questioner: “What would you tell a friend who felt this?”', 'Keep going until both agree on something.'],
    tips: ['Let the Feeling speak freely: it is not on trial.'],
  },
  // Abrahamic & modern
  {
    id: 'examen', name: 'The Examen', schools: ['boethius'], source: 'Ignatius of Loyola, Spiritual Exercises', when: 'evening', minutes: 10,
    idea: 'A five-step evening reflection from the Jesuit tradition. It works whether or not you are religious.',
    prompts: ['Pause and become still.', 'Look back over the day with gratitude.', 'Notice the feelings that came up, and where.', 'Choose one moment and stay with it.', 'Look toward tomorrow: what do I hope for?'],
    tips: ['Move slowly through the day, like replaying a film.'],
  },
  {
    id: 'franklin-virtues', name: 'Virtue chart', schools: [], source: 'Benjamin Franklin, Autobiography', when: 'evening', minutes: 2,
    idea: 'Franklin tracked 13 virtues in a grid, focusing on one each week and marking a dot for every slip.',
    prompts: ['This week’s virtue is…', 'Draw a 7-day grid with your virtues as rows.', 'Tonight: a dot wherever I slipped.', 'At the end of the week: which row is cleanest?'],
    tips: ['Pick your own list: patience, honesty, kindness, focus…', 'The goal is fewer dots over time, not a perfect chart.'],
  },
  {
    id: 'thought-record', name: 'Thought record', schools: ['cbt', 'stoicism', 'nyaya'], when: 'feeling', minutes: 10,
    idea: 'Modern CBT’s main tool, built on Epictetus and close to Nyāya’s evidence check: separate the event, the thought and the feeling, then test the thought.',
    prompts: ['Situation: just the facts, as a camera would record them.', 'Feeling, and how strong (0–10).', 'The thought: what I told myself.', 'Evidence for it, and evidence against.', 'A more balanced thought.', 'Feeling now (0–10).'],
    tips: ['Facts first: no adjectives.', 'The Feel tab builds one of these for you.'],
  },
  {
    id: 'expressive', name: 'Expressive writing', schools: [], source: 'James Pennebaker, psychology research', when: 'feeling', minutes: 20,
    idea: 'Write your deepest thoughts and feelings about a hard experience for 15–20 minutes, three or four days in a row. One of the best-studied writing methods.',
    prompts: ['What happened, and how did it affect me?', 'What do I feel about it, really?', 'How is it connected to the rest of my life?'],
    tips: ['Ignore spelling and grammar. Don’t stop writing.', 'Feeling a bit low just after is normal; studies find people tend to feel better in the weeks after.', 'If it becomes too much, stop and talk to someone.'],
  },
  {
    id: 'morning-pages', name: 'Morning pages', schools: [], source: 'Julia Cameron, The Artist’s Way', when: 'morning', minutes: 20,
    idea: 'Three pages of handwriting, first thing, about anything at all. It empties the mind before the day fills it.',
    prompts: ['Write whatever is in your head, without stopping, for three pages.'],
    tips: ['Don’t reread them for a few weeks.', 'Boring is fine: “I don’t know what to write” counts.'],
  },
  {
    id: 'three-good', name: 'Three good things', schools: ['epicureanism'], source: 'Martin Seligman, positive psychology', when: 'evening', minutes: 5,
    idea: 'Write three things that went well and why. Epicurus would approve: the pleasures that last are simple ones, noticed.',
    prompts: ['Something good today, and why it happened.', 'A second good thing, and why.', 'A third good thing, and why.'],
    tips: ['Small is fine: a good cup of tea counts.', 'The “why” is the important part.'],
  },
  {
    id: 'haiku-moment', name: 'One moment, three lines', schools: ['japanese-aesthetics', 'zen'], when: 'anytime', minutes: 3,
    idea: 'Catch one passing moment in three short lines, in the spirit of haiku and mono no aware.',
    prompts: ['Line 1: where I was.', 'Line 2: what I noticed.', 'Line 3: what it made me feel.'],
    tips: ['Don’t count syllables unless you enjoy it.', 'Look for something small and passing: light, a sound, a face.'],
  },
];

/** A gentle first week, mixing traditions. */
export const WEEK_PLAN: { day: string; methods: string[] }[] = [
  { day: 'Monday', methods: ['stoic-morning', 'seneca-review'] },
  { day: 'Tuesday', methods: ['gita-intention', 'three-good'] },
  { day: 'Wednesday', methods: ['guna-log'] },
  { day: 'Thursday', methods: ['svadhyaya', 'five-thieves'] },
  { day: 'Friday', methods: ['commonplace', 'pratikramana'] },
  { day: 'Saturday', methods: ['haiku-moment', 'examen'] },
  { day: 'Sunday', methods: ['karma-ledger'] },
];

/** For when the page is blank. */
export const STARTERS = [
  'Right now I notice…',
  'What I keep avoiding is…',
  'The story I’m telling myself is…',
  'What is actually up to me here is…',
  'If I weren’t afraid, I would…',
  'A year from now, this will look like…',
  'What I need right now is…',
  'I’m grateful that…',
  'Today taught me…',
  'One small step I can take is…',
];

/** Helper notes on journaling well. */
export const JOURNAL_TIPS: { title: string; text: string }[] = [
  { title: 'Write for no one', text: 'A journal you might show someone becomes a performance. Keep it private, in a drawer or an app with a lock.' },
  { title: 'Small and regular', text: 'Three lines every day beat three pages once a month. Tie it to something you already do, like morning tea.' },
  { title: 'Facts, then feelings, then fixes', text: 'Write what happened first, then how you feel, and only then what to do. Jumping to fixes skips the understanding.' },
  { title: 'Paper or phone', text: 'Handwriting is slower, which helps reflection. Typing is fine if it means you actually do it.' },
  { title: 'Your own language', text: 'Write in whatever language you feel in: Tamil, Hindi, English, a mix. Nobody is grading it.' },
  { title: 'Date every page', text: 'Patterns only show when you can look back. Reread once a week or month, not straight away.' },
  { title: 'Understand, don’t replay', text: 'Writing helps most when it leads somewhere new. If you are going round in circles, switch to a practice or talk to someone.' },
];

// ───────────────────────── Lookups ─────────────────────────

export const schoolById = (id: string) => SCHOOLS.find(s => s.id === id);
export const practiceById = (id: string) => PRACTICES.find(p => p.id === id);
export const emotionById = (id: string) => EMOTIONS.find(e => e.id === id);
export const isIndian = (schoolId: string) => schoolById(schoolId)?.region === 'india';
export const methodById = (id: string) => JOURNAL_METHODS.find(m => m.id === id);

/** Every lens across all feelings, for the “thought for today”. */
export const ALL_LENSES: (Lens & { emotion: string })[] = Object.entries(LENSES).flatMap(([emotion, ls]) => ls.map(l => ({ ...l, emotion })));
