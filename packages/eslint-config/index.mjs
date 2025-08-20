export default {
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'prettier'],
  overrides: [
    {
      files: ['**/*.cjs', '**/*.mjs', '**/*.js'],
      parser: 'espree',
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      env: { node: true },
      rules: {},
    },
  ],
  rules: {
    '@typescript-eslint/consistent-type-imports': 'warn',
  },
  ignorePatterns: ['dist/**', '**/*.d.ts', '**/*.config.mjs', '**/jest.config.mjs'],
};
