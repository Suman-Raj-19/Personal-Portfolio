import './style.css';
import { audioEngine } from './audio';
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
const chapters = Array.from(document.querySelectorAll<HTMLElement>('.chapter'));
const hudCoords = document.getElementById('hud-coords') as HTMLElement;
const chapterCounter = document.getElementById('chapter-counter') as HTMLElement;
const topProgress = document.getElementById('top-progress') as HTMLElement;

let lastActiveStage = -1;

// Render Staggered 3D Editorial Project Cards in Section 02
const workCardsGrid = document.getElementById('work-cards-grid') as HTMLElement;
workCardsGrid.innerHTML = PORTFOLIO_PROJECTS.map(
  (p, idx) => `
  <article class="project-card spotlight-card reveal" data-speed="${idx % 2 === 0 ? '0.045' : '-0.045'}" data-tilt data-case-id="${p.id}">
    <div class="card-corner card-corner--tl">+</div>
    <div class="card-corner card-corner--br">+</div>
    <div class="project-card-top">
      <span class="project-card-idx">${p.index} // ${p.year}</span>
      <span>${p.category}</span>
    </div>
    <h3 class="project-card-title">${p.title}</h3>
    <p class="project-card-summary">${p.summary}</p>
    <div class="project-card-impact">✦ ${p.impact}</div>
    <div class="proj-stack">
      ${p.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}
    </div>
    <div class="project-card-footer">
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
  </article>`
).join('');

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

// Populate Social Links
const socialRow = document.getElementById('social-row') as HTMLElement;
socialRow.innerHTML = PORTFOLIO_OWNER.socials
  .map(
    (s) =>
      `<a class="social-link" href="${s.url}" target="_blank" rel="noreferrer">${s.label} ↗</a>`
  )
  .join('');

// Wire Project Card clicks
workCardsGrid.querySelectorAll<HTMLButtonElement>('[data-open-case]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const found = PORTFOLIO_PROJECTS.find((p) => p.id === btn.dataset.openCase);
    if (found) openCaseStudy(found);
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

function updateScrollSync() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  world.setProgress(ratio * 3);
  header.classList.toggle('is-scrolled', window.scrollY > 36);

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
