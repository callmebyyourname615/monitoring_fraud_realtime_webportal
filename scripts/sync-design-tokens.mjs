import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

// Copy the reference verbatim, then derive the JSON without approximating values.
const reference = process.argv[2]
if (!reference) {
  throw new Error('Usage: pnpm tokens:sync <path-to-Webportal/src/tokens.css>')
}
const root = fileURLToPath(new URL('../', import.meta.url))
const css = await readFile(path.resolve(reference), 'utf8')
const tokens = {
  $description: 'Exact Webportal design tokens, generated from its src/tokens.css. Motion tokens live in src/animation/motion.ts. See DESIGN_TRACE.md.',
}
let count = 0
for (const [, group, name, rawValue] of css.matchAll(/--(color|space|radius|font|layout|shadow)-([\w-]+):\s*([^;]+);/g)) {
  const value = rawValue.trim()
  const type = group === 'color' ? 'color'
    : group === 'shadow' ? 'string'
    : name === 'family' ? 'fontFamily'
    : name.startsWith('weight-') ? 'fontWeight'
    : name.startsWith('line-') ? 'number'
    : 'dimension'
  tokens[group] ??= {}
  tokens[group][name] = { $type: type, $value: ['fontWeight', 'number'].includes(type) ? Number(value) : value }
  count += 1
}
if (!count || !tokens.color?.background || !tokens.layout?.['header-height']) {
  throw new Error('The reference must contain the Webportal design tokens.')
}
await writeFile(path.join(root, 'src/tokens.css'), css)
await writeFile(path.join(root, 'src/tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`)
console.log(`Synchronized ${count} tokens from ${path.resolve(reference)}`)
