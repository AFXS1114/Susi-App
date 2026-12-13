module.exports = {
  root: true,
  extends: ['expo', 'prettier'],
  plugins: ['prettier'],
  rules: {
    'prettier/prettier': 'error',
  },
  overrides: [
    {
      files: ['firebase/tests/**/*.js'],
      rules: {
        'no-undef': 'off',
      },
    },
  ],
};
