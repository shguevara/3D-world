import { readFileSync, writeFileSync } from 'node:fs'
const content = (p) => readFileSync('dist/' + p, 'utf8')
const notices = content('THIRD_PARTY_NOTICES.txt')
const html = content('index.html')
  .replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/, (_, p) => '<style>' + content(p) + '</style>')
  .replace(
    /<script type="module"[^>]+src="([^"]+)"><\/script>/,
    (_, p) => '<script type="module">' + content(p).replaceAll('</script', '<\\/script') + '</script>'
  )
  .replace('</body>', () => '<script type="text/plain" id="licenses">' + notices + '</script></body>')
writeFileSync('The-Journey-of-a-Tick.html', html)
