export const camps = {
  right: {x: 280, y: 355, r: 244, ink: '#20509f', title: 'RIGHT CAMP', subtitle: 'Likud & allies'},
  center: {x: 816, y: 313, r: 136, ink: '#0da48a', title: 'CENTRE'},
  left: {x: 1240, y: 312, r: 145, ink: '#c73829', title: 'LEFT'},
  foreign: {x: 603, y: 509, r: 65, ink: '#7b8d90', title: 'FOREIGN'},
  ngo: {x: 988, y: 497, r: 70, ink: '#78398d', title: 'POLITICAL NGOs'}
}
const fractions = [.28, .48, .65, .84]
export const panel = {x: 3, y: 630, width: 1534, height: 399}
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))

export function positionNodes(nodes, ties) {
  for (const [key, camp] of Object.entries(camps)) {
    const actors = nodes.filter(node => node.camp === key && !node.outlet)
    const compact = key === 'ngo' || key === 'foreign'
    for (let ring = 1; ring <= 4; ring++) {
      const group = compact ? ring === 1 ? actors : [] : actors.filter(node => node.ring === ring)
      group.forEach((node, i) => {
        const angle = -Math.PI / 2 + ring * .37 + i * Math.PI * 2 / group.length
        const distance = camp.r * (compact ? group.length === 1 ? 0 : .48 : fractions[ring - 1])
        node.x = camp.x + Math.cos(angle) * distance
        node.y = camp.y + Math.sin(angle) * distance
      })
    }
  }
  const outlets = nodes.filter(node => node.outlet)
  const maxima = new Map()
  const metricGroup = node => [node.metricMedium, node.metric].join('|').toLowerCase()
  for (const node of outlets) {
    if (Number.isFinite(node.audience)) {
      const key = metricGroup(node)
      maxima.set(key, Math.max(maxima.get(key) || 0, node.audience))
    }
  }
  const actorsByOutlet = new Map(outlets.map(outlet => [outlet, new Set()]))
  for (const {a, b} of ties) {
    if (a.outlet && !b.outlet) actorsByOutlet.get(a).add(b)
    if (b.outlet && !a.outlet) actorsByOutlet.get(b).add(a)
  }
  const pairs = []
  const columns = Math.min(outlets.length, Math.ceil(Math.sqrt(outlets.length * 2.5)))
  const rows = Math.ceil(outlets.length / columns)
  const left = 80, right = 1459, top = 720, bottom = 952
  outlets.forEach((node, i) => {
    const max = maxima.get(metricGroup(node))
    node.r = Number.isFinite(node.audience) ? Math.sqrt(13 ** 2 + 17 ** 2 * (max ? node.audience / max : 0)) : 14
    node.x = left + (right - left) * (columns === 1 ? .5 : (i % columns) / (columns - 1))
    node.y = top + (bottom - top) * (rows === 1 ? .5 : Math.floor(i / columns) / (rows - 1))
    node.y += Math.sin(i * 2.4) * 18
    for (const other of outlets.slice(0, i)) {
      const shared = [...actorsByOutlet.get(node)].filter(actor => actorsByOutlet.get(other).has(actor))
      pairs.push({a: other, b: node, shared})
    }
  })
  for (let step = 0; step < 280; step++) {
    const cooling = 1 - step / 320
    for (const {a, b, shared} of pairs) {
      const dx = b.x - a.x, dy = b.y - a.y
      const distance = Math.hypot(dx, dy) || 1
      const minimum = a.r + b.r + 29
      const repel = (shared.length ? 1150 : 4300) / Math.max(25, distance) ** 2
      const collision = Math.max(0, minimum - distance) * .14
      const pull = shared.length ? Math.max(0, distance - minimum - 37) * .012 * Math.sqrt(shared.length) : 0
      const shift = clamp((repel + collision - pull) * cooling, -7, 7) / distance
      a.x -= dx * shift
      a.y -= dy * shift
      b.x += dx * shift
      b.y += dy * shift
    }
    for (const node of outlets) {
      node.x = clamp(node.x, left, right)
      node.y = clamp(node.y, top, bottom)
    }
  }
  return pairs.filter(pair => pair.shared.length)
}
