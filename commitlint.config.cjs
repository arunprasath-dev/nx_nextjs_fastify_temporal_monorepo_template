module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Disable subject-case (don't enforce sentence/pascal/upper case on commit subject)
    'subject-case': [0],
  },
  // Ignore all commit messages (effectively disable commitlint checks)
  ignores: [(commit) => true],
};
