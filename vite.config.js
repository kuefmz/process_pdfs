import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative, so the build works on github.io/process_pdfs/ and on a custom domain
  plugins: [react()],
})