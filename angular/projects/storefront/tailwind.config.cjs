module.exports = {
  darkMode: 'class',
  content: [require('node:path').join(__dirname, 'src/**/*.{html,ts}').replaceAll('\\', '/')],
};
