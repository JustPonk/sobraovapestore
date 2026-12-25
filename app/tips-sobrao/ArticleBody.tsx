import Link from 'next/link'
import type { ReactNode } from 'react'

const LINK = /\[([^\]]+)\]\((https:\/\/[^\s)]+|\/[^\s)]*)\)/g
const LINK_CLASS = 'font-bold text-[#1f2a9b]! underline! decoration-[#1f2a9b]/40 underline-offset-4 hover:decoration-[#1f2a9b]'

/** Convierte [texto](enlace) en enlaces; el resto se muestra tal cual, nunca como HTML. */
function withLinks(line: string): ReactNode[] {
	const parts: ReactNode[] = []
	let last = 0
	for (const match of line.matchAll(LINK)) {
		const [whole, label, href] = match
		parts.push(line.slice(last, match.index))
		parts.push(
			href.startsWith('/') && !href.startsWith('//') ? (
				<Link key={match.index} href={href} className={LINK_CLASS}>{label}</Link>
			) : (
				<a key={match.index} href={href} target="_blank" rel="noopener" className={`${LINK_CLASS} [overflow-wrap:anywhere]`}>{label}</a>
			)
		)
		last = match.index + whole.length
	}
	parts.push(line.slice(last))
	return parts
}

/** Texto del sistema: cada línea es un párrafo y las que empiezan con "• " o "- " forman una lista. */
export default function ArticleBody({ body }: { body: string }) {
	const groups: Array<{ list: boolean; lines: string[] }> = []
	for (const raw of body.split(/\r?\n/)) {
		const line = raw.trim()
		if (!line) continue
		const list = /^[•-]\s+/.test(line)
		const last = groups.at(-1)
		if (list && last?.list) last.lines.push(line.replace(/^[•-]\s+/, ''))
		else groups.push({ list, lines: [list ? line.replace(/^[•-]\s+/, '') : line] })
	}
	return (
		<div className="mt-4 space-y-4 text-[1.0625rem] leading-8 text-slate-700">
			{groups.map((group, index) =>
				group.list ? (
					<ul key={index} className="list-disc space-y-2 pl-5 marker:text-[#FF4F79]">
						{group.lines.map((line, item) => <li key={item} className="pl-1">{withLinks(line)}</li>)}
					</ul>
				) : (
					<p key={index}>{withLinks(group.lines[0])}</p>
				)
			)}
		</div>
	)
}
