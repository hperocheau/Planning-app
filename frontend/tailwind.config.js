// =============================================================
//  tailwind.config.js
//  Chemin : frontend/tailwind.config.js
// =============================================================
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary:   { DEFAULT: '#4F46E5', light: '#818CF8', dark: '#3730A3' },
        secondary: { DEFAULT: '#0891B2', light: '#38BDF8', dark: '#0E7490' },
      },
    },
  },
  plugins: [],
};
