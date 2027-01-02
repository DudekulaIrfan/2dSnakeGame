import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    // Arena previews are served through a generated sandbox hostname.
    allowedHosts: true,
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000,
    },
  },
});
