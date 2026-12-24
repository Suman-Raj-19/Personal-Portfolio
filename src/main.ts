import './style.css';
import { answerVisitorQuery, AssistantReply } from './assistant';
import { audioEngine } from './audio';
import { mountCardArt } from './cardArt';
import { fetchGitHubTelemetry } from './githubStats';
import {
  PORTFOLIO_OWNER,
  PORTFOLIO_PROJECTS,
  PortfolioProject,
  SKILL_CLUSTERS,
  WEB3FORMS_ACCESS_KEY,
} from './portfolioData';
import { PALETTE_PRESETS, WebGLWorld } from './world';

const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement;
const header = document.getElementById('hud-header') as HTMLElement;
const dots = Array.from(document.querySelectorAll<HTMLButtonElement>('.dot'));
const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'));
const hudCoords = document.getElementById('hud-coords') as HTMLElement;
const chapterCounter = document.getElementById('chapter-counter') as HTMLElement;
const hudFooter = document.querySelector('.hud-footer') as HTMLElement;
const topProgress = document.getElementById('top-progress') as HTMLElement;

// Cinematic 1.1s Preloader sequence
const preloader = document.getElementById('preloader') as HTMLElement | null;
const preloaderFill = document.getElementById('preloader-fill') as HTMLElement | null;
const preloaderPct = document.getElementById('preloader-pct') as HTMLElement | null;
const preloaderStatus = document.getElementById('preloader-status') as HTMLElement | null;
if (preloader && preloaderFill && preloaderPct && preloaderStatus) {
  const startT = performance.now();
  const duration = 950;
  const tickLoader = (now: number) => {
    const p = Math.min(1, (now - startT) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    const pct = Math.round(eased * 100);
    preloaderFill.style.width = `${pct}%`;
    preloaderPct.textContent = `${String(pct).padStart(2, '0')}%`;
    if (p > 0.35 && p < 0.78) preloaderStatus.textContent = 'COMPILING SHADERS...';
    if (p >= 0.78 && p < 1) preloaderStatus.textContent = 'WORLD READY';
    if (p < 1) {
      requestAnimationFrame(tickLoader);
    } else {
      preloader.classList.add('is-done');
      preloader.setAttribute('aria-hidden', 'true');
    }
  };
  requestAnimationFrame(tickLoader);
}

let lastActiveStage = -1;

// Unique iridescent glass tint for each project card (matching reel carousel aesthetic)
const CARD_TINTS = [
  {
    a: 'rgba(56, 189, 248, 0.18)',
    b: 'rgba(16, 185, 129, 0.14)',
    glow: 'rgba(56, 189, 248, 0.16)',
    accent: '#7dd3fc',
  },
  {
    a: 'rgba(245, 158, 11, 0.18)',
    b: 'rgba(217, 70, 239, 0.13)',
    glow: 'rgba(245, 208, 138, 0.18)',
    accent: '#fcd34d',
  },
  {
    a: 'rgba(139, 92, 246, 0.2)',
    b: 'rgba(236, 72, 153, 0.14)',
    glow: 'rgba(167, 139, 250, 0.2)',
    accent: '#d8b4fe',
  },
  {
    a: 'rgba(244, 63, 94, 0.18)',
    b: 'rgba(56, 189, 248, 0.14)',
    glow: 'rgba(244, 63, 94, 0.16)',
    accent: '#fda4af',
  },
];

// Render 3D Helical Diagonal Carousel Cards (Bottom-Right -> Center -> Upper-Left)
const carouselStage = document.getElementById('carousel-stage') as HTMLElement;
const carouselMenu = document.getElementById('carousel-menu') as HTMLElement;
const carouselTrack = document.getElementById('section-1') as HTMLElement;
const carouselActiveNum = document.getElementById('carousel-active-num') as HTMLElement;
const carouselRailFill = document.getElementById('carousel-rail-fill') as HTMLElement;

carouselStage.innerHTML = PORTFOLIO_PROJECTS.map((p, idx) => {
  const t = CARD_TINTS[idx % CARD_TINTS.length];
  return `
  <article
    class="helix-card spotlight-card"
    data-helix-idx="${idx}"
    style="--tint-a:${t.a}; --tint-b:${t.b}; --tint-glow:${t.glow}; --tint-accent:${t.accent};"
  >
    <canvas class="helix-card-art" data-art-id="${p.id}" aria-hidden="true"></canvas>
    <div class="helix-card-top">
      <span class="helix-card-emblem">${p.index} // ${p.year}</span>
      <span>${p.category}</span>
    </div>
    <div>
      <h3 class="helix-card-title">${p.title}</h3>
      <p class="helix-card-summary" style="margin-top:12px">${p.summary}</p>
    </div>
    <div class="helix-card-impact">✦ ${p.impact}</div>
    <div class="helix-card-footer">
      <div class="proj-stack">
        ${p.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}
      </div>
      <div class="helix-card-actions">
        <button class="pill-btn pill-btn--accent pill-btn--sm" data-open-case="${p.id}">
          CASE STUDY →
        </button>
        <a class="pill-btn pill-btn--sm" href="${p.repoUrl}" target="_blank" rel="noreferrer" style="text-decoration: none">
          GITHUB ↗
        </a>
        ${
          p.liveUrl
            ? `<a class="pill-btn pill-btn--sm" href="${p.liveUrl}" target="_blank" rel="noreferrer" style="text-decoration: none">LIVE ↗</a>`
            : ''
        }
      </div>
    </div>
  </article>`;
}).join('');

carouselMenu.innerHTML = PORTFOLIO_PROJECTS.map(
  (p, idx) => `
  <button class="carousel-menu-btn ${idx === 0 ? 'is-active' : ''}" data-carousel-jump="${idx}">
    <span class="selector-idx">${p.index}</span>
    <span>${p.title}</span>
  </button>`
).join('');

const helixCards = Array.from(document.querySelectorAll<HTMLElement>('.helix-card'));
// Mount bespoke generative canvas artwork behind each card
carouselStage.querySelectorAll<HTMLCanvasElement>('.helix-card-art').forEach((artCanvas) => {
  const id = artCanvas.dataset.artId ?? '';
  mountCardArt(artCanvas, id);
});
const carouselMenuBtns = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-carousel-jump]')
);

// Populate Work Modal Grid
const modalWorkGrid = document.getElementById('modal-work-grid') as HTMLElement;
modalWorkGrid.innerHTML = PORTFOLIO_PROJECTS.map(
  (p) => `
  <article class="work-item" data-case-id="${p.id}">
    <div class="work-tag">${p.index} // ${p.category} · ${p.year}</div>
    <h3>${p.title}</h3>
    <p>${p.summary}</p>
    <div class="proj-stack">${p.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}</div>
  </article>`
).join('');

// Populate Tech Stack Grid
const skillsGrid = document.getElementById('skills-grid') as HTMLElement;
skillsGrid.innerHTML = SKILL_CLUSTERS.map(
  (group, idx) => `
  <div class="skill-group spotlight-card reveal" data-speed="${idx === 1 ? '-0.04' : '0.04'}" data-tilt>
    <div class="skill-group-title">${group.group}</div>
    <div class="skill-chips">
      ${group.items.map((item) => `<span class="stack-chip">${item}</span>`).join('')}
    </div>
  </div>`
).join('');

// Populate CS Education (2025-2029) & Core CS Fundamentals
const coreCsChips = document.getElementById('core-cs-chips');
if (coreCsChips) {
  coreCsChips.innerHTML = PORTFOLIO_OWNER.coreCS
    .map((c) => `<span class="stack-chip">${c}</span>`)
    .join('');
}

const milestoneList = document.getElementById('milestone-list');
if (milestoneList) {
  milestoneList.innerHTML = PORTFOLIO_OWNER.milestones
    .map(
      (m) => `
      <div class="milestone-row">
        <span class="milestone-year">${m.year}</span>
        <span>${m.label}</span>
      </div>`
    )
    .join('');
}

// Populate Achievements & Experience Showcase
const achievementsGrid = document.getElementById('achievements-grid');
if (achievementsGrid) {
  achievementsGrid.innerHTML = PORTFOLIO_OWNER.achievements
    .map(
      (a) => `
      <article class="ach-item">
        <div class="ach-top">
          <span class="ach-badge">${a.badge}</span>
          <span class="ach-date">${a.date}</span>
        </div>
        <h3 class="ach-title">${a.title}</h3>
        <div class="ach-org">${a.org}</div>
      </article>`
    )
    .join('');
}

// Show Resume button automatically when resumeUrl is configured
const btnResume = document.getElementById('btn-resume') as HTMLAnchorElement | null;
if (btnResume && PORTFOLIO_OWNER.resumeUrl) {
  btnResume.href = PORTFOLIO_OWNER.resumeUrl;
  btnResume.setAttribute('download', 'Suman_Raj_Resume.pdf');
  btnResume.style.display = 'inline-flex';
}

// Fetch live GitHub telemetry for @Suman-Raj-19 (with cached fallback)
void fetchGitHubTelemetry(PORTFOLIO_OWNER.githubUsername).then((stats) => {
  const reposEl = document.getElementById('gh-repos');
  const pushEl = document.getElementById('gh-push');
  const barEl = document.getElementById('gh-lang-bar');
  const legendEl = document.getElementById('gh-lang-legend');
  const tagEl = document.getElementById('gh-status-tag');
  if (reposEl) reposEl.textContent = String(stats.publicRepos);
  if (pushEl) pushEl.textContent = stats.lastPush;
  if (tagEl) {
    tagEl.textContent = `GITHUB TELEMETRY // ${stats.source === 'live' ? 'LIVE' : 'CACHED'}`;
  }
  if (barEl) {
    barEl.innerHTML = stats.languages
      .map((l) => `<div style="width:${l.pct}%;background:${l.color}" title="${l.name} ${l.pct}%"></div>`)
      .join('');
  }
  if (legendEl) {
    legendEl.innerHTML = stats.languages
      .map(
        (l) =>
          `<span class="gh-legend-item"><span class="gh-legend-dot" style="background:${l.color}"></span>${l.name} ${l.pct}%</span>`
      )
      .join('');
  }
});

// Populate Social Links
const socialRow = document.getElementById('social-row') as HTMLElement;
socialRow.innerHTML = PORTFOLIO_OWNER.socials
  .map(
    (s) =>
      `<a class="social-link" href="${s.url}" target="_blank" rel="noreferrer">${s.label} ↗</a>`
  )
  .join('');

// Wire Project Card clicks
carouselStage.querySelectorAll<HTMLButtonElement>('[data-open-case]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const found = PORTFOLIO_PROJECTS.find((p) => p.id === btn.dataset.openCase);
    if (found) openCaseStudy(found);
  });
});

document.getElementById('btn-carousel-all')?.addEventListener('click', () => {
  openModal('modal-work');
});

carouselMenuBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.carouselJump ?? 0);
    const trackTop = carouselTrack.offsetTop;
    const scrollable = Math.max(1, carouselTrack.offsetHeight - window.innerHeight);
    const targetY = trackTop + (idx / Math.max(1, PORTFOLIO_PROJECTS.length - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
    audioEngine.playChime(520 + idx * 50);
  });
});

modalWorkGrid.querySelectorAll<HTMLElement>('[data-case-id]').forEach((card) => {
  card.addEventListener('click', () => {
    const found = PORTFOLIO_PROJECTS.find((p) => p.id === card.dataset.caseId);
    if (found) {
      closeAllModals();
      openCaseStudy(found);
    }
  });
});

// Initialize WebGL World driven by continuous vertical scroll
const world = new WebGLWorld(canvas, (progress, activeStage) => {
  const pct = Math.round((progress / 3) * 100);
  hudCoords.textContent = `DEPTH: ${String(pct).padStart(3, '0')}% // WEBGL2`;
  topProgress.style.width = `${(progress / 3) * 100}%`;

  if (activeStage !== lastActiveStage) {
    lastActiveStage = activeStage;
    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === activeStage);
    });
    chapterCounter.textContent = `0${activeStage + 1} / 04`;
    hudFooter?.classList.toggle('is-subtle', activeStage === 1);
  }
});

// Scroll choreography: continuous top -> bottom parallax + IntersectionObserver reveals
const reveals = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
);
reveals.forEach((el) => io.observe(el));

// Immediately reveal hero items
requestAnimationFrame(() => {
  document
    .querySelectorAll('#section-0 .reveal')
    .forEach((el) => el.classList.add('is-in'));
});

// Continuous 3D Helical Diagonal Carousel loop (bottom-right -> center -> upper-left)
let targetCarouselP = 0;
let smoothCarouselP = 0;
let lastSmoothP = 0;

function updateCarouselTargets() {
  const rect = carouselTrack.getBoundingClientRect();
  const scrollable = Math.max(1, rect.height - window.innerHeight);
  const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
  targetCarouselP = raw * (PORTFOLIO_PROJECTS.length - 1);
}

function tickHelixCarousel() {
  smoothCarouselP += (targetCarouselP - smoothCarouselP) * 0.1;
  const vel = Math.min(18, Math.abs(smoothCarouselP - lastSmoothP) * 320);
  lastSmoothP = smoothCarouselP;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const activeIdx = Math.round(smoothCarouselP);

  helixCards.forEach((card, i) => {
    const d = i - smoothCarouselP; // >0 bottom-right incoming, 0 center, <0 upper-left outgoing
    const absD = Math.abs(d);

    // Curved helical diagonal path from bottom-right -> center -> top-left
    const tx = d * Math.min(vw * 0.56, 680);
    const ty = d * vh * 0.34 - Math.pow(Math.min(absD, 2), 2) * 18;
    const tz = -absD * 190;
    const rotY = Math.max(-42, Math.min(42, -d * 30));
    const rotX = Math.max(-12, Math.min(12, d * 6));
    const rotZ = Math.max(-6, Math.min(6, d * 2.5));
    const scale = Math.max(0.68, 1 - absD * 0.14);
    const opacity = Math.max(0, 1 - Math.max(0, absD - 0.15) * 0.78);

    card.style.transform = `translate(-50%, -50%) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    card.style.opacity = opacity.toFixed(3);
    card.style.zIndex = String(Math.round(100 - absD * 20));
    card.style.pointerEvents = absD < 0.45 ? 'auto' : 'none';
    card.style.setProperty('--echo', `${vel.toFixed(1)}px`);
  });

  carouselMenuBtns.forEach((btn, i) => {
    btn.classList.toggle('is-active', i === activeIdx);
  });
  carouselActiveNum.textContent = `0${activeIdx + 1}`;
  carouselRailFill.style.height = `${((smoothCarouselP + 1) / PORTFOLIO_PROJECTS.length) * 100}%`;

  requestAnimationFrame(tickHelixCarousel);
}
tickHelixCarousel();

function updateScrollSync() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  world.setProgress(ratio * 3);
  header.classList.toggle('is-scrolled', window.scrollY > 36);
  updateCarouselTargets();

  // Per-element vertical parallax depth
  const vh = window.innerHeight;
  for (const el of reveals) {
    const speed = Number(el.dataset.speed ?? 0);
    if (!speed || !el.classList.contains('is-in')) continue;
    const rect = el.getBoundingClientRect();
    const offsetFromCenter = rect.top + rect.height / 2 - vh / 2;
    const py = offsetFromCenter * speed;
    el.style.setProperty('--py', `${py.toFixed(1)}px`);
  }
}

window.addEventListener('scroll', updateScrollSync, { passive: true });
window.addEventListener('resize', updateScrollSync);
updateScrollSync();

// Spotlight Sheen & 3D Tilt on Cards
document.querySelectorAll<HTMLElement>('.spotlight-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--mx', `${x}px`);
    card.style.setProperty('--my', `${y}px`);

    if (card.hasAttribute('data-tilt')) {
      const rx = ((y / rect.height) - 0.5) * -5;
      const ry = ((x / rect.width) - 0.5) * 5;
      card.style.transform = `perspective(1200px) translate3d(0, var(--py, 0px), 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }
  });

  card.addEventListener('pointerleave', () => {
    if (card.hasAttribute('data-tilt')) {
      card.style.transform = '';
    }
  });
});

// Custom Magnetic Cursor
const cursorDot = document.getElementById('cursor-dot') as HTMLElement;
const cursorRing = document.getElementById('cursor-ring') as HTMLElement;
let cx = window.innerWidth / 2;
let cy = window.innerHeight / 2;
let tx = cx;
let ty = cy;

window.addEventListener('pointermove', (e) => {
  tx = e.clientX;
  ty = e.clientY;
  cursorDot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
});

function tickCursor() {
  cx += (tx - cx) * 0.16;
  cy += (ty - cy) * 0.16;
  cursorRing.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
  requestAnimationFrame(tickCursor);
}
tickCursor();

document.addEventListener('mouseover', (e) => {
  const target = e.target as HTMLElement | null;
  const interactive = target?.closest(
    'button, a, .project-card, .work-item, .stack-chip, .selector-item'
  );
  cursorRing.classList.toggle('is-hovering', Boolean(interactive));
});

// Subtle magnetic button pull
document.addEventListener('pointermove', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('.pill-btn');
  document.querySelectorAll<HTMLElement>('.pill-btn').forEach((el) => {
    if (el !== target && el.dataset.mag) {
      el.style.transform = '';
      delete el.dataset.mag;
    }
  });
  if (target) {
    const rect = target.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 7;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 5;
    target.dataset.mag = '1';
    target.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }
});

// Click-to-shockwave on empty canvas space
window.addEventListener('pointerdown', (e) => {
  const target = e.target as HTMLElement | null;
  if (document.querySelector('.modal-backdrop.is-open')) return;
  if (target?.closest('button, a, input, textarea, .glass-card, .selector-panel')) return;
  const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
  const ndcY = -((e.clientY / window.innerHeight) * 2 - 1);
  world.triggerShockwave(ndcX, ndcY);
  audioEngine.playChime(440);
});

// Smooth section jumping
function scrollToChapter(idx: number) {
  audioEngine.playChime(500 + idx * 55);
  chapters[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

dots.forEach((dot) => {
  dot.addEventListener('click', () => scrollToChapter(Number(dot.dataset.goto ?? 0)));
});

document.getElementById('brand-home')?.addEventListener('click', () => scrollToChapter(0));
document.getElementById('btn-hero-work')?.addEventListener('click', () => scrollToChapter(1));
document.getElementById('btn-nav-work')?.addEventListener('click', () => scrollToChapter(1));
document.getElementById('btn-open-archive')?.addEventListener('click', () => openModal('modal-work'));

// Sound Toggle
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
btnSound.addEventListener('click', () => {
  const active = audioEngine.toggle();
  btnSound.textContent = active ? 'SOUND: ON' : 'SOUND';
  btnSound.classList.toggle('is-sound-on', active);
  btnSound.setAttribute('aria-pressed', String(active));
});

// Shader Atmosphere Mode Switcher
const selectorButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('#looking-for-list .selector-item')
);
selectorButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.preset ?? 0);
    selectorButtons.forEach((b) => b.classList.remove('is-selected'));
    btn.classList.add('is-selected');
    world.applyPreset(idx);
    audioEngine.playChime(620);
    console.info('Shader preset:', PALETTE_PRESETS[idx]?.name);
  });
});

document.getElementById('btn-randomize-lab')?.addEventListener('click', () => {
  world.triggerShockwave(0, 0);
  world.triggerMutate();
  audioEngine.playChime(700);
});

// Copy Email
const btnCopyEmail = document.getElementById('btn-copy-email') as HTMLButtonElement;
btnCopyEmail?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(PORTFOLIO_OWNER.email);
    btnCopyEmail.textContent = 'COPIED ✓';
    audioEngine.playChime(740);
    setTimeout(() => {
      btnCopyEmail.textContent = 'COPY EMAIL';
    }, 1800);
  } catch {
    btnCopyEmail.textContent = PORTFOLIO_OWNER.email;
  }
});

// Modals
function openModal(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  audioEngine.playChime(540);
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => {
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
  });
}

function openCaseStudy(project: PortfolioProject) {
  (document.getElementById('case-meta') as HTMLElement).textContent =
    `${project.index} // ${project.category} · ${project.year}`;
  (document.getElementById('case-title') as HTMLElement).textContent = project.title;
  (document.getElementById('case-summary') as HTMLElement).textContent = project.summary;
  (document.getElementById('case-arch') as HTMLElement).innerHTML = project.architecture
    .map(
      (node, idx) =>
        `<span class="arch-node">${node}</span>${
          idx < project.architecture.length - 1 ? '<span class="arch-arrow">→</span>' : ''
        }`
    )
    .join('');
  (document.getElementById('case-challenge') as HTMLElement).textContent =
    `Key Challenge: ${project.challenge}`;
  (document.getElementById('case-impact') as HTMLElement).textContent = `✦ ${project.impact}`;
  (document.getElementById('case-stack') as HTMLElement).innerHTML = project.stack
    .map((s) => `<span class="stack-chip">${s}</span>`)
    .join('');

  const repoLink = document.getElementById('case-repo-link') as HTMLAnchorElement;
  repoLink.href = project.repoUrl;

  const liveLink = document.getElementById('case-live-link') as HTMLAnchorElement;
  if (project.liveUrl) {
    liveLink.href = project.liveUrl;
    liveLink.style.display = 'inline-flex';
  } else {
    liveLink.style.display = 'none';
  }

  openModal('modal-case');
}

document.getElementById('case-inquire')?.addEventListener('click', () => {
  closeAllModals();
  openModal('modal-contact');
});
document.getElementById('btn-contact')?.addEventListener('click', () => openModal('modal-contact'));
document
  .getElementById('btn-hero-contact')
  ?.addEventListener('click', () => openModal('modal-contact'));
document
  .getElementById('btn-finale-contact')
  ?.addEventListener('click', () => openModal('modal-contact'));

document.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', closeAllModals);
});

document.querySelectorAll<HTMLElement>('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAllModals();
  });
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleCmdPalette();
    return;
  }
  if (
    e.key === '/' &&
    !document.querySelector('.modal-backdrop.is-open') &&
    !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
  ) {
    e.preventDefault();
    toggleCmdPalette();
    return;
  }
  if (e.key === 'Escape') {
    closeAllModals();
  }
});

// Contact form (Web3Forms when key is configured, instant mailto fallback otherwise)
const contactForm = document.getElementById('contact-form') as HTMLFormElement;
const formStatus = document.getElementById('form-status') as HTMLElement;
const contactSubmit = document.getElementById('contact-submit') as HTMLButtonElement;

contactForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(contactForm);
  const name = String(data.get('name') ?? '');
  const email = String(data.get('email') ?? '');
  const message = String(data.get('message') ?? '');

  if (WEB3FORMS_ACCESS_KEY) {
    contactSubmit.disabled = true;
    formStatus.textContent = 'TRANSMITTING...';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Portfolio Inquiry from ${name}`,
          name,
          email,
          message,
        }),
      });
      const json = await res.json();
      if (json.success) {
        formStatus.textContent = `✓ SENT DIRECTLY TO ${PORTFOLIO_OWNER.email}.`;
        audioEngine.playChime(780);
        contactForm.reset();
        setTimeout(() => {
          closeAllModals();
          formStatus.textContent = '';
        }, 1800);
      } else {
        formStatus.textContent = '⚠ DELIVERY FAILED — TRY COPY EMAIL INSTEAD.';
      }
    } catch {
      formStatus.textContent = '⚠ NETWORK ERROR — TRY COPY EMAIL INSTEAD.';
    } finally {
      contactSubmit.disabled = false;
    }
    return;
  }

  const mailtoUrl = `mailto:${PORTFOLIO_OWNER.email}?subject=${encodeURIComponent(
    `Portfolio Inquiry from ${name}`
  )}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`;
  window.open(mailtoUrl, '_blank', 'noopener');
  formStatus.textContent = `✓ DRAFT OPENED FOR ${PORTFOLIO_OWNER.email}`;
  audioEngine.playChime(780);
  contactForm.reset();
  setTimeout(() => {
    closeAllModals();
    formStatus.textContent = '';
  }, 1800);
});

// Command Palette (Cmd+K / /)
interface CmdAction {
  label: string;
  category: string;
  run: () => void;
}

const cmdActions: CmdAction[] = [
  { label: 'Scroll to Hero (Intro)', category: 'NAV', run: () => scrollToChapter(0) },
  { label: 'Scroll to Featured Work', category: 'NAV', run: () => scrollToChapter(1) },
  { label: 'Scroll to Craft & Capabilities', category: 'NAV', run: () => scrollToChapter(2) },
  { label: 'Scroll to Collaborate / Contact', category: 'NAV', run: () => scrollToChapter(3) },
  ...PORTFOLIO_PROJECTS.map((p) => ({
    label: `Open Project: ${p.title}`,
    category: 'PROJECT',
    run: () => openCaseStudy(p),
  })),
  ...PALETTE_PRESETS.map((preset, idx) => ({
    label: `Atmosphere Mode: ${preset.name}`,
    category: 'SHADER',
    run: () => {
      selectorButtons.forEach((b) => b.classList.remove('is-selected'));
      selectorButtons[idx]?.classList.add('is-selected');
      world.applyPreset(idx);
    },
  })),
  {
    label: 'Trigger 3D Shockwave & Mutate',
    category: 'FX',
    run: () => {
      world.triggerShockwave(0, 0);
      world.triggerMutate();
    },
  },
  {
    label: `Copy Email (${PORTFOLIO_OWNER.email})`,
    category: 'ACTION',
    run: () => btnCopyEmail?.click(),
  },
  {
    label: 'Open GitHub (Suman-Raj-19)',
    category: 'LINK',
    run: () => window.open('https://github.com/Suman-Raj-19', '_blank', 'noopener'),
  },
  {
    label: 'Open LinkedIn Profile',
    category: 'LINK',
    run: () =>
      window.open('https://www.linkedin.com/in/suman-raj-5a6907380', '_blank', 'noopener'),
  },
  {
    label: 'Open LeetCode Profile',
    category: 'LINK',
    run: () => window.open(PORTFOLIO_OWNER.leetcodeUrl, '_blank', 'noopener'),
  },
];

const cmdInput = document.getElementById('cmd-input') as HTMLInputElement;
const cmdList = document.getElementById('cmd-list') as HTMLElement;
let filteredCmds: CmdAction[] = cmdActions;
let cmdSelectedIdx = 0;

function renderCmdList(query = '') {
  const q = query.trim().toLowerCase();
  filteredCmds = q
    ? cmdActions.filter(
        (c) => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
      )
    : cmdActions;
  cmdSelectedIdx = 0;

  cmdList.innerHTML = filteredCmds
    .map(
      (c, i) => `
      <button class="cmd-item ${i === 0 ? 'is-active' : ''}" data-cmd-idx="${i}">
        <span>${c.label}</span>
        <span class="cmd-item-cat">${c.category}</span>
      </button>`
    )
    .join('');

  cmdList.querySelectorAll<HTMLButtonElement>('[data-cmd-idx]').forEach((btn) => {
    btn.addEventListener('click', () => executeCmd(Number(btn.dataset.cmdIdx ?? 0)));
  });
}

function executeCmd(idx: number) {
  const action = filteredCmds[idx];
  if (!action) return;
  closeAllModals();
  action.run();
  audioEngine.playChime(660);
}

function toggleCmdPalette() {
  const modal = document.getElementById('modal-cmd');
  if (!modal) return;
  if (modal.classList.contains('is-open')) {
    closeAllModals();
  } else {
    closeAllModals();
    openModal('modal-cmd');
    cmdInput.value = '';
    renderCmdList('');
    setTimeout(() => cmdInput.focus(), 40);
  }
}

document.getElementById('btn-cmd')?.addEventListener('click', toggleCmdPalette);
cmdInput?.addEventListener('input', () => renderCmdList(cmdInput.value));
cmdInput?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    cmdSelectedIdx = (cmdSelectedIdx + 1) % Math.max(1, filteredCmds.length);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    cmdSelectedIdx =
      (cmdSelectedIdx - 1 + Math.max(1, filteredCmds.length)) % Math.max(1, filteredCmds.length);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    executeCmd(cmdSelectedIdx);
    return;
  } else {
    return;
  }
  cmdList.querySelectorAll('.cmd-item').forEach((el, idx) => {
    el.classList.toggle('is-active', idx === cmdSelectedIdx);
  });
});

// FX Lite Mode Toggle (Reduced Motion / Older Laptops)
const btnFx = document.getElementById('btn-fx') as HTMLButtonElement | null;
if (btnFx) {
  let fxOn = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const applyFx = () => {
    document.body.classList.toggle('is-lite-mode', !fxOn);
    btnFx.textContent = fxOn ? 'FX: ON' : 'FX: LITE';
    btnFx.setAttribute('aria-pressed', String(fxOn));
  };
  applyFx();
  btnFx.addEventListener('click', () => {
    fxOn = !fxOn;
    applyFx();
    audioEngine.playChime(fxOn ? 640 : 380);
  });
}

// Floating ASK SUMAN AI Assistant
const aiFab = document.getElementById('ai-fab') as HTMLButtonElement | null;
const aiDrawer = document.getElementById('ai-drawer') as HTMLElement | null;
const aiClose = document.getElementById('ai-close') as HTMLButtonElement | null;
const aiMessages = document.getElementById('ai-messages') as HTMLElement | null;
const aiForm = document.getElementById('ai-form') as HTMLFormElement | null;
const aiInput = document.getElementById('ai-input') as HTMLInputElement | null;

function appendAiMessage(role: 'bot' | 'user', text: string, reply?: AssistantReply) {
  if (!aiMessages) return;
  const bubble = document.createElement('div');
  bubble.className = `ai-msg ai-msg--${role}`;
  bubble.textContent = text;

  if (reply?.actionLabel && reply.actionType) {
    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'ai-msg-action';
    act.textContent = reply.actionLabel;
    act.addEventListener('click', () => {
      toggleAiDrawer(false);
      if (reply.actionType === 'project' && reply.projectId) {
        const found = PORTFOLIO_PROJECTS.find((p) => p.id === reply.projectId);
        if (found) openCaseStudy(found);
      } else if (reply.actionType === 'contact') {
        openModal('modal-contact');
      } else if (reply.actionType === 'github') {
        window.open('https://github.com/Suman-Raj-19', '_blank', 'noopener');
      } else if (reply.actionType === 'scroll-work') {
        scrollToChapter(1);
      }
    });
    bubble.appendChild(document.createElement('br'));
    bubble.appendChild(act);
  }

  aiMessages.appendChild(bubble);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

function toggleAiDrawer(force?: boolean) {
  if (!aiDrawer || !aiFab) return;
  const next = force ?? !aiDrawer.classList.contains('is-open');
  aiDrawer.classList.toggle('is-open', next);
  aiDrawer.setAttribute('aria-hidden', String(!next));
  aiFab.setAttribute('aria-expanded', String(next));
  if (next && aiMessages && aiMessages.children.length === 0) {
    appendAiMessage('bot', answerVisitorQuery('').text);
  }
  if (next) setTimeout(() => aiInput?.focus(), 60);
}

aiFab?.addEventListener('click', () => {
  toggleAiDrawer();
  audioEngine.playChime(590);
});
aiClose?.addEventListener('click', () => toggleAiDrawer(false));

document.querySelectorAll<HTMLButtonElement>('[data-ask]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const q = chip.dataset.ask ?? '';
    appendAiMessage('user', q);
    const reply = answerVisitorQuery(q);
    appendAiMessage('bot', reply.text, reply);
    audioEngine.playChime(650);
  });
});

aiForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = aiInput?.value.trim() ?? '';
  if (!q) return;
  appendAiMessage('user', q);
  if (aiInput) aiInput.value = '';
  const reply = answerVisitorQuery(q);
  appendAiMessage('bot', reply.text, reply);
  audioEngine.playChime(650);
});
