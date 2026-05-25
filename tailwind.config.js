/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts,scss}"
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#f0fdfe',
          100: '#ccf7fb',
          200: '#99eef7',
          300: '#5dd8e8',
          400: '#2ec0d4',
          500: '#0E9FAE',
          600: '#0B8795',
          700: '#096f7b',
          800: '#095a64',
          900: '#0a4a52',
          950: '#052e35',
        },
        accent: {
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
        },
        danger: {
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
        },
        warn: {
          400: '#fbbf24',
          500: '#f59e0b',
        },
        surface: {
          50:  '#FFFFFF',
          100: '#F7F9FC',
          200: '#E8EDF3',
          300: '#D1D9E4',
          400: '#A8BAD0',
          500: '#7B93AE',
          600: '#5C7A96',
          700: '#3D5068',
          800: '#1B3A5C',
          900: '#122840',
          950: '#0A1826',
        }
      },

      fontFamily: {
        display: ['"Sora"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },

      boxShadow: {
        'glow': '0 0 20px rgba(98,114,241,0.3)',
        'glow-sm': '0 0 10px rgba(98,114,241,0.2)',
        'card': '0 4px 24px rgba(0,0,0,0.08)',
      },

      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s infinite',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },

  plugins: [],
}