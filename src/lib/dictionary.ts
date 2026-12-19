import { fetchJson, HttpError } from './http.js'

export interface SwahiliDefinition {
	partOfSpeech: string
	definition: string
}

export interface SwahiliWord {
	word: string
	definitions: SwahiliDefinition[]
}

export interface EnglishDictionaryEntry {
	word?: string
	meanings?: {
		partOfSpeech?: string
		definitions?: { definition?: string }[]
	}[]
	license?: { name?: string; url?: string }
	sourceUrls?: string[]
}

export type DictionaryLookup =
	| { language: 'en'; entry: EnglishDictionaryEntry }
	| { language: 'sw'; entry: SwahiliWord }

interface WiktionaryEntry {
	partOfSpeech?: string
	definitions?: { definition?: string }[]
}

const DICTIONARY_TIMEOUT_MS = 8_000

const dailyWords = [
	'mtu',
	'mti',
	'rafiki',
	'shule',
	'maji',
	'chakula',
	'safari',
	'amani',
	'hekima',
	'elimu',
	'kitabu',
	'mwanafunzi',
	'kazi'
]

const swahiliCache = new Map<string, SwahiliWord>()
const wiktionaryHeaders = {
	'User-Agent': 'CYPhERX/5.0 (personal dictionary lookup)'
}

export const findEnglishWord = async (word: string): Promise<EnglishDictionaryEntry | undefined> => {
	const key = word.trim()
	if (!key) return undefined

	let data: EnglishDictionaryEntry[]
	try {
		data = await fetchJson<EnglishDictionaryEntry[]>(
			`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`,
			{ signal: AbortSignal.timeout(DICTIONARY_TIMEOUT_MS) }
		)
	} catch (error) {
		if (error instanceof HttpError && error.status === 404) return undefined
		throw error
	}

	return Array.isArray(data) ? data.find(entry => entry.meanings?.some(meaning => meaning.definitions?.length)) : undefined
}

export const findSwahiliWord = async (word: string): Promise<SwahiliWord | undefined> => {
	const key = word.trim().toLowerCase()
	if (!key) return undefined
	const cached = swahiliCache.get(key)
	if (cached) return cached

	let data: Record<string, WiktionaryEntry[] | undefined>
	try {
		data = await fetchJson<Record<string, WiktionaryEntry[] | undefined>>(
			`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(key)}`,
			{ headers: wiktionaryHeaders, signal: AbortSignal.timeout(DICTIONARY_TIMEOUT_MS) }
		)
	} catch (error) {
		if (error instanceof HttpError && error.status === 404) return undefined
		throw error
	}

	const entries = Array.isArray(data.sw) ? data.sw : []
	const definitions = entries.flatMap(entry =>
		(entry.definitions ?? [])
			.filter((item): item is { definition: string } => typeof item.definition === 'string' && item.definition.length > 0)
			.map(item => ({ partOfSpeech: entry.partOfSpeech || 'Meaning', definition: item.definition }))
	)
	if (!definitions.length) return undefined

	const result = { word: key, definitions }
	swahiliCache.set(key, result)
	return result
}

export const findDictionaryWord = async (
	word: string,
	language?: 'en' | 'sw'
): Promise<DictionaryLookup | undefined> => {
	const languages: ('en' | 'sw')[] = language ? [language] : ['en', 'sw']
	const errors: unknown[] = []

	for (const candidate of languages) {
		try {
			if (candidate === 'en') {
				const entry = await findEnglishWord(word)
				if (entry) return { language: 'en', entry }
			} else {
				const entry = await findSwahiliWord(word)
				if (entry) return { language: 'sw', entry }
			}
		} catch (error) {
			errors.push(error)
		}
	}

	if (errors.length === 1) throw errors[0]
	if (errors.length > 1) throw new AggregateError(errors, 'Both dictionary services failed.')
	return undefined
}

export const getDailySwahiliWord = async (date: Date): Promise<SwahiliWord> => {
	const day = Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000)
	const word = dailyWords[((day % dailyWords.length) + dailyWords.length) % dailyWords.length]
	const entry = await findSwahiliWord(word)
	if (!entry) throw new Error(`Wiktionary has no Swahili definition for the daily word "${word}".`)
	return entry
}

export const formatSwahiliDefinition = (entry: SwahiliWord): string => {
	const definitions = entry.definitions.slice(0, 5).map((definition, index) =>
		`${index + 1}. *${definition.partOfSpeech}* - ${definition.definition.slice(0, 500)}`
	)
	const sourcePage = `https://en.wiktionary.org/wiki/${encodeURIComponent(entry.word.replace(/ /g, '_'))}`
	return `*🔠 Word:* ${entry.word}\n*📖 Definitions:*\n${definitions.join('\n')}\n\nSource: Wiktionary contributors (condensed; CC BY-SA 4.0)\n${sourcePage}\nhttps://creativecommons.org/licenses/by-sa/4.0/`
}

export const formatEnglishDefinition = (entry: EnglishDictionaryEntry, requestedWord: string): string => {
	const definitions = (entry.meanings ?? [])
		.flatMap(meaning => (meaning.definitions ?? []).map(item => ({ partOfSpeech: meaning.partOfSpeech, definition: item.definition })))
		.filter((item): item is { partOfSpeech: string | undefined; definition: string } => Boolean(item.definition))
		.slice(0, 5)
		.map((item, index) => `${index + 1}. *${item.partOfSpeech || 'Meaning'}* - ${item.definition.slice(0, 500)}`)
	const license = entry.license
	const source = entry.sourceUrls?.[0]
	const attribution = [
		`Source: Wiktionary contributors via Free Dictionary API (condensed; ${license?.name ?? 'CC BY-SA 3.0'})`,
		license?.url ?? 'https://creativecommons.org/licenses/by-sa/3.0/',
		source
	].filter(Boolean).join('\n')
	return `*🔠 Word:* ${entry.word || requestedWord}\n*📖 Definitions:*\n${definitions.join('\n')}\n\n${attribution}`
}
