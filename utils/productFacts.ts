export type ProductFact = { label: string; value: string }

const FACTS: Array<[string, RegExp, (value: string) => string]> = [
	['Caladas', /(\d[\d.,]*\d)\s+caladas/i, (v) => `Hasta ${v}`],
	['Líquido', /(\d+(?:[.,]\d+)?)\s*ml\b/i, (v) => `${v} ml`],
	['Nicotina', /(\d+(?:[.,]\d+)?)\s*%\s*de\s+nicotina/i, (v) => `${v}%`],
	['Batería', /(\d[\d.,]*)\s*mAh\b/i, (v) => `${v} mAh`],
]

/** Datos clave que ya están escritos en la descripción del catálogo. */
export function productFacts(description: string | null | undefined): ProductFact[] {
	const text = description ?? ''
	return FACTS.flatMap(([label, pattern, format]) => {
		const match = text.match(pattern)
		return match ? [{ label, value: format(match[1]) }] : []
	})
}

export type DescriptionBlock = { type: 'text' | 'note'; text: string } | { type: 'list'; items: string[] }

/** Párrafos, avisos («Importante: …») y listas («• …») de una descripción. */
export function descriptionBlocks(description: string): DescriptionBlock[] {
	const blocks: DescriptionBlock[] = []
	for (const raw of description.split(/\r?\n/)) {
		const line = raw.trim()
		if (!line) continue
		const item = line.match(/^[•*-]\s+(.+)$/)?.[1]
		const last = blocks.at(-1)
		if (!item) blocks.push({ type: /^importante:/i.test(line) ? 'note' : 'text', text: line })
		else if (last?.type === 'list') last.items.push(item)
		else blocks.push({ type: 'list', items: [item] })
	}
	return blocks
}

/** «Banana Ice (Platano Granizado)» → nombre y traducción por separado. */
export function splitFlavor(name: string): { name: string; detail: string | null } {
	const match = name.trim().match(/^(.+?)\s*\(([^)]*)\)?$/)
	return match ? { name: match[1], detail: match[2].trim() || null } : { name: name.trim(), detail: null }
}
