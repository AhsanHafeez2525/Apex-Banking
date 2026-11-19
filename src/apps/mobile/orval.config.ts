import { defineConfig } from 'orval';

export default defineConfig({
  banking: {
    input: {
      target: '../api/swagger.json',
    },
    output: {
      target: './src/lib/api/generated/endpoints.ts',
      schemas: './src/lib/api/generated/schemas',
      client: 'react-query',
      mode: 'tags-split',
      override: {
        mutator: {
          path: './src/lib/api/client.ts',
          name: 'apiClient',
        },
      },
    },
  },
});
