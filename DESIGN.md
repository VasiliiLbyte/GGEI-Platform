# DESIGN.md — GGEI Web Platform v2.0

theme:
  base: dark
  aesthetic: premium-fintech-meets-editorial
  glassmorphism: true

colors:
  background: '#050505'
  good: '#00FF9D'
  evil: '#FF2A6D'
  contested: '#FFD700'
  text-primary: '#F5F5F7'

typography:
  display: 'Geist Variable'
  body: 'Inter'

motion:
  engine: gsap + framer-motion

webgl:
  particles: true
  instanced: true

performance:
  target_lcp: < 1.8s
  sustainable: true