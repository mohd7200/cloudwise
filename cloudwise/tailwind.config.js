module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.js', './components/**/*.js'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FAF5EE',
          100: '#F2E7D8',
          200: '#E5D1B8',
          300: '#D4B48C',
          400: '#B58456',
          500: '#8B5A2B',
          600: '#6B3E26',
          700: '#4A2C1D',
          800: '#351F14',
          900: '#231710',
        },
        cream: {
          50: '#FFFDFA',
          100: '#FAF7F3',
          200: '#F3ECE2',
          300: '#E6DDD1',
        },
        night: {
          950: '#100B08',
          900: '#16100C',
          800: '#211812',
          700: '#2C2018',
          600: '#3B2B20',
        },
      },
      boxShadow: {
        warm: '0 8px 28px -10px rgba(74, 44, 29, 0.14), 0 2px 8px -2px rgba(74, 44, 29, 0.06)',
        'warm-lg': '0 18px 42px -14px rgba(74, 44, 29, 0.24), 0 4px 14px -4px rgba(181, 132, 86, 0.22)',
        glow: '0 0 0 1px rgba(181, 132, 86, 0.42), 0 12px 32px -10px rgba(139, 90, 43, 0.28)',
      },
      keyframes: {
        fade: {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to: { opacity: 1, transform: 'none' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 1 },
          '50%': { opacity: 0.45 },
        },
      },
      animation: {
        fade: 'fade .38s cubic-bezier(.22,1,.36,1) both',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
