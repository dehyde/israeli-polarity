import {loadModel, tables, types} from './data.js'
import {camps, panel, positionNodes} from './layout.js'

const $ = id => document.getElementById(id)
const map = $('map')
let model = {nodes: [], ties: [], sources: [], issues: []}
let selected = null
let origin = null
const enabled = new Set(Object.keys(types))
const nodeViews = new Map(), tieViews = new Map()

function svg(parent, tag, attrs, label) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value))
  if (label) element.textContent = label
  parent.append(element)
  return element
}

function html(parent, tag, label) {
  const element = document.createElement(tag)
  if (label) element.textContent = label
  parent.append(element)
  return element
}

for (const [type, [label, ink, dash]] of Object.entries(types)) {
  const row = html($('types'), 'label')
  const input = html(row, 'input')
  input.type = 'checkbox'
  input.checked = true
  const swatch = html(row, 'span')
  swatch.className = dash ? 'swatch dashed' : 'swatch'
  swatch.style.setProperty('--ink', ink)
  row.append(label)
  input.addEventListener('change', () => {
    if (input.checked) enabled.add(type)
    else enabled.delete(type)
    if (selected?.type === type && !input.checked) clearSelection()
    else updateHighlight()
  })
  if (type === 'other') row.hidden = true
}

function actionable(element, item, label) {
  element.setAttribute('tabindex', '0')
  element.setAttribute('role', 'button')
  element.setAttribute('aria-label', label)
  element.addEventListener('click', () => select(item, element))
  element.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(item, element)
    }
  })
}

function render() {
  map.replaceChildren()
  nodeViews.clear()
  tieViews.clear()
  const affinity = positionNodes(model.nodes, model.ties)
  const highlights = svg(map, 'g', {'aria-hidden': 'true'})
  svg(highlights, 'rect', {...panel, rx: 5, fill: '#f2f5f6', stroke: '#aebac5', 'stroke-width': 1.7})
  for (const [key, {x, y, r, ink, title, subtitle}] of Object.entries(camps)) {
    const count = model.ties.filter(tie => [tie.a, tie.b].some(node => !node.outlet && node.camp === key)).length
    svg(highlights, 'circle', {cx: x, cy: y, r, fill: ink, 'fill-opacity': .1, stroke: ink, 'stroke-width': 3})
    if (['right', 'center', 'left'].includes(key)) {
      for (const scale of [.77, .65, .51, .38]) {
        svg(highlights, 'circle', {cx: x, cy: y, r: r * scale, fill: ink, 'fill-opacity': .1})
      }
    }
    const detailed = ['right', 'center', 'left'].includes(key)
    svg(highlights, 'text', {x, y: y - r - (detailed ? 37 : 13), fill: ink, class: 'camp-title', 'text-anchor': 'middle'}, title)
    if (detailed) svg(highlights, 'text', {x, y: y - r - 16, fill: ink, class: 'camp-subtitle', 'text-anchor': 'middle'},
      [subtitle, model.nodes.length ? count + (count === 1 ? ' tie' : ' ties') : ''].filter(Boolean).join(' · '))
  }
  svg(highlights, 'text', {x: 26, y: 660, class: 'panel-title'}, 'OUTLETS  ·  Shared ties draw outlets together  ·  Bubble size shows audience')
  svg(highlights, 'text', {x: 26, y: 1009, class: 'panel-foot'}, 'Audience uses the native metric for each medium. Select a bubble for its measurement and sources.')
  const affinityLayer = svg(map, 'g', {'aria-hidden': 'true'})
  for (const {a, b, shared} of affinity) {
    const line = svg(affinityLayer, 'line', {x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'affinity'})
    svg(line, 'title', {}, shared.map(node => node.name).join(', '))
    if (Math.hypot(a.x - b.x, a.y - b.y) > 120) {
      svg(affinityLayer, 'text', {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 3, class: 'affinity-label', 'text-anchor': 'middle'},
        shared.length === 1 ? shared[0].label : shared.length + ' shared actors')
    }
  }
  const tieLayer = svg(map, 'g', {})
  model.ties.forEach((tie, i) => {
    const {a, b} = tie
    const [, color, dash] = types[tie.type]
    const bend = (i % 5 - 2) * 13
    const d = 'M ' + a.x + ' ' + a.y + ' Q ' + ((a.x + b.x) / 2 + bend + (b.y - a.y) * .20) + ' ' +
      ((a.y + b.y) / 2 + bend - (b.x - a.x) * .14) + ' ' + b.x + ' ' + b.y
    const group = svg(tieLayer, 'g', {class: 'tie'})
    svg(group, 'path', {d, fill: 'none', stroke: color, 'stroke-width': 1.4, 'stroke-dasharray': dash || '', class: 'tie-visible'})
    svg(group, 'path', {d, fill: 'none', stroke: 'transparent', 'stroke-width': 9, 'aria-hidden': true})
    actionable(group, tie, a.name + ' to ' + b.name + ', ' + tie.label)
    tieViews.set(tie, group)
  })
  const nodeLayer = svg(map, 'g', {})
  const labelBoxes = []
  for (const node of model.nodes) {
    const {x, y, label, outlet} = node
    const r = outlet ? node.r : node.ring === 1 ? 4.8 : 3.2
    const unknown = outlet && !Number.isFinite(node.audience)
    const group = svg(nodeLayer, 'g', {class: 'node ' + (outlet ? 'outlet' : 'actor')})
    svg(group, 'circle', {cx: x, cy: y, r: Math.max(9, r), fill: 'transparent'})
    svg(group, 'circle', {cx: x, cy: y, r, class: 'marker', fill: outlet ? unknown ? 'none' : '#9cb8cc' : '#2c4152',
      stroke: outlet ? unknown ? '#87999e' : '#6a88b9' : 'none', 'stroke-width': 2})
    const below = y < 900
    const offsets = outlet ? (below ? [r + 16, -r - 17, r + 39] : [-r - 17, r + 16, -r - 39]) : [-r - 5, r + 12, -r - 18, r + 24]
    const halfWidth = Math.max(label.length * (outlet ? 3.4 : 2.75), outlet ? node.caption.length * 2.65 : 0)
    const candidates = offsets.map(offset => {
      const anchorX = Math.max(halfWidth + 5, Math.min(1535 - halfWidth, x))
      return {x: anchorX, y: y + offset, left: anchorX - halfWidth, right: anchorX + halfWidth, top: y + offset - 10, bottom: y + offset + (outlet ? 13 : 3)}
    })
    const position = candidates.find(box => labelBoxes.every(other =>
      box.right < other.left || box.left > other.right || box.bottom < other.top || box.top > other.bottom)) || candidates[0]
    labelBoxes.push(position)
    svg(group, 'text', {x: position.x, y: position.y, 'text-anchor': 'middle', 'font-weight': !outlet && node.ring === 1 ? 750 : 400}, label)
    if (outlet) svg(group, 'text', {x: position.x, y: position.y + 12, 'text-anchor': 'middle', class: 'metric'}, node.caption)
    svg(group, 'title', {}, node.name)
    actionable(group, node, node.name + (outlet ? ', ' + (unknown ? 'audience unavailable' : node.measurement) : ''))
    nodeViews.set(node, group)
  }
  if (model.nodes.length && !model.nodes.some(node => node.camp === 'ngo' && !node.outlet)) {
    svg(nodeLayer, 'text', {x: camps.ngo.x, y: camps.ngo.y + 4, 'text-anchor': 'middle', class: 'panel-foot'}, 'No actors in CSV')
  }
  $('types').lastElementChild.hidden = !model.ties.some(tie => tie.type === 'other')
  updateHighlight()
}

function updateHighlight() {
  const connected = new Set([selected])
  for (const [tie, group] of tieViews) {
    const active = selected === tie || selected === tie.a || selected === tie.b
    const visible = enabled.has(tie.type)
    if (active && visible) {
      connected.add(tie.a)
      connected.add(tie.b)
    }
    group.classList.toggle('active', active)
    group.classList.toggle('muted', !!selected && !active)
    group.classList.toggle('filtered', !visible)
  }
  for (const [node, group] of nodeViews) {
    group.classList.toggle('active', selected === node)
    group.classList.toggle('muted', !!selected && !connected.has(node))
  }
}

function showCitations(parent, citations) {
  const valid = citations.filter(source => /^https?:\/\//i.test(source.url))
  if (!valid.length) return
  html(parent, 'h2', 'Sources')
  const list = html(parent, 'ul')
  for (const source of valid) {
    const link = html(html(list, 'li'), 'a', source.title || source.url)
    link.href = source.url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    if (source.notes) html(link.parentElement, 'p', source.notes)
  }
}

function select(item, element) {
  selected = item
  origin = element || origin
  updateHighlight()
  $('reset').hidden = false
  $('details').hidden = false
  const content = $('content')
  content.replaceChildren()
  html(content, 'h2', item.a ? item.a.name + ' → ' + item.b.name : item.name)
  if (item.a) html(content, 'p', item.allegation ? item.label + ' · marked as an allegation' : item.label)
  if (item.outlet) html(content, 'p', Number.isFinite(item.audience) ? item.measurement : 'Audience figures unavailable')
  if (item.notes) html(content, 'p', item.notes)
  if (item.sourceNote) html(content, 'p', item.sourceNote)
  showCitations(content, item.citations)
  if (!item.a) {
    const ties = model.ties.filter(tie => tie.a === item || tie.b === item)
    html(content, 'h2', 'Recorded ties (' + ties.length + ')')
    const list = html(content, 'ul')
    ties.forEach(tie => {
      const other = tie.a === item ? tie.b : tie.a
      const button = html(html(list, 'li'), 'button', other.name + ' · ' + tie.label)
      button.onclick = () => select(tie)
    })
  }
  $('close').focus()
}

function clearSelection(restoreFocus = true) {
  selected = null
  $('details').hidden = true
  $('reset').hidden = true
  updateHighlight()
  if (restoreFocus) origin?.focus()
  origin = null
}

function apply(csv) {
  const next = loadModel(csv)
  clearSelection(false)
  model = next
  render()
  const count = kind => model.nodes.filter(node => node.outlet === (kind === 'outlets')).length
  $('status').textContent = count('people') + ' actors · ' + count('outlets') + ' outlets · ' + model.ties.length + ' ties · ' + model.sources.length + ' sources'
  $('sources').hidden = !model.sources.length
  if (model.issues.length) {
    const disclosure = html($('status'), 'details')
    html(disclosure, 'summary', model.issues.length + ' data issues')
    const list = html(disclosure, 'ul')
    model.issues.forEach(issue => html(list, 'li', issue))
  }
}

$('sources').onclick = () => {
  clearSelection(false)
  origin = $('sources')
  $('content').replaceChildren()
  showCitations($('content'), model.sources)
  $('details').hidden = false
  $('close').focus()
}
$('close').onclick = () => clearSelection()
$('reset').onclick = () => clearSelection()
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('details').hidden) clearSelection()
})
let imported = false
$('files').addEventListener('change', async event => {
  try {
    const files = [...event.target.files]
    if (!files.length) return
    const entries = await Promise.all(tables.map(async name => {
      const matches = files.filter(file => new RegExp('(^|[-_.])' + name + '([-_.]|$)', 'i').test(file.name))
      if (matches.length !== 1) throw new Error('Select one ' + name + ' CSV along with the other three tables.')
      return [name, await matches[0].text()]
    }))
    apply(Object.fromEntries(entries))
    imported = true
  } catch (error) {
    $('status').textContent = error.message
  } finally {
    event.target.value = ''
  }
})

render()
try {
  const entries = await Promise.all(tables.map(async name => {
    const response = await fetch('data/' + name + '.csv', {cache: 'no-store'})
    if (!response.ok) throw new Error('CSV files unavailable. Select the four CSVs to load them locally.')
    return [name, await response.text()]
  }))
  if (!imported) apply(Object.fromEntries(entries))
} catch (error) {
  if (!imported) $('status').textContent = error.message
}
