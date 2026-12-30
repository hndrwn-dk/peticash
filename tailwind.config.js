/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        gray: {
          50: '#f5f5f7',
          100: '#ededf0',
          200: '#e3e3e8',
          300: '#d2d2d7',
          400: '#86868b',
          500: '#6a6a6f',
          600: '#56565b',
          700: '#424245',
          800: '#2c2c2e',
          900: '#1d1d1f',
        },
        blue: {
          50: '#eef5fe',
          100: '#dceafd',
          600: '#0071e3',
          700: '#0062c4',
          800: '#004f9e',
        },
      },
    },
  },
  plugins: [],
}
