import { useState } from 'react'
import devlogIndex from '../../docs/devlog/README.md?raw'
import timeLog from '../../docs/devlog/tempo.html?raw'

const records = import.meta.glob<string>('../../docs/devlog/[0-9]*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})
const sessions = Array.from(
  timeLog.matchAll(
    /\{ data: '(\d{4}-\d{2}-\d{2})', horas: [^,]+, etapa: '([^']+)', nota: '([^'\r\n]*)' \}/g,
  ),
)
const topicNames = new Map(
  Array.from(
    timeLog.matchAll(/\['(FEAT-\d+)', '([^']+)',/g),
    ([, id, label]) => [id, label],
  ),
)

const entries = Array.from(
  devlogIndex.matchAll(
    /^\| (\d+) \| ([^|]+?) \| \[([^\n]+?)\]\(([^)]+\.md)\) \|/gm,
  ),
  ([, number, stage = '', title = '', file = '']) => {
    const record = records[`../../docs/devlog/${file}`] ?? ''
    const header = record.split(/^## /m, 1)[0] ?? ''
    const session = sessions.find(([, , id]) => id === stage)
    const date = header.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ?? session?.[1]
    const topic = header.match(/\bFEAT-\d+\b/)?.[0] ?? 'Geral'
    const objective = record
      .match(/^## (?:Objetivo|Resumo)\s*\r?\n+([^\r\n#]+)/m)?.[1]
      ?.trim()
    const summary =
      session?.[1] === date && session?.[3] ? session[3] : objective
    return {
      file,
      number,
      stage,
      title: title.replaceAll('`', ''),
      date,
      topic,
      summary,
    }
  },
)
  .filter(
    (entry, index, all) =>
      all.findIndex(({ file }) => file === entry.file) === index,
  )
  .sort(
    (a, b) =>
      (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
      Number(a.number) - Number(b.number),
  )

const topics = Array.from(new Set(entries.map(({ topic }) => topic))).sort()
const topicLabel = (topic: string) => {
  const name = topicNames.get(topic)
  return name ? `${topic} · ${name}` : topic
}

export function LabTimeline() {
  const [topic, setTopic] = useState('')
  const visible = topic
    ? entries.filter((entry) => entry.topic === topic)
    : entries
  return (
    <section aria-labelledby="lab-timeline-title">
      <h2 id="lab-timeline-title">Linha do tempo</h2>
      <label>
        Tópico{' '}
        <select
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        >
          <option value="">Todos os tópicos</option>
          {topics.map((id) => (
            <option key={id} value={id}>
              {topicLabel(id)}
            </option>
          ))}
        </select>
      </label>
      <ol className="lab-timeline">
        {visible.map((entry) => (
          <li key={entry.file}>
            <article>
              <p className="lab-timeline-meta">
                {entry.date ? (
                  <time dateTime={entry.date}>
                    {entry.date.split('-').reverse().join('/')}
                  </time>
                ) : (
                  'Data não registrada'
                )}
                {' · '}
                {entry.stage}
                {' · '}
                {topicLabel(entry.topic)}
              </p>
              <h3>{entry.title}</h3>
              {entry.summary && <p>{entry.summary}</p>}
            </article>
          </li>
        ))}
      </ol>
    </section>
  )
}
