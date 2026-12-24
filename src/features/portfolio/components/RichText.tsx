import { cn } from '@/lib/utils'

type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; items: string[] }
  | { type: 'heading'; text: string }

/** Lightweight, safe text formatter: paragraphs, "- " lists and "## " subheadings. */
export function parseRichText(text: string | null | undefined): Block[] {
  const lines = (text ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: string[] = []

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraph })
      paragraph = []
    }
  }
  const flushList = () => {
    if (list.length > 0) {
      blocks.push({ type: 'list', items: list })
      list = []
    }
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      flushParagraph()
      flushList()
      continue
    }
    if (line.startsWith('## ')) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'heading', text: line.slice(3).trim() })
      continue
    }
    if (/^[-*•]\s+/.test(line)) {
      flushParagraph()
      list.push(line.replace(/^[-*•]\s+/, '').trim())
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flushParagraph()
  flushList()
  return blocks
}

export function RichText({ text, className }: { text: string | null | undefined; className?: string }) {
  const blocks = parseRichText(text)
  if (blocks.length === 0) return null
  return (
    <div className={cn('rich-text', className)}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h3 key={index} className="mt-7 mb-3 font-display text-xl font-semibold text-foreground first:mt-0">
              {block.text}
            </h3>
          )
        }
        if (block.type === 'list') {
          return (
            <ul key={index}>
              {block.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )
        }
        return <p key={index}>{block.lines.join(' ')}</p>
      })}
    </div>
  )
}
