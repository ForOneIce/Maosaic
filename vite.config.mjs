import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  // Avoid a development-server reload on the first HEIC import or long export.
  optimizeDeps: { include: ['heic-to/csp', 'fflate'] },
  plugins: [
    {
      name: 'license-notices',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source: readFileSync('LICENSE') })
        const notices = ['heic-to', 'fflate'].map((name) => {
          const root = `node_modules/${name}`
          const { version, repository } = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'))
          const url = typeof repository === 'string' ? repository : repository.url
          return `${name} ${version}\n${url}\n\n${readFileSync(`${root}/LICENSE`, 'utf8')}`
        })
        this.emitFile({ type: 'asset', fileName: 'image-codecs.txt', source: notices.join('\n\n') })
      },
    },
  ],
})
