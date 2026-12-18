/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        maroon: {
          DEFAULT: '#7B1848',
          deep: '#4E0E30',
          soft: '#9A3D68',
        },
        blush: '#FFF7FA',
        ink: '#3A2433',
        gold: '#C9A04A',
      },
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Great Vibes"', 'cursive'],
      },
      boxShadow: {
        card: '0 16px 40px rgba(123, 24, 72, 0.08)',
      },
      keyframes: {
        kenburns: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.14)' },
        },
        rise: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        kenburns: 'kenburns 14s ease-in-out infinite alternate',
        rise: 'rise 0.7s ease both',
        floaty: 'floaty 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
