import { expect, spyOn, test } from 'bun:test'
import {
	createDailyLearningMessage,
	createBibleVerseMessage,
	createHourlyBibleMessage,
	createLiteratureMessage,
	createMethaliMessage,
	createQuoteMessage,
	createStoryMessage,
	getBibleVerseForHour
} from '../src/lib/learning-content.ts'
import {
	findDictionaryWord,
	findSwahiliWord,
	formatEnglishDefinition,
	formatSwahiliDefinition
} from '../src/lib/dictionary.ts'

const withWiktionaryMock = async (run: () => Promise<void>) => {
	const originalFetch = globalThis.fetch
	globalThis.fetch = async () => new Response(
		JSON.stringify({
			sw: [{
				partOfSpeech: 'noun',
				definitions: [{ definition: 'A sample Kiswahili definition.' }]
			}]
		}),
		{ headers: { 'Content-Type': 'application/json' } }
	)
	try {
		await run()
	} finally {
		globalThis.fetch = originalFetch
	}
}

test('English definitions retain the upstream source and license', () => {
	const result = formatEnglishDefinition({
		word: 'example',
		meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'A sample definition.' }] }],
		license: { name: 'CC BY-SA 3.0', url: 'https://creativecommons.org/licenses/by-sa/3.0/' },
		sourceUrls: ['https://en.wiktionary.org/wiki/example']
	}, 'example')

	expect(result).toContain('A sample definition.')
	expect(result).toContain('CC BY-SA 3.0')
	expect(result).toContain('https://creativecommons.org/licenses/by-sa/3.0/')
	expect(result).toContain('https://en.wiktionary.org/wiki/example')
})

test('Kiswahili definitions are looked up with attribution', async () => {
	await withWiktionaryMock(async () => {
		const entry = await findSwahiliWord('mtu')
		expect(entry).toBeDefined()
		expect(entry?.definitions.length).toBeGreaterThan(0)
		if (!entry) throw new Error('Expected Wiktionary to return a Swahili entry.')
		expect(formatSwahiliDefinition(entry)).toContain('CC BY-SA 4.0')
	})
})

test('Kiswahili lookup reports a missing Wiktionary entry as not found', async () => {
	const originalFetch = globalThis.fetch
	globalThis.fetch = async () => new Response('', { status: 404 })
	try {
		expect(await findSwahiliWord('missing-cypherx-test-entry')).toBeUndefined()
	} finally {
		globalThis.fetch = originalFetch
	}
})

test('unqualified dictionary lookup falls back from English to Kiswahili', async () => {
	const originalFetch = globalThis.fetch
	globalThis.fetch = async input => {
		if (String(input).includes('dictionaryapi.dev')) return new Response('', { status: 404 })
		return new Response(JSON.stringify({
			sw: [{
				partOfSpeech: 'noun',
				definitions: [{ definition: 'Peace; harmony.' }]
			}]
		}), { headers: { 'Content-Type': 'application/json' } })
	}
	try {
		const result = await findDictionaryWord('amani')
		expect(result?.language).toBe('sw')
	} finally {
		globalThis.fetch = originalFetch
	}
})

test('hourly Bible content comes from the licensed offline corpus', async () => {
	const at = new Date('2026-01-01T12:00:00.000Z')
	const verse = await getBibleVerseForHour(at)
	expect(verse.book).toBeTruthy()
	expect(verse.chapter).toBeGreaterThan(0)
	expect(verse.verse).toBeGreaterThan(0)
	expect(await createHourlyBibleMessage(at)).toContain('CC BY-SA 4.0')
	expect(await createBibleVerseMessage()).toContain('Aya ya Biblia')
})

test('standalone Kiswahili literature commands return attributed content', () => {
	expect(createMethaliMessage()).toContain('Methali ya jadi')
	expect(createQuoteMessage()).toContain('CYPhERX')
	expect(createStoryMessage()).toContain('Project Gutenberg #37472')
	expect(createLiteratureMessage()).toContain('Fasihi simulizi ya Kiswahili')
})

test('quotes, sayings, and stories avoid immediate repeats', () => {
	for (const [read, count] of [
		[createQuoteMessage, 10],
		[createMethaliMessage, 9],
		[createStoryMessage, 3]
	] as const) {
		let previous = ''
		for (let index = 0; index < count * 2; index++) {
			const current = read()
			expect(current).not.toBe(previous)
			previous = current
		}
	}
})

test('on-demand verses avoid immediate repeats', async () => {
	const previous = await createBibleVerseMessage()
	const next = await createBibleVerseMessage()
	expect(next).not.toBe(previous)
})

test('daily lesson includes the requested learning categories and source notes', async () => {
	await withWiktionaryMock(async () => {
		const result = await createDailyLearningMessage(new Date('2026-01-01T12:00:00.000Z'))
		expect(result).toContain('Neno la Kiswahili')
		expect(result).toContain('Methali ya jadi')
		expect(result).toContain('Hekima ya CYPhERX (asili)')
		expect(result).toContain('Fasihi simulizi')
		expect(result).toContain('gutenberg.org/ebooks/37472')
	})
})

test('daily lesson still includes offline content when the dictionary is unreachable', async () => {
	const originalFetch = globalThis.fetch
	const errorSpy = spyOn(console, 'error')
	globalThis.fetch = async () => {
		throw new TypeError('network offline')
	}
	try {
		let result = ''
		for (let day = 2; day < 15; day++) {
			result = await createDailyLearningMessage(new Date(`2026-01-${String(day).padStart(2, '0')}T12:00:00.000Z`))
			if (result.includes('Kamusi haipatikani kwa sasa')) break
		}
		expect(result).toContain('Kamusi haipatikani kwa sasa')
		expect(result).toContain('Methali ya jadi')
		expect(result).toContain('CYPhERX')
	} finally {
		globalThis.fetch = originalFetch
		errorSpy.mockRestore()
	}
})
