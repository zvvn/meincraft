// Flags JavaScript that Node accepts but KubeJS's Rhino engine rejects, so it fails in CI instead of on
// the server. Usage: node tools/ci/rhino_lint.mjs <file.js>...   (needs acorn: npm install --no-save acorn)
// Known Rhino gaps (KubeJS 2101): shorthand object properties ({ a, b }), shorthand methods ({ f() {} }),
// classes, async functions and await.
import { readFileSync } from 'node:fs'
import * as acorn from 'acorn'

let bad = 0
const report = (file, node, msg) => {
  const { line, column } = node.loc.start
  console.log(`${file}:${line}:${column + 1}: ${msg}`)
  bad++
}
const walk = (node, file, parent) => {
  if (!node || typeof node.type !== 'string') return
  if (node.type === 'Property' && parent && parent.type === 'ObjectExpression') {
    if (node.shorthand) report(file, node, `shorthand property '${node.key.name}' is not supported by Rhino: write '${node.key.name}: ${node.key.name}'`)
    if (node.method) report(file, node, 'shorthand method is not supported by Rhino: write \'name: (...) => ...\'')
  }
  if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') report(file, node, 'classes are not supported by Rhino')
  if ((node.type.includes('Function')) && node.async) report(file, node, 'async functions are not supported by Rhino')
  if (node.type === 'AwaitExpression') report(file, node, 'await is not supported by Rhino')
  for (const key of Object.keys(node)) {
    if (key === 'loc') continue
    const v = node[key]
    if (Array.isArray(v)) v.forEach(c => walk(c, file, node))
    else if (v && typeof v.type === 'string') walk(v, file, node)
  }
}
for (const file of process.argv.slice(2)) {
  const ast = acorn.parse(readFileSync(file, 'utf8'), { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true })
  walk(ast, file, null)
}
process.exit(bad ? 1 : 0)
