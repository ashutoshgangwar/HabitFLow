module.exports = {
  preset: 'react-native',
  watchman: false,
  setupFiles: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native-progress)/)',
  ],
};
