/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tealDeep: '#075E63',
        tealPrimary: '#168C89',
        tealLight: '#DDF1EF',
        ivory: '#FAF9F5',
        charcoal: '#263238',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 10px 35px -10px rgba(7, 94, 99, 0.10)',
        card: '0 4px 20px -4px rgba(38, 50, 56, 0.06)',
      },
    },
  },
  plugins: [],
}
