/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.(ts|tsx)$': [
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
  testMatch: ['<rootDir>/src/**/*.(test|spec).ts'],
  extensionsToTreatAsEsm: ['.ts'],
  // Let Node ESM loader handle TS via ts-node when needed.
  // For more control, wire ts-jest transform, but v30 works without transpile for modern Node if code is ESM.
};

export default config;
