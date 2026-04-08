export default {
  larevela: {
    input: './openapi.json',
    output: {
      mode: 'tags-split',
      target: 'src/api/generated/api.ts',
      schemas: 'src/api/generated/models',
      client: 'axios',
      mock: false,
      override: {
        query: {
          useQuery: true,
          useInfinite: true,
        }
      }
    },
    hooks: {
      afterAllFilesWrite: 'npx prettier --write',
    },
  },
}
