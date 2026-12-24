import { existsSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, 'data/cleaned_data.csv')
const target = resolve(root, 'public/data/dataset.json')
const qualitySource = resolve(root, 'pipeline/data_quality_report.json')
const qualityTarget = resolve(root, 'public/data/data_quality_report.json')

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(field)
      field = ''
      if (row.length > 1 || row[0] !== '') rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length) {
    row.push(field)
    if (row.length > 1 || row[0] !== '') rows.push(row)
  }
  return rows
}

const text = readFileSync(source, 'utf8').replace(/^\uFEFF/, '')
const table = parseCsv(text)
const header = table[0].map((c) => c.trim())
const col = (name) => {
  const idx = header.indexOf(name)
  if (idx === -1) throw new Error(`Missing column: ${name}`)
  return idx
}

const iDate = col('Order Date')
const iDivision = col('Division')
const iProduct = col('Product Name')
const iSales = col('Sales')
const iUnits = col('Units')
const iProfit = col('Gross Profit')
const iCost = col('Cost')
const iFactory = col('Factory')
const iRegion = col('Region')
const iState = col('State/Province')

const rows = []
for (let r = 1; r < table.length; r += 1) {
  const c = table[r]
  const sales = Number(c[iSales])
  const profit = Number(c[iProfit])
  const cost = Number(c[iCost])
  const units = Number(c[iUnits])
  if (!c[iDate] || !Number.isFinite(sales) || !Number.isFinite(profit) || !Number.isFinite(cost)) continue
  rows.push({
    date: c[iDate],
    division: c[iDivision],
    product: c[iProduct],
    factory: c[iFactory] || 'Unassigned',
    sales,
    units: Number.isFinite(units) ? units : 0,
    profit,
    cost,
    region: c[iRegion],
    state: c[iState],
  })
}

rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

const uniq = (key) => [...new Set(rows.map((r) => r[key]))].filter(Boolean).sort()
const dataset = {
  meta: {
    generatedAt: new Date().toISOString(),
    source: 'data/cleaned_data.csv',
    rowCount: rows.length,
    dateMin: rows[0]?.date ?? null,
    dateMax: rows[rows.length - 1]?.date ?? null,
    divisions: uniq('division'),
    factories: uniq('factory'),
    products: uniq('product').map((name) => {
      const first = rows.find((r) => r.product === name)
      return { name, division: first.division, factory: first.factory }
    }),
  },
  rows,
}

mkdirSync(dirname(target), { recursive: true })
writeFileSync(target, JSON.stringify(dataset))
console.log(`Wrote ${rows.length.toLocaleString()} rows, ${dataset.meta.products.length} products, ${dataset.meta.divisions.length} divisions`)
console.log(`Date range: ${dataset.meta.dateMin} -> ${dataset.meta.dateMax}`)
console.log(`Bytes: ${readFileSync(target).length.toLocaleString()}`)

if (existsSync(qualitySource)) {
  mkdirSync(dirname(qualityTarget), { recursive: true })
  writeFileSync(qualityTarget, readFileSync(qualitySource))
  console.log('Copied pipeline/data_quality_report.json -> public/data/data_quality_report.json')
} else {
  rmSync(qualityTarget, { force: true })
  console.log('No pipeline/data_quality_report.json found; the Data Quality page will show its unavailable state.')
}
