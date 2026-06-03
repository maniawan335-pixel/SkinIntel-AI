/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#f97316',
          hover: '#ea580c',
          light: '#ffedd5',
          soft: '#fff7ed',
        },
        secondary: '#6366f1',
        success: '#10b981',
        warning: '#f59e0b',
        danger: '#ef4444',
        info: '#0ea5e9',
        'bg-main': '#f8fafc',
        'bg-sidebar': '#0f172a',
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
      },
      borderRadius: {
        'xl': '24px',
      },
      backdropBlur: {
        'glass': '12px',
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.02)' },
        }
      },
      animation: {
        slideUp: 'slideUp 0.6s ease-out',
        fadeIn: 'fadeIn 0.8s ease-in',
        pulseSoft: 'pulseSoft 2s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}
