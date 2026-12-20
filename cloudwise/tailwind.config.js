module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.js', './components/**/*.js'],
  theme: { extend: {
    colors: { brand: { 50:'#eef2ff',100:'#e0e7ff',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca' }, night: { 900:'#0b1020', 800:'#111833', 700:'#1a2347' } },
    keyframes: { fade: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } } },
    animation: { fade: 'fade .35s ease-out both' } } },
  plugins: [],
};
