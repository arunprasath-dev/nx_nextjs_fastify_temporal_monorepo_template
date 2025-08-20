/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  transform: {
    '^.+\.(ts|tsx)$': [
      '@swc/jest',
      {
        jsc: {
          target: 'es2022',
          parser: { syntax: 'typescript', tsx: false },
        },
        module: { type: 'es6' },
      },
    ],
  },
  moduleNameMapper: {},
  testMatch: ['<rootDir>/src/activities/**/*.(test|spec).ts'],
  extensionsToTreatAsEsm: ['.ts'],
};

export default config;
