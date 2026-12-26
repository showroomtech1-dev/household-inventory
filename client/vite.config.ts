import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // An occupied port is an error: the API only accepts the origin it was told about, so moving silently would break sign-in.
  server: { port: 5173, strictPort: true },
  // Fonts stay as files: inlined ones become data: URLs, which the CSP in vercel.json refuses.
  build: { sourcemap: false, assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined) },
})
