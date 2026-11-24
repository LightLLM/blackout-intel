#!/usr/bin/env node
/**
 * Phase Zero feasibility probe for FieldVault Blackout.
 * Records environment facts. Does not fabricate on-device success.
 */
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

function sh(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8' }).trim()
  } catch (e) {
    return `ERROR: ${e.message}`
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  node: process.version,
  npm: sh('npm -v'),
  chrome: sh('google-chrome --version || echo unavailable'),
  cpu: sh("grep -m1 'model name' /proc/cpuinfo || true"),
  gpu: sh('ls /dev/dri 2>/dev/null || echo no-/dev/dri'),
  nvidia: sh('nvidia-smi 2>/dev/null | head -3 || echo no-nvidia'),
  languageModelInHeadlessChrome: null,
  firebaseSdk: sh("node -e \"import('firebase/package.json',{with:{type:'json'}}).then(m=>console.log(m.default.version))\""),
  notes: [],
}

try {
  const dom = sh(
    `timeout 40 google-chrome --headless=new --disable-gpu --no-sandbox --virtual-time-budget=8000 --dump-dom 'data:text/html,<pre id=o></pre><script>document.getElementById("o").textContent=JSON.stringify({lm:typeof LanguageModel})</script>' 2>/dev/null | sed -n "s/.*\\({\\\"lm\\\":[^}]*}\\).*/\\1/p" | head -1`,
  )
  report.languageModelInHeadlessChrome = dom || 'unparsed'
  if (dom.includes('"undefined"') || dom.includes('undefined')) {
    report.notes.push(
      'LanguageModel is undefined in headless Chrome on this host. Genuine on-device inference is NOT available here.',
    )
  }
} catch (e) {
  report.languageModelInHeadlessChrome = String(e)
  report.notes.push('Failed to probe LanguageModel in headless Chrome.')
}

report.notes.push(
  'On-device inference requires Chrome Desktop 139+ with Gemini Nano / Prompt API available on supported hardware.',
)
report.notes.push(
  'App-level policy refuses ONLY_ON_DEVICE SDK calls when LanguageModel is absent (firebase-js-sdk#10635 mitigation).',
)
report.notes.push(
  'When local AI is unavailable, FieldVault uses labeled deterministic document search — not simulated AI.',
)

writeFileSync('docs/FEASIBILITY_RESULTS.json', JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 2))
