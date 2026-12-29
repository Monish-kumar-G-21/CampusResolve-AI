import {build} from 'vite'
import {writeFile} from 'node:fs/promises'
await build({base:'./',build:{outDir:'docs',emptyOutDir:true,license:true}})
await writeFile('docs/.nojekyll','')
