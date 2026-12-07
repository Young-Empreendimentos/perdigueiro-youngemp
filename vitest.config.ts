import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// O motor de viabilidade (src/painel-proprietario/motor) é uma cópia do sistema de Viabilidade, com os testes de lá,
// que leem arquivo do disco: rodam em ambiente Node, como lá (no jsdom, o Vite troca o endereço do arquivo por um
// endereço de página). O resto do Perdigueiro roda em jsdom.
const MOTOR = "src/painel-proprietario/motor/**/*.{test,spec}.{ts,tsx}";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    projects: [
      { extends: true, test: { name: "perdigueiro", environment: "jsdom", include: ["src/**/*.{test,spec}.{ts,tsx}"], exclude: [MOTOR] } },
      { extends: true, test: { name: "motor", environment: "node", include: [MOTOR] } },
    ],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
