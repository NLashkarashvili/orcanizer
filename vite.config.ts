import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // A fixed zone with daylight saving, so date tests are deterministic and cover clock changes.
  test: { environment: 'node', env: { TZ: 'Europe/London' } },
});
