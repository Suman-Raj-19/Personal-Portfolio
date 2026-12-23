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
const stages = Array.from(document.querySelectorAll<HTMLElement>('.stage'));
const dots = Array.from(document.querySelectorAll<HTMLButtonElement>('.dot'));
const reticle = document.getElementById('reticle') as HTMLElement;
const reticleLabel = document.getElementById('reticle-label') as HTMLElement;
const hudCoords = document.getElementById('hud-coords') as HTMLElement;
const chapterCounter = document.getElementById('chapter-counter') as HTMLElement;
const scrollHint = document.getElementById('scroll-hint') as HTMLElement;
const topProgress = document.getElementById('top-progress') as HTMLElement;

let scrollProgress = 0; // 0.0 .. 3.0
let lastActiveStage = -1;
let activeProject: PortfolioProject = PORTFOLIO_PROJECTS[0];

const world = new WebGLWorld(canvas, (progress, activeStage) => {
  hudCoords.textContent = `Z: ${(progress * 12.5).toFixed(2).padStart(5, '0')} // WEBGL2: 60FPS`;
  topProgress.style.width = `${(progress / 3) * 100}%`;

  if (activeStage !== lastActiveStage) {
    lastActiveStage = activeStage;
    stages.forEach((el, idx) => {
      el.classList.toggle('stage--active', idx === activeStage);
    });
    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === activeStage);
    });
    chapterCounter.textContent = `0${activeStage + 1} / 04`;
    scrollHint.textContent = activeStage === 3 ? 'TOP ↑' : 'SCROLL TO EXPLORE ↓';

    const showReticle = activeStage === 1 || activeStage === 2;
    reticle.classList.toggle('is-visible', showReticle);
    if (activeStage === 1) reticleLabel.textContent = 'WORK // 02';
    if (activeStage === 2) reticleLabel.textContent = 'LAB // 03';
  }
});

// Populate Selected Work switcher & card
const projectSwitcher = document.getElementById('project-switcher') as HTMLElement;
const projCategory = document.getElementById('proj-category') as HTMLElement;
const projTitle = document.getElementById('proj-title') as HTMLElement;
const projSummary = document.getElementById('proj-summary') as HTMLElement;
const projImpact = document.getElementById('proj-impact') as HTMLElement;
const projStack = document.getElementById('proj-stack') as HTMLElement;

function renderActiveProject(project: PortfolioProject) {
  activeProject = project;
  projCategory.textContent = `${project.category} // ${project.year}`;
  projTitle.textContent = project.title;
  projSummary.textContent = project.summary;
  projImpact.textContent = `✦ ${project.impact}`;
  projStack.innerHTML = project.stack
    .map((s) => `<span class="stack-chip">${s}</span>`)
    .join('');

  Array.from(projectSwitcher.children).forEach((btn, idx) => {
    btn.classList.toggle('is-selected', PORTFOLIO_PROJECTS[idx].id === project.id);
  });
}

PORTFOLIO_PROJECTS.forEach((project) => {
  const btn = document.createElement('button');
  btn.className = 'selector-item';
  btn.innerHTML = `<span class="selector-idx">${project.index}</span><span>${project.title}</span>`;
  btn.addEventListener('click', () => {
    audioEngine.playChime(580);
    world.triggerMutate();
    renderActiveProject(project);
  });
  projectSwitcher.appendChild(btn);
});
renderActiveProject(PORTFOLIO_PROJECTS[0]);

// Populate Work Modal Grid
const modalWorkGrid = document.getElementById('modal-work-grid') as HTMLElement;
modalWorkGrid.innerHTML = PORTFOLIO_PROJECTS.map(
  (p) => `
  <article class="work-item" data-case-id="${p.id}">
    <div class="work-tag">${p.category} // ${p.year}</div>
    <h3>${p.title}</h3>
    <p>${p.summary}</p>
    <div class="proj-stack">${p.stack.map((s) => `<span class="stack-chip">${s}</span>`).join('')}</div>
  </article>`
).join('');

modalWorkGrid.querySelectorAll<HTMLElement>('[data-case-id]').forEach((card) => {
  card.addEventListener('click', () => {
    const found = PORTFOLIO_PROJECTS.find((p) => p.id === card.dataset.caseId);
    if (found) {
      closeAllModals();
      openCaseStudy(found);
    }
  });
});

// Populate Tech Stack Grid
const skillsGrid = document.getElementById('skills-grid') as HTMLElement;
skillsGrid.innerHTML = SKILL_CLUSTERS.map(
  (group) => `
  <div class="skill-group">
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
  cx += (tx - cx) * 0.18;
  cy += (ty - cy) * 0.18;
  cursorRing.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
  requestAnimationFrame(tickCursor);
}
tickCursor();

document.addEventListener('mouseover', (e) => {
  const target = e.target as HTMLElement | null;
  const interactive = target?.closest(
    'button, a, .work-item, .stack-chip, .hero-title, .lab-title, .proj-title, .stage-heading'
  );
  cursorRing.classList.toggle('is-hovering', Boolean(interactive));
});

// Subtle magnetic pull on pill buttons and selector items
document.addEventListener('pointermove', (e) => {
  const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
    '.pill-btn, .selector-item'
  );
  document.querySelectorAll<HTMLElement>('.pill-btn, .selector-item').forEach((el) => {
    if (el !== target && el.dataset.mag) {
      el.style.transform = '';
      delete el.dataset.mag;
    }
  });
  if (target) {
    const rect = target.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / rect.width) * 8;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / rect.height) * 6;
    target.dataset.mag = '1';
    target.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  }
});

// Navigation: Wheel, Touch, Keyboard, Dots
window.addEventListener(
  'wheel',
  (e) => {
    if (document.querySelector('.modal-backdrop.is-open')) return;
    scrollProgress = Math.max(0, Math.min(3, scrollProgress + e.deltaY * 0.0014));
    world.setProgress(scrollProgress);
  },
  { passive: true }
);

let touchStartY = 0;
window.addEventListener(
  'touchstart',
  (e) => {
    touchStartY = e.touches[0].clientY;
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  (e) => {
    if (document.querySelector('.modal-backdrop.is-open')) return;
    const dy = touchStartY - e.touches[0].clientY;
    touchStartY = e.touches[0].clientY;
    scrollProgress = Math.max(0, Math.min(3, scrollProgress + dy * 0.004));
    world.setProgress(scrollProgress);
  },
  { passive: true }
);

window.addEventListener('pointerdown', (e) => {
  const target = e.target as HTMLElement | null;
  if (document.querySelector('.modal-backdrop.is-open')) return;
  if (target?.closest('button, a, input, textarea, .glass-card, .selector-panel')) return;
  const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
  const ndcY = -((e.clientY / window.innerHeight) * 2 - 1);
  world.triggerShockwave(ndcX, ndcY);
  audioEngine.playChime(440);
});

window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggleCmdPalette();
    return;
  }
  if (e.key === '/' && !document.querySelector('.modal-backdrop.is-open')) {
    e.preventDefault();
    toggleCmdPalette();
    return;
  }
  if (document.getElementById('modal-cmd')?.classList.contains('is-open')) {
    if (e.key === 'Escape') closeAllModals();
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    scrollProgress = Math.min(3, Math.round(scrollProgress) + 1);
    world.setProgress(scrollProgress);
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    scrollProgress = Math.max(0, Math.round(scrollProgress) - 1);
    world.setProgress(scrollProgress);
  } else if (e.key === 'Escape') {
    closeAllModals();
  }
});

function goToStage(stageIndex: number) {
  audioEngine.playChime(500 + stageIndex * 60);
  scrollProgress = stageIndex;
  world.setProgress(stageIndex);
}

dots.forEach((dot) => {
  dot.addEventListener('click', () => goToStage(Number(dot.dataset.goto ?? 0)));
});

document.getElementById('brand-home')?.addEventListener('click', () => goToStage(0));
document.getElementById('btn-hero-work')?.addEventListener('click', () => goToStage(1));
scrollHint.addEventListener('click', () =>
  goToStage(lastActiveStage === 3 ? 0 : Math.min(3, lastActiveStage + 1))
);

// Sound Toggle
const btnSound = document.getElementById('btn-sound') as HTMLButtonElement;
btnSound.addEventListener('click', () => {
  const active = audioEngine.toggle();
  btnSound.textContent = active ? 'SOUND: ON' : 'SOUND: OFF';
  btnSound.setAttribute('aria-pressed', String(active));
});

// Shader Mode Selector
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
    `${project.category} // ${project.year}`;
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
    liveLink.style.display = 'inline-block';
  } else {
    liveLink.style.display = 'none';
  }

  openModal('modal-case');
}

document.getElementById('btn-open-case')?.addEventListener('click', () => {
  openCaseStudy(activeProject);
});
document.getElementById('case-inquire')?.addEventListener('click', () => {
  closeAllModals();
  openModal('modal-contact');
});

document.getElementById('btn-work')?.addEventListener('click', () => openModal('modal-work'));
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

// Contact form (Web3Forms API when key is set, else smart mailto draft fallback)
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
        formStatus.textContent = '✓ SENT DIRECTLY TO SUMAN (sumkan2000@gmail.com).';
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

  // Instant mailto fallback so it works out-of-the-box with zero config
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
  { label: 'Go to Hero (Intro)', category: 'NAV', run: () => goToStage(0) },
  { label: 'Go to Selected Work (// WORK)', category: 'NAV', run: () => goToStage(1) },
  { label: 'Go to Tech Stack & Lab', category: 'NAV', run: () => goToStage(2) },
  { label: 'Go to Collaborate / Contact', category: 'NAV', run: () => goToStage(3) },
  ...PORTFOLIO_PROJECTS.map((p) => ({
    label: `Open Project: ${p.title}`,
    category: 'PROJECT',
    run: () => openCaseStudy(p),
  })),
  ...PALETTE_PRESETS.map((preset, idx) => ({
    label: `Shader Mode: ${preset.name}`,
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
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.cmdIdx ?? 0);
      executeCmd(idx);
    });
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
  const isOpen = modal.classList.contains('is-open');
  if (isOpen) {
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
