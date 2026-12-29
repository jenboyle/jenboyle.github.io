import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import legacy from "@vitejs/plugin-legacy";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: ["defaults", "iOS >= 12"],
      // iOS 12 supports modules, so it also needs polyfills in the modern build.
      modernPolyfills: true,
    }),
  ],
});
