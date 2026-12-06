// Flags JavaScript that Node accepts but KubeJS's Rhino engine rejects, so it fails in CI instead of on
// the server. Usage: node tools/ci/rhino_lint.mjs <file.js>...   (needs acorn: npm install --no-save acorn)
// Known Rhino gaps (KubeJS 2101): shorthand object properties ({ a, b }), shorthand methods ({ f() {} }),
// classes, async functions and await, and const/let inside nested blocks of a function (see below).
import { readFileSync } from 'node:fs'
import * as acorn from 'acorn'

let bad = 0
let fnDepth = 0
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
  // const/let inside a nested block of a function (if/else, try, switch case, loop body): KubeJS's Rhino
  // hoists it to the function scope and throws "redeclaration of var <name>" the next time the block
  // runs, for example on the second hit in EntityEvents.beforeHurt. Use var there, or move it up.
  if (node.type === 'VariableDeclaration' && node.kind !== 'var' && parent && fnDepth > 0 &&
      ((parent.type === 'BlockStatement' && !parent.isFnBody) || parent.type === 'SwitchCase'))
    report(file, node, `'${node.kind} ${node.declarations.map(d => d.id.name || '...').join(', ')}' in a nested block: Rhino throws "redeclaration of var" when it runs again. Use var, or declare it at the top of the function`)
  if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') report(file, node, 'classes are not supported by Rhino')
  if ((node.type.includes('Function')) && node.async) report(file, node, 'async functions are not supported by Rhino')
  if (node.type === 'AwaitExpression') report(file, node, 'await is not supported by Rhino')
  const isFn = node.type.includes('Function')
  if (isFn && node.body && node.body.type === 'BlockStatement') node.body.isFnBody = true
  if (isFn) fnDepth++
  for (const key of Object.keys(node)) {
    if (key === 'loc') continue
    const v = node[key]
    if (Array.isArray(v)) v.forEach(c => walk(c, file, node))
    else if (v && typeof v.type === 'string') walk(v, file, node)
  }
  if (isFn) fnDepth--
}
for (const file of process.argv.slice(2)) {
  const ast = acorn.parse(readFileSync(file, 'utf8'), { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true })
  walk(ast, file, null)
}
process.exit(bad ? 1 : 0)
