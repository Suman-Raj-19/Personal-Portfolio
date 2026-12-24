import { PORTFOLIO_OWNER, PORTFOLIO_PROJECTS } from './portfolioData';

export interface AssistantReply {
  text: string;
  actionLabel?: string;
  actionType?: 'project' | 'contact' | 'github' | 'scroll-work';
  projectId?: string;
}

/**
 * Lightweight local CS portfolio assistant (zero API key, instant response).
 * Grounded strictly in Suman Raj's real 2025-2029 profile & GitHub projects.
 */
export function answerVisitorQuery(raw: string): AssistantReply {
  const q = raw.trim().toLowerCase();

  if (!q) {
    return {
      text: 'Ask me about Suman’s CS background (2025–2029), any of his 4 projects (PocketMic, YojanaSetu, Eyes of the Luck, SonicModem), his tech stack, or internship availability.',
    };
  }

  if (q.includes('pocket') || q.includes('mic') || q.includes('webrtc')) {
    const p = PORTFOLIO_PROJECTS[0];
    return {
      text: `${p.title}: ${p.summary} Architecture: ${p.architecture.join(' → ')}. Key challenge: ${p.challenge}`,
      actionLabel: 'OPEN POCKETMIC CASE STUDY →',
      actionType: 'project',
      projectId: p.id,
    };
  }

  if (q.includes('yojana') || q.includes('yojna') || q.includes('scheme') || q.includes('supabase')) {
    const p = PORTFOLIO_PROJECTS[1];
    return {
      text: `${p.title}: ${p.summary} Architecture: ${p.architecture.join(' → ')}.`,
      actionLabel: 'OPEN YOJANASETU CASE STUDY →',
      actionType: 'project',
      projectId: p.id,
    };
  }

  if (q.includes('eye') || q.includes('ascii') || q.includes('luck') || q.includes('ffmpeg')) {
    const p = PORTFOLIO_PROJECTS[2];
    return {
      text: `${p.title}: ${p.summary} Architecture: ${p.architecture.join(' → ')}.`,
      actionLabel: 'OPEN EYES OF THE LUCK →',
      actionType: 'project',
      projectId: p.id,
    };
  }

  if (q.includes('sonic') || q.includes('modem') || q.includes('fsk') || q.includes('fft') || q.includes('acoustic')) {
    const p = PORTFOLIO_PROJECTS[3];
    return {
      text: `${p.title}: ${p.summary} Architecture: ${p.architecture.join(' → ')}. Live demo is also deployed on GitHub Pages.`,
      actionLabel: 'OPEN SONICMODEM CASE STUDY →',
      actionType: 'project',
      projectId: p.id,
    };
  }

  if (q.includes('hire') || q.includes('intern') || q.includes('available') || q.includes('contact') || q.includes('email') || q.includes('reach')) {
    return {
      text: `Suman (${PORTFOLIO_OWNER.degree}) is open to internships, innovative collaborations, and freelance builds. Direct email: ${PORTFOLIO_OWNER.email}.`,
      actionLabel: 'SEND TRANSMISSION →',
      actionType: 'contact',
    };
  }

  if (
    q.includes('achieve') ||
    q.includes('award') ||
    q.includes('hackathon') ||
    q.includes('coderush') ||
    q.includes('trinetra') ||
    q.includes('svnit') ||
    q.includes('odoo') ||
    q.includes('rift') ||
    q.includes('flux') ||
    q.includes('pw')
  ) {
    return {
      text: 'Key Achievements & Experience: 1st Runner-Up at Business Idea Challenge (Team Trinetra, E-CELL PW Institute of Innovation, 2026), Top 10 in Coderush 2.0 Hackathon (BBDNIT, AKTU — 13 Apr 2026), Integrated Internship Programme at SVNIT (Apr 2026), and participated in Rift, Flux, Coderush & more (PW, Odoo).',
      actionLabel: 'VIEW FEATURED WORK →',
      actionType: 'scroll-work',
    };
  }

  if (q.includes('leetcode') || q.includes('dsa') || q.includes('cp') || q.includes('coding')) {
    return {
      text: `Suman practices DSA actively on LeetCode (${PORTFOLIO_OWNER.leetcodeUrl}) alongside core CS subjects: ${PORTFOLIO_OWNER.coreCS.join(', ')}.`,
      actionLabel: 'VIEW GITHUB REPOS ↗',
      actionType: 'github',
    };
  }

  if (q.includes('edu') || q.includes('college') || q.includes('student') || q.includes('year') || q.includes('2025') || q.includes('2029') || q.includes('cs')) {
    return {
      text: `Suman Raj is a ${PORTFOLIO_OWNER.session} Computer Science student focused on Full-Stack, AI/ML, and Frontend engineering. Core CS fundamentals: ${PORTFOLIO_OWNER.coreCS.join(', ')}.`,
      actionLabel: 'EXPLORE HIS PROJECTS →',
      actionType: 'scroll-work',
    };
  }

  if (q.includes('stack') || q.includes('skill') || q.includes('tech') || q.includes('language') || q.includes('python') || q.includes('react')) {
    return {
      text: 'Core stack: Node.js, Express, Supabase, PostgreSQL, Socket.IO, WebRTC, Python, AI/ML, Web Audio DSP / FFT, TypeScript, React, Vite, Three.js / WebGL, and Tailwind CSS.',
      actionLabel: 'VIEW GITHUB REPOS ↗',
      actionType: 'github',
    };
  }

  if (q.includes('github') || q.includes('repo') || q.includes('project') || q.includes('work')) {
    return {
      text: 'Suman has 4 flagship featured projects on GitHub (@Suman-Raj-19): 01 PocketMic, 02 YojanaSetu, 03 Eyes of the Luck, and 04 SonicModem OS v3.0.',
      actionLabel: 'JUMP TO FEATURED WORK →',
      actionType: 'scroll-work',
    };
  }

  return {
    text: `Suman Raj is a hardworking ${PORTFOLIO_OWNER.session} CS student specializing in Full-Stack, AI/ML & Frontend who loves shipping bold systems like PocketMic and SonicModem OS v3.0. Try asking about a project, tech stack, CS fundamentals, or internships!`,
    actionLabel: 'VIEW FEATURED WORK →',
    actionType: 'scroll-work',
  };
}
