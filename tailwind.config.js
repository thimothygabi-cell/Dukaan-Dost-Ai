/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: { DEFAULT: '#FAF8F3', 50: '#FDFCF8', 100: '#FAF8F3', 200: '#F7F5EE' },
        card: '#FFFFFF',
        yellow: { pill: '#FDF3C4', deep: '#FBF0B8' },
        lavender: { DEFAULT: '#ECE5FF', deep: '#E4DAFF' },
        purple: {
          DEFAULT: '#6A4BFF',
          deep: '#6242FC',
          soft: '#8A73FF',
        },
        ink: { DEFAULT: '#1C1A17', soft: '#4A463F', muted: '#8A847A' },
      },
      fontFamily: {
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(28,26,23,0.04), 0 8px 24px -12px rgba(28,26,23,0.08)',
        pop: '0 12px 40px -8px rgba(106,75,255,0.45)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
