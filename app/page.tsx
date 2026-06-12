'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { gsap } from 'gsap';

// Real data from GGEI algorithm run (10,000 events)
const ggeiData = {
  absolute: 354.56,
  current: 93.2,
  positivePercent: 70.8,
  eventsAnalyzed: 10000,
  causalLinks: 674,
  topPositive: [
    { year: 1796, name: "Smallpox Vaccine (Jenner)", score: 142.28, impact: "300M+ lives saved" },
    { year: 1928, name: "Penicillin Discovery (Fleming)", score: 118.04, impact: "500M+ lives saved" },
    { year: 1440, name: "Printing Press (Gutenberg)", score: 37.52, impact: "Knowledge explosion" },
  ],
  topNegative: [
    { year: 1206, name: "Mongol Conquests", score: -15.77, impact: "~40M deaths" },
    { year: 1492, name: "Columbus & Colonization", score: -14.75, impact: "Massive demographic collapse" },
  ]
};

export default function GGEIPlatform() {
  const sphereRef = useRef<HTMLCanvasElement>(null);
  const globeRef = useRef<HTMLCanvasElement>(null);
  const currentYearRef = useRef<HTMLSpanElement>(null);
  const [b2bResult, setB2bResult] = useState<any>(null);
  const [selectedEntity, setSelectedEntity] = useState<any>(null);

  // === 3D Moral Sphere (Hero) ===
  useEffect(() => {
    if (!sphereRef.current) return;

    const canvas = sphereRef.current;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(520, 520);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1000);
    camera.position.z = 5.2;

    const count = 7200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const radius = 2.15 + Math.random() * 1.1;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i3 + 2] = radius * Math.cos(phi);

      const moral = Math.random();
      if (moral > 0.71) {
        colors[i3] = 0; colors[i3+1] = 1; colors[i3+2] = 0.62; // Good
      } else if (moral < 0.19) {
        colors[i3] = 1; colors[i3+1] = 0.165; colors[i3+2] = 0.43; // Evil
      } else {
        colors[i3] = 1; colors[i3+1] = 0.84; colors[i3+2] = 0; // Contested
      }
      sizes[i] = Math.random() * 0.048 + 0.016;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.038,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let frame = 0;
    function animate() {
      requestAnimationFrame(animate);
      frame += 0.0012;
      points.rotation.y = frame * 0.55;
      points.rotation.x = Math.sin(frame * 0.35) * 0.22;
      renderer.render(scene, camera);
    }
    animate();

    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2.2;
      const y = (e.clientY / window.innerHeight - 0.5) * 1.8;
      gsap.to(points.rotation, { duration: 2.4, y: x * 0.9, x: y * 0.55, ease: "power2.out" });
    };
    window.addEventListener('mousemove', handleMouseMove);

    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // === Timeline Globe ===
  useEffect(() => {
    if (!globeRef.current) return;
    const canvas = globeRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw(year: number) {
      ctx!.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2 - 15;
      const r = 168;

      const grad = ctx!.createRadialGradient(cx - 65, cy - 85, 25, cx, cy, r * 1.35);
      grad.addColorStop(0, '#161616');
      grad.addColorStop(1, '#050505');
      ctx!.beginPath();
      ctx!.arc(cx, cy, r, 0, Math.PI * 2);
      ctx!.fillStyle = grad;
      ctx!.fill();

      ctx!.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx!.lineWidth = 1;
      for (let i = 1; i < 7; i++) {
        ctx!.beginPath();
        ctx!.arc(cx, cy, r * (i / 7), 0, Math.PI * 2);
        ctx!.stroke();
      }

      const hotspots = [
        { lat: 48, lon: 2.3, intensity: year > 1750 ? 0.92 : 0.35, type: 'good' },
        { lat: 40, lon: 116, intensity: 0.6, type: 'evil' },
        { lat: 34, lon: -118, intensity: year > 1850 ? 0.88 : 0.25, type: 'good' },
        { lat: 51.5, lon: -0.1, intensity: year > 1940 ? 0.75 : 0.5, type: year > 1945 ? 'good' : 'contested' },
      ];

      hotspots.forEach(h => {
        const phi = (90 - h.lat) * (Math.PI / 180);
        const theta = (h.lon + 180) * (Math.PI / 180);
        const x = cx + r * Math.sin(phi) * Math.cos(theta) * 0.82;
        const y = cy + r * Math.sin(phi) * Math.sin(theta) * 0.52 - 12;

        const color = h.type === 'good' ? '#00FF9D' : h.type === 'evil' ? '#FF2A6D' : '#FFD700';
        ctx!.shadowColor = color;
        ctx!.shadowBlur = 20;
        ctx!.fillStyle = color;
        ctx!.beginPath();
        ctx!.arc(x, y, 3.5 + h.intensity * 7, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.shadowBlur = 0;
      });

      ctx!.fillStyle = '#F5F5F7';
      ctx!.font = '700 48px Inter, system-ui';
      ctx!.textAlign = 'center';
      ctx!.fillText(String(Math.floor(year)), cx, cy + 18);
    }

    draw(2026);

    const handleScroll = () => {
      const progress = Math.min(window.scrollY / 1450, 1);
      const year = 1180 + progress * 846;
      if (currentYearRef.current) currentYearRef.current.textContent = Math.floor(year).toString();
      draw(year);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // B2B Demo
  const runEthicalAnalysis = (name: string) => {
    const normalized = name.toLowerCase();
    let score = 68;
    let risk = "Medium";
    let color = "#FFD700";
    let details = "Moderate historical controversies found.";

    if (['jensen huang', 'nvidia', 'nvda'].some(n => normalized.includes(n))) {
      score = 84; risk = "Low"; color = "#00FF9D"; details = "Strong positive legacy in technology democratization.";
    } else if (['exxon', 'xom', 'oil'].some(n => normalized.includes(n))) {
      score = 38; risk = "High"; color = "#FF2A6D"; details = "Significant negative environmental and geopolitical impact historically.";
    } else if (['genghis', 'khan'].some(n => normalized.includes(n))) {
      score = 12; risk = "Very High"; color = "#FF2A6D"; details = "One of the largest negative moral impacts in history.";
    }

    setB2bResult({ name, score, risk, color, details });
  };

  return (
    <div className="bg-[#050505] text-[#F5F5F7] min-h-screen">
      {/* NAV */}
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-[#050505]/90 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-x-4">
            <div className="w-8 h-8 rounded-2xl bg-white flex items-center justify-center">
              <span className="text-[#050505] font-bold text-3xl tracking-[-2px]">G</span>
            </div>
            <div>
              <div className="font-semibold text-2xl tracking-[-1.5px]">GGEI</div>
              <div className="text-[10px] text-white/40 -mt-1.5">GLOBAL MORAL INDEX • 2026</div>
            </div>
          </div>
          <div className="flex items-center gap-x-9 text-sm font-medium">
            <a href="#timeline" className="hover:text-white/70 transition-colors">Timeline</a>
            <a href="#graph" className="hover:text-white/70 transition-colors">Moral Graph</a>
            <a href="#b2b" className="hover:text-white/70 transition-colors">For Institutions</a>
            <button onClick={() => alert('API documentation would open here')} 
                    className="px-6 py-2.5 rounded-3xl border border-white/20 text-sm hover:bg-white/5">
              API
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="min-h-[100dvh] flex items-center pt-20 relative">
        <div className="max-w-5xl mx-auto px-8 text-center z-10">
          <div className="inline-flex items-center gap-x-2 px-5 py-1.5 rounded-3xl border border-white/10 mb-8 text-sm">
            <div className="w-1.5 h-1.5 bg-[#00FF9D] rounded-full animate-pulse" />
            LIVE DATA • JUNE 2026
          </div>

          <h1 className="text-[92px] leading-[0.86] font-semibold tracking-[-6.8px] mb-6">
            The Moral<br />State of Humanity
          </h1>
          <p className="max-w-lg mx-auto text-2xl text-white/70 mb-14">
            2000 years of human decisions,<br />quantified and visualized.
          </p>

          <div className="inline-block rounded-3xl border border-white/10 bg-white/5 px-16 py-9 mb-14 backdrop-blur-2xl">
            <div className="text-xs tracking-[4px] text-white/50 mb-1">GLOBAL MORAL INDEX</div>
            <div className="text-[108px] leading-none font-semibold tabular-nums tracking-[-7.5px] text-[#00FF9D]">
              +{ggeiData.absolute}
            </div>
            <div className="text-sm text-[#00FF9D] mt-2">+12.4 since 2020 • 70.8% positive impact</div>
          </div>

          <div className="flex justify-center gap-x-4">
            <button onClick={() => document.getElementById('timeline')?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-10 py-4 rounded-3xl bg-white text-[#050505] font-semibold active:scale-[0.985]">
              Explore the Timeline
            </button>
            <button onClick={() => document.getElementById('b2b')?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-10 py-4 rounded-3xl border border-white/20 font-medium">
              Institutional Access
            </button>
          </div>
        </div>

        <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden 2xl:block">
          <canvas ref={sphereRef} width={520} height={520} className="rounded-3xl" />
        </div>
      </section>

      {/* STATS */}
      <div className="border-y border-white/10 py-7">
        <div className="max-w-6xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-y-8 text-center">
          <div><div className="text-5xl font-semibold tabular-nums tracking-tighter">{ggeiData.eventsAnalyzed.toLocaleString()}</div><div className="text-white/60 text-sm mt-1">Events Analyzed</div></div>
          <div><div className="text-5xl font-semibold tabular-nums tracking-tighter text-[#00FF9D]">{ggeiData.positivePercent}%</div><div className="text-white/60 text-sm mt-1">Positive Moral Impact</div></div>
          <div><div className="text-5xl font-semibold tabular-nums tracking-tighter">+{ggeiData.current}</div><div className="text-white/60 text-sm mt-1">Current State Index</div></div>
          <div><div className="text-5xl font-semibold tabular-nums tracking-tighter">{ggeiData.causalLinks}</div><div className="text-white/60 text-sm mt-1">Causal Connections Mapped</div></div>
        </div>
      </div>

      {/* TIMELINE */}
      <section id="timeline" className="max-w-7xl mx-auto px-8 pt-20 pb-16">
        <div className="mb-14">
          <div className="text-xs tracking-[4px] text-white/50 mb-3">IMMERSIVE SCROLLEYTELLING</div>
          <h2 className="text-7xl font-semibold tracking-[-3.8px]">2000 Years of Moral Evolution</h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-x-8">
          <div className="lg:col-span-5 mb-12 lg:mb-0">
            <div className="sticky top-24">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-3 backdrop-blur-2xl">
                <canvas ref={globeRef} width={520} height={520} className="rounded-3xl w-full" />
                <div className="text-center py-6">
                  <div className="text-xs tracking-[3px] text-white/50">YEAR IN FOCUS</div>
                  <span ref={currentYearRef} className="block text-[72px] font-semibold tabular-nums tracking-[-4px] mt-1">2026</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-20 text-[17px]">
            {/* 1206 */}
            <div>
              <div className="flex items-center gap-x-4 mb-3">
                <div className="px-4 py-px text-xs border border-white/20 rounded-2xl">1206</div>
                <div className="text-[#FF2A6D] text-sm font-medium">MAJOR NEGATIVE IMPACT</div>
              </div>
              <h3 className="text-5xl font-semibold tracking-tight mb-3">Mongol Conquests</h3>
              <p className="text-white/70 max-w-prose">Genghis Khan’s campaigns cause one of the largest demographic collapses in history (~40 million deaths).</p>
              <div className="mt-5 text-[#FF2A6D] font-mono text-6xl font-semibold tracking-tighter">-15.77</div>
            </div>

            {/* 1796 */}
            <div>
              <div className="flex items-center gap-x-4 mb-3">
                <div className="px-4 py-px text-xs border border-white/20 rounded-2xl">1796</div>
                <div className="text-[#00FF9D] text-sm font-medium">TRANSFORMATIVE POSITIVE</div>
              </div>
              <h3 className="text-5xl font-semibold tracking-tight mb-3">Smallpox Vaccine</h3>
              <p className="text-white/70 max-w-prose">Edward Jenner develops the first vaccine. Ultimately leads to the eradication of smallpox — one of humanity’s greatest achievements.</p>
              <div className="mt-5 text-[#00FF9D] font-mono text-6xl font-semibold tracking-tighter">+142.3</div>
            </div>

            {/* 1945 */}
            <div>
              <div className="flex items-center gap-x-4 mb-3">
                <div className="px-4 py-px text-xs border border-white/20 rounded-2xl">1945</div>
                <div className="text-[#FFD700] text-sm font-medium">HIGHLY CONTESTED</div>
              </div>
              <h3 className="text-5xl font-semibold tracking-tight mb-3">End of WWII &amp; Atomic Age</h3>
              <p className="text-white/70 max-w-prose">Creation of the United Nations (positive) vs. atomic bombings and beginning of the nuclear era (contested moral weight).</p>
              <div className="mt-5 text-[#FFD700] font-mono text-6xl font-semibold tracking-tighter">+4.6 / -3.2</div>
            </div>
          </div>
        </div>
      </section>

      {/* MORAL GRAPH */}
      <section id="graph" className="border-y border-white/10 py-20 bg-black/30">
        <div className="max-w-6xl mx-auto px-8">
          <div className="text-center mb-12">
            <div className="text-xs tracking-[3px] text-white/50">CAUSAL RELATIONSHIPS</div>
            <h2 className="text-6xl font-semibold tracking-tight mt-2">The Moral Graph</h2>
          </div>

          <div className="glass rounded-3xl p-10 border border-white/10">
            <div className="grid md:grid-cols-3 gap-6">
              {[...ggeiData.topPositive, ...ggeiData.topNegative].map((item, index) => (
                <div 
                  key={index}
                  onClick={() => setSelectedEntity(item)}
                  className="glass p-6 rounded-2xl border border-white/10 hover:border-white/30 cursor-pointer transition-all active:scale-[0.985]"
                >
                  <div className="text-sm text-white/60">{item.year}</div>
                  <div className="font-semibold text-xl mt-2 leading-tight">{item.name}</div>
                  <div className={`mt-6 font-mono text-4xl tracking-tighter ${item.score > 0 ? 'text-[#00FF9D]' : 'text-[#FF2A6D]'}`}>
                    {item.score > 0 ? '+' : ''}{item.score}
                  </div>
                  <div className="text-xs text-white/60 mt-1">{item.impact}</div>
                </div>
              ))}
            </div>

            {selectedEntity && (
              <div className="mt-8 p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="font-semibold text-xl">{selectedEntity.name}</div>
                <div className="text-white/70 mt-2">Causal impact analysis would appear here in production (connected events, inherited moral weight, etc.).</div>
                <button onClick={() => setSelectedEntity(null)} className="mt-4 text-sm text-white/60 hover:text-white">Close</button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* B2B */}
      <section id="b2b" className="max-w-5xl mx-auto px-8 py-20">
        <div className="glass rounded-3xl p-14 border border-white/10">
          <div className="grid md:grid-cols-12 gap-x-12">
            <div className="md:col-span-5">
              <div className="text-xs tracking-[3px] text-white/50 mb-3">FOR INVESTORS &amp; GOVERNMENTS</div>
              <h2 className="text-6xl font-semibold tracking-tighter">Ethical Due Diligence</h2>
              <p className="mt-6 text-xl text-white/70">Institutional-grade moral risk scoring based on 2000 years of historical data and causal relationships.</p>
            </div>

            <div className="md:col-span-7 mt-12 md:mt-0">
              <div className="bg-black/60 border border-white/10 rounded-3xl p-8">
                <input 
                  type="text" 
                  placeholder="Search company, CEO, or historical figure..." 
                  className="w-full bg-white/5 border border-white/10 rounded-3xl px-7 py-4 text-lg mb-4 placeholder:text-white/40"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') runEthicalAnalysis((e.target as HTMLInputElement).value);
                  }}
                />
                <button 
                  onClick={() => runEthicalAnalysis('Jensen Huang')}
                  className="w-full py-4 rounded-3xl bg-white text-[#050505] font-semibold active:scale-[0.985]"
                >
                  Run Moral Risk Analysis
                </button>

                {b2bResult && (
                  <div className="mt-8 p-6 rounded-2xl border" style={{ borderColor: b2bResult.color + '40' }}>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-sm text-white/60">MORAL RISK SCORE</div>
                        <div className="text-7xl font-semibold tabular-nums tracking-tighter" style={{ color: b2bResult.color }}>{b2bResult.score}</div>
                      </div>
                      <div className="text-right">
                        <div className="px-4 py-1 rounded-2xl text-xs font-medium" style={{ background: b2bResult.color + '20', color: b2bResult.color }}>
                          {b2bResult.risk} Risk
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 text-sm text-white/70">{b2bResult.details}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="text-center py-16 text-xs text-white/50 border-t border-white/10">
        GGEI Platform • Built with data from 10,000+ historical events • Transparent methodology
      </footer>
    </div>
  );
}
