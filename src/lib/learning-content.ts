import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { getDailySwahiliWord } from './dictionary.js'

export interface BibleVerse {
	book: string
	chapter: number
	verse: number
	text: string
}

const biblePath = fileURLToPath(new URL('../../content/swahili-bible.json.gz', import.meta.url))
let bible: Promise<BibleVerse[]> | undefined

const loadBible = async (): Promise<BibleVerse[]> => {
	const compressed = await readFile(biblePath)
	const data: unknown = JSON.parse(gunzipSync(compressed).toString('utf8'))
	if (!Array.isArray(data)) throw new Error('The bundled Swahili Bible has an invalid format.')
	const verses = data.filter((item): item is BibleVerse =>
		Boolean(
			item &&
			typeof item === 'object' &&
			typeof (item as Record<string, unknown>).book === 'string' &&
			typeof (item as Record<string, unknown>).chapter === 'number' &&
			typeof (item as Record<string, unknown>).verse === 'number' &&
			typeof (item as Record<string, unknown>).text === 'string'
		)
	)
	if (verses.length !== data.length) throw new Error('The bundled Swahili Bible contains a malformed verse.')
	if (!verses.length) throw new Error('The bundled Swahili Bible contains no verses.')
	return verses
}

const getBible = async (): Promise<BibleVerse[]> => {
	bible ??= loadBible()
	try {
		return await bible
	} catch (error) {
		bible = undefined
		throw error
	}
}

export const getBibleVerseForHour = async (date: Date): Promise<BibleVerse> => {
	const verses = await getBible()
	const hour = Math.floor(date.getTime() / 3_600_000)
	return verses[((hour % verses.length) + verses.length) % verses.length]
}

const bibleVerseMessage = (verse: BibleVerse, heading: string): string => [
	`*📖 ${heading}*`,
	`_${verse.book} ${verse.chapter}:${verse.verse}_`,
	verse.text,
	'Swahili Unlocked Literal Bible (Door43 World Missions Community), CC BY-SA 4.0',
	'https://ebible.org/find/details.php?id=swhulb',
	'https://creativecommons.org/licenses/by-sa/4.0/'
].join('\n')

export const createBibleVerseMessage = async (): Promise<string> => {
	const verses = await getBible()
	const verse = pickFresh('verse', verses)
	return bibleVerseMessage(verse, 'Aya ya Biblia')
}

interface ProverbCard {
	swahili: string
	meaning: string
}

interface StoryCard {
	title: string
	retelling: string
}

const proverbs: ProverbCard[] = [
	{ swahili: 'Haba na haba hujaza kibaba.', meaning: 'Maendeleo madogo yanayofanywa mara kwa mara huleta matokeo makubwa.' },
	{ swahili: 'Haraka haraka haina baraka.', meaning: 'Kukimbilia bila kufikiri kunaweza kuleta makosa; chukua muda wa kufanya vizuri.' },
	{ swahili: 'Mvumilivu hula mbivu.', meaning: 'Subira na juhudi husaidia kufikia matokeo yaliyoiva.' },
	{ swahili: 'Penye nia pana njia.', meaning: 'Azimio na juhudi vinaweza kufungua njia ya kufikia lengo.' },
	{ swahili: 'Asiyesikia la mkuu huvunjika guu.', meaning: 'Kupuuza ushauri wenye hekima kunaweza kuleta matatizo.' },
	{ swahili: 'Umoja ni nguvu, utengano ni udhaifu.', meaning: 'Watu wakishirikiana wanaweza kufanya zaidi kuliko kila mmoja peke yake.' },
	{ swahili: 'Maji yakimwagika hayazoleki.', meaning: 'Baadhi ya matendo hayawezi kurudishwa; fikiria kabla ya kutenda.' },
	{ swahili: 'Akiba haiozi.', meaning: 'Kuweka akiba kidogo kidogo kunaweza kukusaidia baadaye.' },
	{ swahili: 'Asiyefunzwa na mamaye hufunzwa na ulimwengu.', meaning: 'Mtu asiyepokea mafunzo mapema anaweza kujifunza kupitia matokeo ya maisha.' }
]

const wisdom: string[] = [
	'Hatua ndogo za kila siku hujenga safari ndefu.',
	'Ukiuliza, unafungua mlango wa kuelewa.',
	'Maarifa hukua unapoyatumia na kuyashiriki.',
	'Kosa likikufundisha, halijapoteza siku yote.',
	'Subira si kusimama; ni kuendelea bila kukata tamaa.',
	'Usijilinganishe na mtu mwingine; pima ukuaji wako kwa jana yako.',
	'Kusikiliza vizuri ni aina ya heshima.',
	'Lengo kubwa huanza na kazi ndogo inayofanywa leo.',
	'Ushirikiano hubeba mizigo ambayo mtu mmoja hawezi.',
	'Kila ukurasa unaosomeka huongeza njia mpya akilini.'
]

const stories: StoryCard[] = [
	{
		title: 'Tumbili na Papa',
		retelling: 'Tumbili na papa wanakuwa marafiki karibu na mti wa matunda. Papa anajaribu kumpeleka kwa mfalme anayemtaka moyo wake. Tumbili anasema moyo wake umebaki mtini; papa akimrudisha, tumbili anakimbilia juu na kujiokoa.'
	},
	{
		title: 'Sungura na Simba',
		retelling: 'Sungura mjanja anakwepa simba kwa kutumia akili na uangalifu. Anatumia hila ya kufanya simba aamini kuwa nyumba inaweza kujibu salamu, kisha hutumia muda huo kutoroka.'
	},
	{
		title: 'Mwewe na Kunguru',
		retelling: 'Kunguru wanapoona vita na mwewe zikikaribia, wanahama na kujenga makazi mapya. Mwewe wanaingia kwenye makazi waliyoyaacha. Simulizi hili linafungua nafasi ya kuzungumzia gharama za migogoro na uchaguzi wa amani.'
	}
]

const usedContent = new Map<string, number[]>()

const pickFresh = <T>(key: string, choices: T[]): T => {
	if (!choices.length) throw new Error(`No content is available for "${key}".`)
	const previous = usedContent.get(key) ?? []
	const used = previous.length >= choices.length ? previous.slice(-1) : previous
	const usedSet = new Set(used)
	const available = choices.map((_, index) => index).filter(index => !usedSet.has(index))
	const index = available[Math.floor(Math.random() * available.length)]
	if (index === undefined) throw new Error(`No fresh content is available for "${key}".`)
	usedContent.set(key, [...used, index])
	const choice = choices[index]
	if (choice === undefined) throw new Error(`The selected content for "${key}" is missing.`)
	return choice
}

export const createMethaliMessage = (): string => {
	const proverb = pickFresh('methali', proverbs)
	return [
		`*📜 Methali ya jadi:* ${proverb.swahili}`,
		`*Maana:* ${proverb.meaning}`,
		'Usemi wa jadi; maneno na tafsiri vinaweza kutofautiana kulingana na jamii.'
	].join('\n')
}

export const createQuoteMessage = (): string =>
	`*✨ Hekima ya CYPhERX (asili):* ${pickFresh('quote', wisdom)}`

export const createStoryMessage = (): string => {
	const story = pickFresh('story', stories)
	return [
		`*📚 Fasihi simulizi: ${story.title}*`,
		story.retelling,
		'Imesimuliwa upya na CYPhERX kutoka Zanzibar Tales (1901), Project Gutenberg #37472.',
		'https://www.gutenberg.org/ebooks/37472'
	].join('\n')
}

export const createLiteratureMessage = (): string =>
	[
		'*📚 Fasihi simulizi ya Kiswahili*',
		'',
		createMethaliMessage(),
		'',
		createStoryMessage()
	].join('\n')

export const createDailyLearningMessage = async (date: Date): Promise<string> => {
	let wordSection: string[]
	try {
		const word = await getDailySwahiliWord(date)
		const definition = word.definitions[0]
		if (!definition) throw new Error(`The daily word "${word.word}" has no definition.`)
		wordSection = [
			`*🔠 Neno la Kiswahili:* ${word.word} (${definition.partOfSpeech})`,
			`*Maana:* ${definition.definition.slice(0, 600)}`,
			'Chanzo: Wiktionary contributors (condensed; CC BY-SA 4.0)',
			`https://en.wiktionary.org/wiki/${encodeURIComponent(word.word.replace(/ /g, '_'))}`,
			'https://creativecommons.org/licenses/by-sa/4.0/'
		]
	} catch (error) {
		console.error('[learning] Daily Kiswahili word lookup failed:', error)
		wordSection = [
			'*🔠 Neno la Kiswahili:* Kamusi haipatikani kwa sasa.',
			'Sehemu nyingine za somo bado zinapatikana; jaribu tena baadaye.'
		]
	}

	return [
		'*🌱 CYPhERX: somo la siku*',
		...wordSection,
		'',
		createMethaliMessage(),
		'',
		createQuoteMessage(),
		'',
		createStoryMessage()
	].join('\n')
}

export const createHourlyBibleMessage = async (date: Date): Promise<string> => {
	const verse = await getBibleVerseForHour(date)
	return bibleVerseMessage(verse, 'Aya ya saa')
}
