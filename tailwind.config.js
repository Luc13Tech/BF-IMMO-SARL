
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1E2027',
          soft: '#33353E',
        },
        brand: {
          red: '#E2231A',
          redDark: '#A8140F',
          gold: '#B8923A',
          goldSoft: '#D8BD7E',
        },
        // Administration — palette « Terre & Lumière »
        forest: { DEFAULT: '#2F5D46', d: '#1D3A2C' },
        terra: { DEFAULT: '#B5603B', d: '#95492A' },
        sun: { DEFAULT: '#C9A45C', l: '#E5CF9F' },
        side: { DEFAULT: '#1C2620', 2: '#26332B' },
        gbg: '#F6F2EA',
        gink: '#23211E',
        gline: '#E6DED1',
        gsand: '#F1EBE1',
        ivory: '#F7F4EE',
        gdanger: '#B3452F',
        paper: '#FFFFFF',
        offwhite: '#F7F7F5',
        line: 'rgba(30,32,39,0.12)',
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        brand: ['"Times New Roman"', 'Times', 'serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      borderRadius: {
        card: '14px',
      },
      boxShadow: {
        soft: '0 20px 40px -22px rgba(30,32,39,0.35)',
        gnah: '0 1px 2px rgba(35,33,30,.05), 0 6px 22px rgba(35,33,30,.06)',
      },
      keyframes: {
        shimmer: {
          '100%': {
            transform: 'translateX(100%)',
          },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
