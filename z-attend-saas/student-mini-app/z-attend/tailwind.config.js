module.exports = {
  darkMode: ['selector', '[zaui-theme="dark"]'],
  content: ['./src/**/*.{js,jsx,ts,tsx,vue}'],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        mono: ['Roboto Mono', 'monospace'],
      },
    },
  },
};
