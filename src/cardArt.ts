/**
 * Lightweight procedural canvas artwork tailored to each project's domain.
 * Renders subtly behind the frosted glass card text with low alpha.
 */
export function mountCardArt(canvas: HTMLCanvasElement, projectId: string): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let raf = 0;
  let width = 0;
  let height = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const resize = () => {
    const rect = canvas.parentElement?.getBoundingClientRect();
    width = Math.max(200, Math.round(rect?.width ?? 520));
    height = Math.max(200, Math.round(rect?.height ?? 320));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const ro = new ResizeObserver(resize);
  if (canvas.parentElement) ro.observe(canvas.parentElement);

  // Precomputed nodes for YojanaSetu network constellation
  const nodes = Array.from({ length: 18 }, (_, i) => ({
    x: 0.12 + ((i * 37) % 80) / 100,
    y: 0.14 + ((i * 53) % 72) / 100,
    vx: ((i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.003)) * 0.18,
    vy: ((i % 3 === 0 ? 1 : -1) * (0.006 + (i % 5) * 0.002)) * 0.18,
  }));

  const asciiGlyphs = ['.', ':', '+', '*', '#', '%', '@'];
  const start = performance.now();

  const draw = (now: number) => {
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);

    if (projectId === 'pocket-mic') {
      // Live pulsing audio spectrum bars + smooth waveform
      const bars = 38;
      const gap = width / bars;
      for (let i = 0; i < bars; i++) {
        const n = i / bars;
        const env = Math.sin(n * Math.PI);
        const h =
          (14 +
            Math.abs(Math.sin(t * 2.8 + i * 0.42)) * 58 +
            Math.abs(Math.cos(t * 1.9 - i * 0.27)) * 32) *
          env;
        const x = i * gap + gap * 0.25;
        const grad = ctx.createLinearGradient(0, height * 0.88 - h, 0, height * 0.88);
        grad.addColorStop(0, 'rgba(125, 211, 252, 0.34)');
        grad.addColorStop(1, 'rgba(16, 185, 129, 0.03)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, height * 0.88 - h, gap * 0.5, h);
      }

      ctx.beginPath();
      for (let x = 0; x <= width; x += 6) {
        const u = x / width;
        const env = Math.sin(u * Math.PI);
        const y =
          height * 0.52 +
          Math.sin(u * 14 + t * 3.2) * 20 * env +
          Math.sin(u * 26 - t * 2.1) * 9 * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (projectId === 'yojnasetu') {
      // Glowing civic-tech network constellation
      for (const node of nodes) {
        const nx = (node.x + Math.sin(t * 0.4 + node.y * 8) * 0.025) * width;
        const ny = (node.y + Math.cos(t * 0.35 + node.x * 7) * 0.025) * height;
        for (const other of nodes) {
          const ox = (other.x + Math.sin(t * 0.4 + other.y * 8) * 0.025) * width;
          const oy = (other.y + Math.cos(t * 0.35 + other.x * 7) * 0.025) * height;
          const d = Math.hypot(nx - ox, ny - oy);
          if (d > 8 && d < 125) {
            ctx.strokeStyle = `rgba(252, 211, 77, ${(1 - d / 125) * 0.2})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(ox, oy);
            ctx.stroke();
          }
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const nx = (node.x + Math.sin(t * 0.4 + node.y * 8) * 0.025) * width;
        const ny = (node.y + Math.cos(t * 0.35 + node.x * 7) * 0.025) * height;
        const pulse = 2 + Math.sin(t * 2.2 + i) * 0.9;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(245, 208, 138, 0.42)' : 'rgba(232, 121, 249, 0.3)';
        ctx.beginPath();
        ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (projectId === 'eyes-of-the-luck') {
      // Minimal blinking ASCII iris dot-matrix
      const cx = width * 0.72;
      const cy = height * 0.44;
      const blink = Math.pow(Math.max(0, Math.sin(t * 0.62)), 18);
      const openScale = 1 - blink * 0.88;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let gx = -9; gx <= 9; gx++) {
        for (let gy = -5; gy <= 5; gy++) {
          const x = cx + gx * 14;
          const y = cy + gy * 13 * openScale;
          const rx = gx / 8.5;
          const ry = gy / 4.2;
          const eyeShape = rx * rx + ry * ry;
          if (eyeShape > 1.05) continue;
          const irisDist = Math.hypot(gx * 14, gy * 13);
          const isPupil = irisDist < 18;
          const isIris = irisDist < 42;
          const idx = isPupil
            ? 6
            : isIris
              ? 3 + (Math.abs(gx + gy + Math.floor(t * 2)) % 2)
              : Math.abs(gx + gy) % 3;
          ctx.fillStyle = isPupil
            ? 'rgba(236, 72, 153, 0.48)'
            : isIris
              ? 'rgba(216, 180, 254, 0.36)'
              : 'rgba(167, 139, 250, 0.16)';
          ctx.fillText(asciiGlyphs[idx], x, y);
        }
      }
    } else if (projectId === 'sonic-modem') {
      // Dual-frequency FSK acoustic carrier ripples + traveling signal packets
      const cx = width * 0.76;
      const cy = height * 0.46;
      for (let r = 0; r < 5; r++) {
        const radius = ((t * 36 + r * 36) % 180) + 12;
        const alpha = Math.max(0, (1 - radius / 192) * 0.28);
        ctx.strokeStyle =
          r % 2 === 0 ? `rgba(253, 164, 175, ${alpha})` : `rgba(125, 211, 252, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      for (let x = 0; x <= width; x += 4) {
        const u = x / width;
        const bit = Math.sin(u * 22 - t * 2.4) > 0 ? 22 : 10;
        const y = height * 0.78 + Math.sin(u * bit * 2.4 + t * 5) * 14 * Math.sin(u * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.26)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    raf = requestAnimationFrame(draw);
  };

  raf = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}
