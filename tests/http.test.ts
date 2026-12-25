import { describe, expect, test } from 'bun:test'
import { streamToBuffer } from '../src/lib/http.ts'

const streamOf = (...chunks: Uint8Array[]) => new ReadableStream<Uint8Array>({
	start(controller) {
		for (const chunk of chunks) controller.enqueue(chunk)
		controller.close()
	}
})

describe('HTTP response buffering', () => {
	test('buffers a stream within the configured byte limit', async () => {
		const result = await streamToBuffer(streamOf(new Uint8Array([1, 2]), new Uint8Array([3, 4])), 4)
		expect([...result]).toEqual([1, 2, 3, 4])
	})

	test('rejects a stream that exceeds the configured byte limit', async () => {
		await expect(streamToBuffer(streamOf(new Uint8Array([1, 2]), new Uint8Array([3, 4])), 3))
			.rejects.toThrow('File is too large')
	})

	test('accepts an empty stream', async () => {
		expect(await streamToBuffer(streamOf())).toEqual(Buffer.alloc(0))
	})
})
