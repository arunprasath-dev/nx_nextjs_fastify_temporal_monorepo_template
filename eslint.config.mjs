// @ts-nocheck
import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import prettier from 'eslint-config-prettier';

export default [
  // Global ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '.nx/**',
      'pnpm-store/**',
      '**/*.d.ts',
      '**/migrations/**',
      // Ignore Jest config files (handled by Jest, not app tsconfigs)
      '**/jest.config.{js,cjs,mjs,ts}',
      '**/commitlint.config.{js,cjs,mjs,ts}',
    ],
  },

  // Base JS recommended
  js.configs.recommended,

  // TypeScript (type-aware via projectService)
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parser: tsParser,
      parserOptions: { projectService: true },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      // Disable no-undef for TS - TS compiler handles this better
      'no-undef': 'off',
      // Keep rule set minimal; rely on TS compiler for most checks
      '@typescript-eslint/consistent-type-imports': 'warn',
      // Stricter but safe TS rules (warn-level)
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      '@typescript-eslint/no-floating-promises': 'warn',
      '@typescript-eslint/no-misused-promises': 'warn',
      '@typescript-eslint/consistent-type-definitions': ['warn', 'type'],
      '@typescript-eslint/no-explicit-any': 'off',
      // Let TS handle unused vars; or enable next line instead
      // '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Node config for build scripts and config files
  {
    files: [
      '**/*.config.{js,cjs,mjs,ts}',
      '**/scripts/**/*.{js,ts}',
      'packages/**/tsup.config.ts',
      'packages/**/drizzle.config.ts',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        // Node 22 globals
        global: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
        module: 'readonly',
        require: 'readonly',
      },
      // Allow linting of TS config files not part of a tsconfig project
      parser: tsParser,
      parserOptions: {
        projectService: true,
        // Explicit list only; wildcards are disallowed by typescript-eslint for perf
        // Add other standalone config files here if they error similarly
        allowDefaultProject: [
          'eslint.config.mjs',
          'apps/ui/jest.config.mjs',
          'apps/api/jest.config.mjs',
        ],
      },
    },
  },

  // UI (Next.js) browser globals
  {
    files: ['apps/ui/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        fetch: 'readonly',
        Request: 'readonly',
        Response: 'readonly',
        Headers: 'readonly',
      },
    },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },

  // Node app globals (api and temporal-worker)
  {
    files: ['apps/api/**/*.ts', 'apps/temporal-worker/**/*.ts'],
    languageOptions: {
      globals: {
        process: 'readonly',
        Buffer: 'readonly',
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearTimeout: 'readonly',
        clearInterval: 'readonly',
        console: 'readonly',
      },
    },
  },

  // Prettier: disable rules that conflict with Prettier formatting
  prettier,
];
