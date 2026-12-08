/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#7057E8',
          hover: '#5B43D1',
          light: '#EEF0FF',
          blue: '#3B82F6',
        },
        surface: {
          bg: '#F8F9FC',
          card: '#FFFFFF',
          border: '#E9EAF0',
        },
        ink: {
          main: '#20212A',
          secondary: '#858797',
        },
        status: {
          success: '#16A36A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(32, 33, 42, 0.05), 0 8px 24px rgba(112, 87, 232, 0.05)',
        soft: '0 4px 20px rgba(32, 33, 42, 0.06)',
      },
    },
  },
  plugins: [],
};

