import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { ConsoleLog, fetchUtils, TwaGenerator, TwaManifest } from '@bubblewrap/core'

const here = dirname(fileURLToPath(import.meta.url))
const icons = join(here, '..', 'public', 'icons')
const target = join(here, 'build')

const [versionCode, versionName] = process.argv.slice(2)
if (!/^\d+$/.test(versionCode ?? '') || !versionName) {
  throw new Error('Usage: node generate.mjs <versionCode> <versionName>')
}

// Bubblewrap only reads icons over HTTP, so the repository's own icons are served locally
// instead of fetching them from the live site. Its default HTTP/2 client keeps the process alive.
fetchUtils.setFetchEngine('node-fetch')
const server = createServer(async (request, response) => {
  const file = normalize(join(icons, (request.url ?? '').split('?')[0]))
  if (!file.startsWith(icons + sep)) return response.writeHead(403).end()
  try {
    response.writeHead(200, { 'Content-Type': 'image/png' }).end(await readFile(file))
  } catch {
    response.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`

try {
  const config = JSON.parse(await readFile(join(here, 'twa-manifest.json'), 'utf8'))
  const manifest = new TwaManifest({
    ...config,
    appVersionCode: Number(versionCode),
    appVersion: versionName,
    iconUrl: `${origin}/icon-512.png`,
    maskableIconUrl: `${origin}/maskable-512.png`,
  })
  await new TwaGenerator().createTwaProject(target, manifest, new ConsoleLog('android'))
  await keepBrowserHelper()
} finally {
  server.close()
}

// The template minifies without keep rules, so R8 renames the helper's activities and the app
// crashes on launch when it enables one by class name.
async function keepBrowserHelper() {
  const gradle = join(target, 'app', 'build.gradle')
  const source = await readFile(gradle, 'utf8')
  const patched = source.replace(
    'minifyEnabled true',
    "minifyEnabled true\n            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'",
  )
  if (patched === source) throw new Error('build.gradle no longer has minifyEnabled true')
  await writeFile(gradle, patched)
  await writeFile(
    join(target, 'app', 'proguard-rules.pro'),
    ['-keep class com.google.androidbrowserhelper.** { *; }', '-keep class androidx.browser.** { *; }', ''].join('\n'),
  )
}
