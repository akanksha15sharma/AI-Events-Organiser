// Test-only loader: use the installed TypeScript compiler, not Node's optional native TS build.
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import ts from "typescript"
export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && new URL(url).pathname.endsWith(".ts")) {
    const source = await readFile(fileURLToPath(url), "utf8")
    const output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        verbatimModuleSyntax: true,
      },
      fileName: fileURLToPath(url),
    })
    return { format: "module", source: output.outputText, shortCircuit: true }
  }
  return nextLoad(url, context)
}
