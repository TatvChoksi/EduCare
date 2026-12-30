/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'sans-serif']
      },
      colors: {
        midnight: '#090B18',
        navy: '#101426',
        surface: '#171C32',
        brand: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9'
        },
        neon: {
          blue: '#38BDF8',
          cyan: '#22D3EE',
          green: '#34D399'
        }
      }
    }
  },
  plugins: []
};
