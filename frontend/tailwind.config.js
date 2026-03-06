/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#EBF3FE',
          100: '#D6E8FD',
          500: '#0078D4',
          600: '#006BBE',
          700: '#005EA8',
        },
        sidebar: {
          bg:     '#FFFFFF',
          border: '#E0E0E0',
          active: '#EBF3FE',
        },
      },
    },
  },
  plugins: [],
}