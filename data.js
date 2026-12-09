export const tables = ['people', 'outlets', 'ties', 'sources']
const key = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
const get = (row, ...names) => names.map(name => row[name]).find(Boolean) || ''
const firstURL = row => get(row, 'source_url', 'url', 'link', 'citation_url', 'evidence_url', 'audience_source_url', 'primary_source_url')

export function parseCSV(text, name) {
  const records = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (char === '"' && quoted && text[i + 1] === '"') {
      field += '"'
      i++
    } else if (char === '"' && (quoted || !field)) {
      quoted = !quoted
    } else if (quoted || ![',', '\r', '\n'].includes(char)) {
      field += char
    } else if (char === ',') {
      row.push(field.trim())
      field = ''
    } else {
      records.push([...row, field.trim()])
      row = []
      field = ''
      if (char === '\r' && text[i + 1] === '\n') i++
    }
  }
  if (quoted) throw new Error(name + ': unterminated quoted field')
  records.push([...row, field.trim()])
  const headers = records.shift().map(key)
  if (!headers[0]) throw new Error(name + ': missing CSV header')
  return records.filter(values => values.some(Boolean)).map((values, i) => {
    if (values.length !== headers.length) throw new Error(name + ': wrong field count in record ' + (i + 2))
    return Object.fromEntries(headers.map((header, index) => [header, values[index]]))
  })
}

export const types = {
  court: ['Court', '#bd493c'],
  role: ['Role', '#2688be'],
  regulatory: ['Regulatory', '#9844b1'],
  ownership: ['Ownership / funding', '#ef822c'],
  reported: ['Reported / allegation', '#718a92'],
  party: ['Party membership', '#4e625e'],
  ngo: ['NGO membership', '#784392', '5 3'],
  other: ['Other', '#63717c']
}

function typeKey(value) {
  const label = key(value)
  if (/ngo/.test(label)) return 'ngo'
  if (/court|trial|conviction|indictment|witness/.test(label)) return 'court'
  if (/party|membership/.test(label)) return 'party'
  if (/regulat|licen|legislat|defund/.test(label)) return 'regulatory'
  if (/owner|fund|sharehold/.test(label)) return 'ownership'
  if (/report|alleg|family/.test(label)) return 'reported'
  if (/role|appoint|employ|crossover/.test(label)) return 'role'
  return 'other'
}

function campKey(value) {
  const label = key(value)
  const code = {r: 'right', c: 'center', l: 'left', f: 'foreign', n: 'ngo'}[label]
  if (code) return code
  if (/foreign|^us$/.test(label)) return 'foreign'
  if (/ngo/.test(label)) return 'ngo'
  if (/right|likud/.test(label)) return 'right'
  if (/cent(er|re)|yesh_atid|kadima|blue_white/.test(label)) return 'center'
  if (/left|labor|meretz|zionist_union/.test(label)) return 'left'
  return ''
}

function metricCaption(value, medium, label, raw, unit, rank, estimate) {
  if (!Number.isFinite(value)) return 'n/a'
  if (!label) return [raw, unit].filter(Boolean).join(' ')
  const compact = new Intl.NumberFormat('en', {notation: 'compact', maximumFractionDigits: 1}).format(value)
  const tag = {tv: '% TV', print: '% print', radio: ' listeners/day', web: ' visits/mo'}[medium.toLowerCase()] || (' ' + label)
  return (estimate === 'yes' ? '~' : '') + compact + tag + (rank ? ' · web #' + rank : '')
}

export function loadModel(csv) {
  const rows = Object.fromEntries(tables.map(name => [name, parseCSV(csv[name], name)]))
  const issues = []
  const sources = rows.sources.map(row => ({
    id: get(row, 'source_id', 'id'), title: get(row, 'title', 'source_title', 'source_name', 'name', 'publisher', 'source'),
    url: firstURL(row), kind: row.kind, notes: row.used_for
  }))
  function citations(row) {
    const urls = [...new Set([firstURL(row), row.bio_url, row.metric_source_url, row.outlet_wiki_url].flatMap(value => value?.match(/https?:\/\/[^\s|]+/gi) || []))]
    const ids = get(row, 'source_ids', 'source_id', 'citation_id').split(/[,;|]/).map(id => id.trim())
    const matched = sources.filter(source => urls.includes(source.url) || (source.id && ids.includes(source.id)))
    return [...new Map([...matched, ...urls.filter(url => !matched.some(source => source.url === url)).map(url => ({url}))].filter(source => source.url).map(source => [source.url, source])).values()]
  }
  const aliases = new Map()
  const nodes = []
  for (const table of ['people', 'outlets']) {
    rows[table].forEach((row, index) => {
      const outlet = table === 'outlets'
      const id = get(row, 'id', 'person_id', 'actor_id', 'outlet_id', 'outlet_key', 'slug')
      const name = get(row, 'name', 'full_name', 'person_name', 'actor_name', 'outlet_name', 'outlet', 'person', 'actor', 'label') || id
      const camp = campKey(get(row, 'camp', 'political_camp', 'bloc', 'group', 'alignment', 'circle'))
      const rawRing = get(row, 'ring', 'ring_level', 'tier', 'circle_ring')
      const ring = Number(rawRing.match(/^[1-4]\b/)?.[0] || {core: 1, crossover: 2, owners: 3, journalists: 4}[key(rawRing)])
      if (!name || (!outlet && !camp)) {
        issues.push(table + ' record ' + (index + 2) + ': missing name or recognized camp')
        return
      }
      const medium = get(row, 'medium', 'media_type', 'outlet_type', 'type')
      const metricMedium = get(row, 'metric_medium') || medium
      const metric = get(row, 'audience_metric', 'metric', 'audience_unit', 'unit')
      const metricLabel = get(row, 'metric_label')
      const notes = get(row, 'notes', 'description', 'role_summary', 'role')
      const raw = get(row, 'audience_value', 'audience_numeric', 'audience', 'reach', 'value')
      const number = raw.match(/^\s*~?\s*(\d[\d,]*(?:\.\d+)?)\s*([kmb])?(?=\b|%|$)/i)
      const audience = number ? Number(number[1].replaceAll(',', '')) * ({k: 1e3, m: 1e6, b: 1e9}[number[2]?.toLowerCase()] || 1) : NaN
      const inferredRing = row.kind === 'party' || /pressure|defund|split law|channel 20 law/i.test(notes) ? 1
        : /owner|dg · state witness/i.test(notes) ? 3
        : />|sought seat/i.test(notes) ? 2 : 4
      const node = {id, name, camp, ring: ring || inferredRing, outlet, medium, metricMedium, metric, audience,
        label: get(row, 'short_name', 'display_name', 'label') || name,
        measurement: get(row, 'audience_label', 'audience_display', 'audience_note') || [raw, metricLabel || metric].filter(Boolean).join(' '),
        caption: metricCaption(audience, metricMedium, metricLabel, raw, metric, row.similarweb_news_rank, row.is_estimate),
        notes, citations: citations(row)}
      nodes.push(node)
      for (const alias of new Set([id, name, node.label].filter(Boolean).map(value => value.toLowerCase()))) {
        const existing = aliases.get(alias) || []
        existing.push(node)
        aliases.set(alias, existing)
      }
    })
  }
  function resolve(value, table) {
    const candidates = (aliases.get(value.toLowerCase()) || []).filter(node => !table || node.outlet === (table === 'outlet'))
    const ids = candidates.filter(node => node.id.toLowerCase() === value.toLowerCase())
    return ids.length === 1 ? ids[0] : candidates.length === 1 ? candidates[0] : undefined
  }
  const ties = rows.ties.flatMap((row, index) => {
    const from = get(row, 'from_id', 'from', 'source_id', 'source', 'actor_id', 'person_id', 'person_slug', 'person', 'actor', 'a')
    const to = get(row, 'to_id', 'to', 'target_id', 'target', 'outlet_id', 'outlet_key', 'outlet', 'b')
    const a = resolve(from, /^(person|actor|outlet)$/.test(row.from_type) ? row.from_type : row.person_id || row.person_slug || row.actor_id ? 'actor' : '')
    const b = resolve(to, /^(person|actor|outlet)$/.test(row.to_type) ? row.to_type : row.outlet_id || row.outlet_key || row.outlet ? 'outlet' : '')
    const label = get(row, 'tie_type', 'type', 'relationship_type', 'category', 'kind')
    if (!a || !b || a === b) {
      issues.push('ties record ' + (index + 2) + ': unresolved or identical endpoints')
      return []
    }
    const type = typeKey(label)
    if (type === 'other') issues.push('ties record ' + (index + 2) + ': unrecognized tie type')
    return [{a, b, type, label: label || 'Unspecified tie', notes: get(row, 'description', 'notes', 'tie_wording', 'evidence', 'detail', 'relationship'), sourceNote: row.source_note, allegation: row.is_allegation === 'yes', citations: citations(row)}]
  })
  return {nodes, ties, issues, sources}
}
