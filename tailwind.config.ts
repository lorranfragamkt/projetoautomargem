import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#091326', 900: '#0b1730', 800: '#122342', 700: '#1b3155' },
        cyan: { 500: '#06b6d4', 400: '#22d3ee', 300: '#67e8f9' },
      },
      boxShadow: { soft: '0 12px 36px rgba(15, 23, 42, .07)' },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
} satisfies Config;
