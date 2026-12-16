import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Vite keeps public/static intact, so clear only its ignored output directory.
const generatedAssets = fileURLToPath(new URL('../../public/assets/', import.meta.url))
rmSync(generatedAssets, { recursive: true, force: true })
