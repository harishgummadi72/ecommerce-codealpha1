import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  LAMP_MODES,
  evaluatePasswordStrength,
  getLampModeConfig,
  mapFirebaseAuthError,
  nextLampMode,
  type LampMode,
} from '../utils/authUi';
import { validateEmail } from '../utils/catalog';
import {
  validateRegistrationConsents,
  type LegalTabId,
} from '../utils/compliance';

interface LampAuthScreenProps {
  open: boolean;
  /** When true, acts as a strict entry gate before the storefront (no close / Escape bypass). */
  gateMode?: boolean;
  initialAuthMode?: 'signin' | 'register';
  onClose?: () => void;
  onOpenLegal?: (tab: LegalTabId) => void;
  onGoogleSignIn: (rememberMe: boolean) => Promise<void>;
  onEmailSignIn: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<void>;
  onEmailRegister: (
    name: string,
    email: string,
    password: string,
    rememberMe: boolean,
    consents: {
      ageConfirmed: boolean;
      privacyAccepted: boolean;
      marketingOptIn: boolean;
    }
  ) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
}

interface LampPalette {
  bg: string;
  ambientGlow: string;
  floorGlow: string;
  coneOuterTop: string;
  coneOuterMid: string;
  coneOuterBot: string;
  coneInnerTop: string;
  coneInnerMid: string;
  shadeBodyTop: string;
  shadeBodyBot: string;
  shadeRimHighlight: string;
  poleBounce: string;
  bulbOuter: string;
  bulbCore: string;
  accentHex: string;
  accentSoft: string;
  ctaGradient: string;
  ctaShadow: string;
  ctaText: string;
  cardTopGlow: string;
  cardLeftGlow: string;
  cardBorder: string;
  particleColor: string;
  focusRing: string;
}

const LAMP_PALETTES: Record<LampMode, LampPalette> = {
  violet: {
    bg: 'radial-gradient(ellipse 68% 72% at 32% 48%, #210B32 0%, #10081B 48%, #07060E 100%)',
    ambientGlow: 'rgba(200, 62, 240, 0.28)',
    floorGlow: 'rgba(217, 70, 239, 0.34)',
    coneOuterTop: 'rgba(232, 121, 249, 0.62)',
    coneOuterMid: 'rgba(192, 38, 211, 0.30)',
    coneOuterBot: 'rgba(134, 25, 143, 0.04)',
    coneInnerTop: 'rgba(250, 218, 255, 0.62)',
    coneInnerMid: 'rgba(217, 70, 239, 0.26)',
    shadeBodyTop: '#242230',
    shadeBodyBot: '#090910',
    shadeRimHighlight: 'rgba(240, 171, 252, 0.55)',
    poleBounce: 'rgba(232, 121, 249, 0.36)',
    bulbOuter: '#E879F9',
    bulbCore: '#FFF5FF',
    accentHex: '#E12AFB',
    accentSoft: 'rgba(225, 42, 251, 0.16)',
    ctaGradient: 'linear-gradient(180deg, #EC48FF 0%, #C81AE5 100%)',
    ctaShadow: '0 10px 30px -6px rgba(217, 70, 239, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
    ctaText: '#140519',
    cardTopGlow: 'linear-gradient(90deg, transparent 8%, rgba(232, 121, 249, 0.85) 50%, transparent 92%)',
    cardLeftGlow: 'linear-gradient(180deg, transparent 10%, rgba(217, 70, 239, 0.42) 48%, transparent 86%)',
    cardBorder: 'rgba(232, 121, 249, 0.16)',
    particleColor: '240, 171, 252',
    focusRing: 'rgba(225, 42, 251, 0.45)',
  },
  vintage: {
    bg: 'radial-gradient(ellipse 68% 72% at 32% 48%, #2B1A08 0%, #150E07 48%, #090705 100%)',
    ambientGlow: 'rgba(245, 158, 11, 0.24)',
    floorGlow: 'rgba(245, 176, 65, 0.30)',
    coneOuterTop: 'rgba(253, 224, 150, 0.60)',
    coneOuterMid: 'rgba(217, 119, 6, 0.26)',
    coneOuterBot: 'rgba(146, 64, 14, 0.04)',
    coneInnerTop: 'rgba(255, 248, 220, 0.66)',
    coneInnerMid: 'rgba(245, 158, 11, 0.24)',
    shadeBodyTop: '#2D251C',
    shadeBodyBot: '#0C0907',
    shadeRimHighlight: 'rgba(253, 230, 138, 0.52)',
    poleBounce: 'rgba(251, 191, 36, 0.34)',
    bulbOuter: '#FBBF24',
    bulbCore: '#FFFBEB',
    accentHex: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    ctaGradient: 'linear-gradient(180deg, #FBBF24 0%, #D97706 100%)',
    ctaShadow: '0 10px 30px -6px rgba(245, 158, 11, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
    ctaText: '#1A0F02',
    cardTopGlow: 'linear-gradient(90deg, transparent 8%, rgba(251, 191, 36, 0.85) 50%, transparent 92%)',
    cardLeftGlow: 'linear-gradient(180deg, transparent 10%, rgba(245, 158, 11, 0.36) 48%, transparent 86%)',
    cardBorder: 'rgba(251, 191, 36, 0.18)',
    particleColor: '253, 230, 138',
    focusRing: 'rgba(245, 158, 11, 0.42)',
  },
  cyan: {
    bg: 'radial-gradient(ellipse 68% 72% at 32% 48%, #062535 0%, #06121C 48%, #04080E 100%)',
    ambientGlow: 'rgba(34, 211, 238, 0.24)',
    floorGlow: 'rgba(6, 182, 212, 0.30)',
    coneOuterTop: 'rgba(103, 232, 249, 0.58)',
    coneOuterMid: 'rgba(6, 182, 212, 0.26)',
    coneOuterBot: 'rgba(14, 116, 144, 0.04)',
    coneInnerTop: 'rgba(224, 252, 255, 0.62)',
    coneInnerMid: 'rgba(34, 211, 238, 0.24)',
    shadeBodyTop: '#1A2731',
    shadeBodyBot: '#060A0F',
    shadeRimHighlight: 'rgba(103, 232, 249, 0.52)',
    poleBounce: 'rgba(34, 211, 238, 0.34)',
    bulbOuter: '#22D3EE',
    bulbCore: '#ECFEFF',
    accentHex: '#22D3EE',
    accentSoft: 'rgba(34, 211, 238, 0.16)',
    ctaGradient: 'linear-gradient(180deg, #38E4FF 0%, #0891B2 100%)',
    ctaShadow: '0 10px 30px -6px rgba(34, 211, 238, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.4)',
    ctaText: '#03151B',
    cardTopGlow: 'linear-gradient(90deg, transparent 8%, rgba(34, 211, 238, 0.85) 50%, transparent 92%)',
    cardLeftGlow: 'linear-gradient(180deg, transparent 10%, rgba(6, 182, 212, 0.38) 48%, transparent 86%)',
    cardBorder: 'rgba(34, 211, 238, 0.18)',
    particleColor: '165, 243, 252',
    focusRing: 'rgba(34, 211, 238, 0.42)',
  },
  crimson: {
    bg: 'radial-gradient(ellipse 68% 72% at 32% 48%, #3B0B19 0%, #1C070E 48%, #0C0508 100%)',
    ambientGlow: 'rgba(244, 63, 94, 0.25)',
    floorGlow: 'rgba(225, 29, 72, 0.32)',
    coneOuterTop: 'rgba(253, 164, 175, 0.56)',
    coneOuterMid: 'rgba(225, 29, 72, 0.26)',
    coneOuterBot: 'rgba(136, 19, 55, 0.04)',
    coneInnerTop: 'rgba(255, 241, 242, 0.62)',
    coneInnerMid: 'rgba(244, 63, 94, 0.24)',
    shadeBodyTop: '#2E161E',
    shadeBodyBot: '#0D0609',
    shadeRimHighlight: 'rgba(253, 164, 175, 0.48)',
    poleBounce: 'rgba(251, 113, 133, 0.32)',
    bulbOuter: '#FB7185',
    bulbCore: '#FFF1F2',
    accentHex: '#F43F5E',
    accentSoft: 'rgba(244, 63, 94, 0.16)',
    ctaGradient: 'linear-gradient(180deg, #FB7185 0%, #BE123C 100%)',
    ctaShadow: '0 10px 30px -6px rgba(225, 29, 72, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
    ctaText: '#FFF8F4',
    cardTopGlow: 'linear-gradient(90deg, transparent 8%, rgba(251, 113, 133, 0.85) 50%, transparent 92%)',
    cardLeftGlow: 'linear-gradient(180deg, transparent 10%, rgba(244, 63, 94, 0.36) 48%, transparent 86%)',
    cardBorder: 'rgba(251, 113, 133, 0.18)',
    particleColor: '254, 205, 211',
    focusRing: 'rgba(244, 63, 94, 0.42)',
  },
  off: {
    bg: 'radial-gradient(ellipse 62% 68% at 32% 48%, #0E1018 0%, #06070C 52%, #030408 100%)',
    ambientGlow: 'rgba(255, 255, 255, 0.02)',
    floorGlow: 'rgba(255, 255, 255, 0.01)',
    coneOuterTop: 'rgba(255, 255, 255, 0)',
    coneOuterMid: 'rgba(255, 255, 255, 0)',
    coneOuterBot: 'rgba(255, 255, 255, 0)',
    coneInnerTop: 'rgba(255, 255, 255, 0)',
    coneInnerMid: 'rgba(255, 255, 255, 0)',
    shadeBodyTop: '#1A1B24',
    shadeBodyBot: '#07080D',
    shadeRimHighlight: 'rgba(255, 255, 255, 0.12)',
    poleBounce: 'rgba(255, 255, 255, 0.06)',
    bulbOuter: '#27272A',
    bulbCore: '#3F3F46',
    accentHex: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.14)',
    ctaGradient: 'linear-gradient(180deg, #FBBF24 0%, #D97706 100%)',
    ctaShadow: '0 8px 22px -8px rgba(245, 158, 11, 0.3)',
    ctaText: '#1A0F02',
    cardTopGlow: 'linear-gradient(90deg, transparent 15%, rgba(245, 158, 11, 0.35) 50%, transparent 85%)',
    cardLeftGlow: 'linear-gradient(180deg, transparent 20%, rgba(245, 158, 11, 0.16) 50%, transparent 80%)',
    cardBorder: 'rgba(255, 255, 255, 0.08)',
    particleColor: '253, 230, 138',
    focusRing: 'rgba(245, 158, 11, 0.35)',
  },
};

function playSwitchClick(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(210, ctx.currentTime + 0.042);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
    window.setTimeout(() => {
      void ctx.close();
    }, 140);
  } catch {
    // Web Audio playback is optional
  }
}

export function LampAuthScreen({
  open,
  gateMode = false,
  initialAuthMode = 'register',
  onClose,
  onOpenLegal,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailRegister,
  onPasswordReset,
}: LampAuthScreenProps) {
  const [lampMode, setLampMode] = useState<LampMode>('off');
  const [authMode, setAuthMode] = useState<'signin' | 'register'>(
    initialAuthMode
  );
  const [soundEnabled, setSoundEnabled] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Pull cord spring physics
  const [cordStretch, setCordStretch] = useState({ x: 0, y: 0 });
  const [lampFlash, setLampFlash] = useState(false);
  const cordRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    pulledBeyondThreshold: false,
  });
  const springRafRef = useRef<number | null>(null);

  // Subtle room parallax
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);

  const modeConfig = useMemo(() => getLampModeConfig(lampMode), [lampMode]);
  const palette = LAMP_PALETTES[lampMode];
  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  useEffect(() => {
    if (open) {
      setAuthMode(initialAuthMode);
      setError(null);
      setNotice(null);
      setShowPassword(false);
    }
  }, [open, initialAuthMode]);

  useEffect(() => {
    if (!open || gateMode || !onClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, gateMode, onClose]);

  const cycleLamp = useCallback(() => {
    playSwitchClick(soundEnabled);
    setLampMode((prev) => nextLampMode(prev));
    setLampFlash(true);
    window.setTimeout(() => setLampFlash(false), 300);
  }, [soundEnabled]);

  const runSpringLoop = useCallback(() => {
    if (springRafRef.current !== null) return;
    const step = () => {
      const s = cordRef.current;
      if (s.dragging) {
        springRafRef.current = null;
        return;
      }
      const stiffness = 0.24;
      const damping = 0.72;
      s.vx = (s.vx + -s.x * stiffness) * damping;
      s.vy = (s.vy + -s.y * stiffness) * damping;
      s.x += s.vx;
      s.y += s.vy;

      if (
        Math.abs(s.x) < 0.15 &&
        Math.abs(s.y) < 0.15 &&
        Math.abs(s.vx) < 0.15 &&
        Math.abs(s.vy) < 0.15
      ) {
        s.x = 0;
        s.y = 0;
        s.vx = 0;
        s.vy = 0;
        setCordStretch({ x: 0, y: 0 });
        springRafRef.current = null;
        return;
      }

      setCordStretch({ x: s.x, y: s.y });
      springRafRef.current = window.requestAnimationFrame(step);
    };
    springRafRef.current = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => {
      if (springRafRef.current !== null) {
        window.cancelAnimationFrame(springRafRef.current);
        springRafRef.current = null;
      }
    };
  }, []);

  const handleCordPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    cordRef.current.dragging = true;
    cordRef.current.startX = e.clientX;
    cordRef.current.startY = e.clientY;
    cordRef.current.pulledBeyondThreshold = false;
  };

  const handleCordPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!cordRef.current.dragging) return;
    const dx = Math.max(
      -42,
      Math.min(42, (e.clientX - cordRef.current.startX) * 0.65)
    );
    const dy = Math.max(-8, Math.min(82, e.clientY - cordRef.current.startY));
    cordRef.current.x = dx;
    cordRef.current.y = dy;
    if (dy >= 24) {
      cordRef.current.pulledBeyondThreshold = true;
    }
    setCordStretch({ x: dx, y: dy });
  };

  const handleCordPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!cordRef.current.dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const pulled = cordRef.current.pulledBeyondThreshold;
    const movedDistance = Math.hypot(
      e.clientX - cordRef.current.startX,
      e.clientY - cordRef.current.startY
    );
    cordRef.current.dragging = false;

    if (pulled || movedDistance < 10) {
      if (!pulled) {
        cordRef.current.y = 32;
      }
      cycleLamp();
    }
    runSpringLoop();
  };

  // Floating luminous dust motes / fireflies
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from(
      { length: modeConfig.particleCount },
      (_, i) => {
        // Cluster two-thirds of the motes near the lamp's glowing light cone
        const nearLamp = i % 3 !== 0;
        const xSpread = nearLamp
          ? window.innerWidth * (0.06 + Math.random() * 0.44)
          : Math.random() * window.innerWidth;
        return {
          x: xSpread,
          y: Math.random() * window.innerHeight,
          r: 1 + (i % 4) * 0.68,
          vx: (Math.random() - 0.5) * 0.24,
          vy: -(0.12 + Math.random() * 0.30),
          phase: Math.random() * Math.PI * 2,
          alpha: modeConfig.isOn
            ? (nearLamp ? 0.30 : 0.14) + Math.random() * 0.42
            : 0.08 + Math.random() * 0.10,
        };
      }
    );

    const draw = (time: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.x += p.vx + Math.sin(time * 0.001 + p.phase) * 0.14;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = h + 12;
            p.x = Math.random() * w;
          }
          if (p.x < -12) p.x = w + 12;
          if (p.x > w + 12) p.x = -12;
        }
        const twinkle = 0.58 + Math.sin(time * 0.0022 + p.phase) * 0.42;
        const finalAlpha = Math.min(1, p.alpha * twinkle);
        if (p.r > 2.1 && modeConfig.isOn) {
          ctx.fillStyle = `rgba(${palette.particleColor}, ${(finalAlpha * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${palette.particleColor}, ${finalAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [open, modeConfig.isOn, modeConfig.particleCount, palette.particleColor]);

  if (!open) return null;

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const handleGoogleClick = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      await onGoogleSignIn(rememberMe);
      if (!gateMode && onClose) onClose();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Please enter your email address first so we can send a reset link.');
      emailInputRef.current?.focus();
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      emailInputRef.current?.focus();
      return;
    }

    setResetLoading(true);
    try {
      await onPasswordReset(email);
      setNotice('Password reset link sent. Please check your inbox.');
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (authMode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (authMode === 'register') {
      const consentCheck = validateRegistrationConsents({
        ageConfirmed,
        privacyAccepted,
      });
      if (!consentCheck.ok) {
        setError(consentCheck.error);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (authMode === 'signin') {
        await onEmailSignIn(email, password, rememberMe);
      } else {
        await onEmailRegister(name, email, password, rememberMe, {
          ageConfirmed,
          privacyAccepted,
          marketingOptIn,
        });
      }
      if (!gateMode && onClose) onClose();
    } catch (err: unknown) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Standing lamp pull-cord geometry inside the unified SVG (viewBox 0 0 560 620)
  const cordBaseX = 356;
  const cordTopY = 178;
  const restDrop = 132;
  const cordEndX = cordBaseX + cordStretch.x;
  const cordEndY = cordTopY + restDrop + cordStretch.y;
  const cordControlX = cordBaseX + cordStretch.x * 0.42;
  const cordControlY = cordTopY + (restDrop + cordStretch.y) * 0.52;
  const beadAngle = Math.max(-22, Math.min(22, -cordStretch.x * 0.42));

  const strengthColor = (index: number) => {
    if (strength.score < index) return 'bg-white/10';
    if (strength.score <= 1) return 'bg-[#F43F5E]';
    if (strength.score === 2) return 'bg-[#F59E0B]';
    return lampMode === 'off' ? 'bg-zinc-200' : '';
  };

  const strengthStyle = (index: number) => {
    if (strength.score >= index && strength.score >= 3 && lampMode !== 'off') {
      return { backgroundColor: palette.accentHex };
    }
    return undefined;
  };

  const inputStyle = (field: string) => ({
    borderColor:
      focusedField === field
        ? palette.accentHex
        : 'rgba(255, 255, 255, 0.09)',
    boxShadow:
      focusedField === field
        ? `0 0 0 3px ${palette.focusRing}, inset 0 1px 0 rgba(255, 255, 255, 0.04)`
        : 'inset 0 1px 0 rgba(255, 255, 255, 0.03)',
  });

  return (
    <div
      data-testid="lamp-auth-screen"
      data-lamp-mode={lampMode}
      className="relative min-h-screen w-full overflow-x-clip overflow-y-auto text-zinc-100 transition-[background] duration-700"
      style={{ background: palette.bg }}
      role={gateMode ? 'main' : 'dialog'}
      aria-modal={gateMode ? undefined : 'true'}
      aria-labelledby="lamp-auth-title"
      onMouseMove={handleStageMouseMove}
    >
      {/* Subtle room vignette for cinematic depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 110% 100% at 50% 45%, transparent 48%, rgba(0, 0, 0, 0.55) 100%)',
        }}
      />

      {/* Floating luminous motes */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      />

      {/* Ambient radial light wash emanating from lamp position */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[12%] top-[6%] z-0 h-[720px] w-[720px] rounded-full blur-[120px] transition-all duration-700"
        style={{
          background: palette.ambientGlow,
          opacity: modeConfig.isOn ? (lampFlash ? 1 : 0.78) : 0.08,
          transform: `translate3d(${parallax.x * -12}px, ${parallax.y * -8}px, 0)`,
        }}
      />

      {/* Subtle Top Bar: Brand + Live Mood + Color Orbs + Sound */}
      <header
        className={`relative z-30 mx-auto flex h-16 max-w-6xl items-center justify-between px-5 transition-opacity duration-500 sm:px-8 ${
          modeConfig.isOn ? 'opacity-100' : 'opacity-45 hover:opacity-100 focus-within:opacity-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!gateMode && onClose) {
                onClose();
              } else {
                emailInputRef.current?.focus();
              }
            }}
            aria-label={gateMode ? 'Forma — focus email field' : 'Forma — back to store'}
            className="cursor-pointer font-serif text-[26px] font-medium tracking-[-0.02em] text-white transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Forma
          </button>
          <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />
          <div className="hidden items-center gap-2 sm:flex">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full transition-colors duration-500"
              style={{
                backgroundColor: modeConfig.swatch,
                boxShadow: modeConfig.isOn ? `0 0 10px ${modeConfig.swatch}` : 'none',
              }}
            />
            <span className="text-xs font-medium tracking-[0.04em] text-zinc-300">
              {modeConfig.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Compact Atmosphere Color Orbs */}
          <div
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-2.5 py-1.5 backdrop-blur-md"
            role="group"
            aria-label="Lamp lighting atmosphere"
          >
            {LAMP_MODES.map((mode) => {
              const active = lampMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  title={mode.label}
                  aria-label={`Switch lamp to ${mode.label}`}
                  aria-pressed={active}
                  onClick={() => {
                    playSwitchClick(soundEnabled);
                    setLampMode(mode.id);
                    setLampFlash(true);
                    window.setTimeout(() => setLampFlash(false), 260);
                  }}
                  className={`h-4 w-4 cursor-pointer rounded-full transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    active ? 'scale-125 ring-2 ring-white/85 ring-offset-1 ring-offset-black' : 'opacity-65 hover:scale-110 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: mode.swatch,
                    boxShadow: active && mode.isOn ? `0 0 10px ${mode.swatch}` : 'none',
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute lamp switch sound' : 'Enable lamp switch sound'}
            title={soundEnabled ? 'Mute switch sound' : 'Enable switch sound'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-black/35 text-zinc-200 backdrop-blur-md transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-70" aria-hidden="true" />
            )}
          </button>

          {!gateMode && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to storefront"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/16 bg-black/35 px-3.5 text-xs font-medium text-zinc-100 backdrop-blur-md transition-colors hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Store</span>
            </button>
          ) : null}
        </div>
      </header>

      {/* Main Split Stage: Standing Floor Lamp (Left) + Obsidian Glass Card (Right) */}
      <div className="relative z-20 mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-[1140px] grid-cols-1 items-center gap-6 px-5 pb-12 pt-2 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pb-10 lg:pt-0">
        {/* LEFT COLUMN: Sculptural Standing Floor Lamp */}
        <div
          className="relative flex flex-col items-center justify-center select-none lg:col-span-6"
          style={{
            transform: `translate3d(${parallax.x * -7}px, ${parallax.y * -4}px, 0)`,
            transition: 'transform 220ms ease-out',
          }}
        >
          <div className="relative aspect-[560/620] w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[540px]">
            <svg
              viewBox="0 0 560 620"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                {/* Volumetric light cone gradients */}
                <linearGradient id="coneOuterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={palette.coneOuterTop} />
                  <stop offset="48%" stopColor={palette.coneOuterMid} />
                  <stop offset="100%" stopColor={palette.coneOuterBot} />
                </linearGradient>

                <linearGradient id="coneInnerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={palette.coneInnerTop} />
                  <stop offset="56%" stopColor={palette.coneInnerMid} />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>

                <radialGradient id="floorPoolGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={palette.floorGlow} />
                  <stop offset="55%" stopColor={palette.coneOuterBot} />
                  <stop offset="100%" stopColor="rgba(0,0,0,0)" />
                </radialGradient>

                <radialGradient id="bulbBloomGrad" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={palette.bulbCore} stopOpacity="1" />
                  <stop offset="42%" stopColor={palette.bulbOuter} stopOpacity="0.9" />
                  <stop offset="100%" stopColor={palette.bulbOuter} stopOpacity="0" />
                </radialGradient>

                {/* Matte obsidian shade 3D shading */}
                <linearGradient id="shadeShellGrad" x1="15%" y1="0%" x2="88%" y2="100%">
                  <stop offset="0%" stopColor={palette.shadeBodyTop} />
                  <stop offset="45%" stopColor="#14131D" />
                  <stop offset="100%" stopColor={palette.shadeBodyBot} />
                </linearGradient>

                {/* Cylindrical matte-black pole */}
                <linearGradient id="poleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#08080D" />
                  <stop offset="30%" stopColor="#2A2838" />
                  <stop offset="52%" stopColor="#14131D" />
                  <stop offset="85%" stopColor={palette.poleBounce} />
                  <stop offset="100%" stopColor="#07070B" />
                </linearGradient>

                {/* Machined brushed gold/brass hardware */}
                <linearGradient id="brassGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6D4B10" />
                  <stop offset="28%" stopColor="#F5CF6B" />
                  <stop offset="50%" stopColor="#FFF0B8" />
                  <stop offset="76%" stopColor="#C98F24" />
                  <stop offset="100%" stopColor="#5C3D0A" />
                </linearGradient>

                <linearGradient id="brassVertGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFEFA8" />
                  <stop offset="35%" stopColor="#E4B343" />
                  <stop offset="100%" stopColor="#7C5310" />
                </linearGradient>

                {/* Soft weighted base */}
                <linearGradient id="baseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#2F2D3D" />
                  <stop offset="45%" stopColor="#13121B" />
                  <stop offset="100%" stopColor="#07070B" />
                </linearGradient>

                {/* Soft Gaussian blurs for photographic volumetric light falloff */}
                <filter id="coneBlur" x="-30%" y="-20%" width="160%" height="150%">
                  <feGaussianBlur stdDeviation="20" />
                </filter>
                <filter id="innerConeBlur" x="-30%" y="-20%" width="160%" height="150%">
                  <feGaussianBlur stdDeviation="26" />
                </filter>
                <filter id="bulbGlowFilter" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="14" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="softShadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="8" />
                </filter>

                {/* Clip path keeping shade highlight strictly inside dome */}
                <clipPath id="domeClip">
                  <path d="M 166 176 C 166 64, 394 64, 394 176 Z" />
                </clipPath>
              </defs>

              {/* === LAYER 1: FLOOR LIGHT POOL === */}
              <ellipse
                cx="280"
                cy="532"
                rx="252"
                ry="44"
                fill="url(#floorPoolGrad)"
                style={{
                  opacity: modeConfig.isOn ? (lampFlash ? 1 : 0.9) : 0,
                  transition: 'opacity 550ms ease',
                }}
              />

              {/* === LAYER 2: VOLUMETRIC TRIANGULAR LIGHT BEAM (BEHIND POLE) === */}
              <g
                style={{
                  opacity: modeConfig.isOn ? (lampFlash ? 1 : 0.94) : 0,
                  transition: 'opacity 500ms ease',
                }}
              >
                {/* Soft atmospheric outer scatter */}
                <polygon
                  points="178,176 382,176 554,536 6,536"
                  fill="url(#coneOuterGrad)"
                  filter="url(#coneBlur)"
                  opacity="0.78"
                />
                {/* Crisp primary triangular beam matching reference silhouette */}
                <polygon
                  points="182,176 378,176 534,534 26,534"
                  fill="url(#coneOuterGrad)"
                />
                {/* Softly feathered bright inner core beam */}
                <polygon
                  points="206,178 354,178 468,524 92,524"
                  fill="url(#coneInnerGrad)"
                  filter="url(#innerConeBlur)"
                  opacity="0.92"
                />
              </g>

              {/* === LAYER 3: GROUNDED FLOOR CONTACT SHADOW === */}
              <ellipse
                cx="280"
                cy="534"
                rx="102"
                ry="12"
                fill="#000000"
                opacity="0.65"
                filter="url(#softShadow)"
              />

              {/* === LAYER 4: STANDING POLE === */}
              <rect
                x="271"
                y="186"
                width="18"
                height="304"
                fill="url(#poleGrad)"
              />

              {/* === LAYER 5: WEIGHTED BASE & MACHINED GOLD COLLAR === */}
              {/* Weighted matte obsidian disc base */}
              <rect
                x="196"
                y="504"
                width="168"
                height="30"
                rx="15"
                fill="url(#baseGrad)"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
              {/* Subtle top-rim beam reflection on base */}
              <line
                x1="216"
                y1="506"
                x2="344"
                y2="506"
                stroke={modeConfig.isOn ? palette.shadeRimHighlight : 'rgba(255,255,255,0.12)'}
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.75"
              />
              {/* Two-tier brushed brass mounting collar */}
              <rect
                x="261"
                y="491"
                width="38"
                height="15"
                rx="4"
                fill="url(#brassGrad)"
              />
              <rect
                x="266"
                y="479"
                width="28"
                height="14"
                rx="3.5"
                fill="url(#brassGrad)"
              />
              <line
                x1="262"
                y1="493"
                x2="298"
                y2="493"
                stroke="rgba(255,252,225,0.55)"
                strokeWidth="1"
              />

              {/* === LAYER 6: INSIDE SHADE CAVITY & GLOWING DIFFUSER BULB === */}
              {/* Outer diffuse bloom radiating from underside of shade */}
              <ellipse
                cx="280"
                cy="184"
                rx="88"
                ry="34"
                fill="url(#bulbBloomGrad)"
                style={{
                  opacity: modeConfig.isOn ? (lampFlash ? 1 : 0.88) : 0,
                  transition: 'opacity 450ms ease',
                }}
              />
              {/* Inner concave rim ellipse */}
              <ellipse
                cx="280"
                cy="176"
                rx="112"
                ry="20"
                fill={modeConfig.isOn ? '#24182B' : '#09090E'}
                stroke={modeConfig.isOn ? palette.shadeRimHighlight : 'rgba(255,255,255,0.14)'}
                strokeWidth="1.5"
                style={{ transition: 'all 450ms ease' }}
              />
              {/* Inner glowing reflector ring */}
              <ellipse
                cx="280"
                cy="177"
                rx="96"
                ry="14"
                fill={modeConfig.isOn ? palette.bulbOuter : '#111118'}
                opacity={modeConfig.isOn ? 0.28 : 0.8}
                style={{ transition: 'all 450ms ease' }}
              />
              {/* Glowing central diffuser lens */}
              <g filter={modeConfig.isOn ? 'url(#bulbGlowFilter)' : undefined}>
                <path
                  d="M 244 176 Q 244 202 280 202 Q 316 202 316 176 Z"
                  fill={modeConfig.isOn ? palette.bulbCore : '#27272A'}
                  stroke={modeConfig.isOn ? palette.bulbOuter : '#3F3F46'}
                  strokeWidth="2.5"
                  style={{ transition: 'all 400ms ease' }}
                />
              </g>

              {/* === LAYER 7: SCULPTED DOME SHADE & GOLD TOP FINIAL === */}
              {/* Brushed brass neck collar under finial */}
              <rect
                x="269"
                y="78"
                width="22"
                height="16"
                rx="3"
                fill="url(#brassGrad)"
              />
              {/* Brushed brass top finial knob */}
              <rect
                x="264"
                y="64"
                width="32"
                height="16"
                rx="8"
                fill="url(#brassGrad)"
              />
              <ellipse
                cx="275"
                cy="69"
                rx="6"
                ry="2.5"
                fill="#FFF8DC"
                opacity="0.7"
              />
              {/* Main sculptural matte obsidian dome shade */}
              <path
                d="M 166 176 C 166 64, 394 64, 394 176 Q 280 158 166 176 Z"
                fill="url(#shadeShellGrad)"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1.25"
              />
              {/* Clipped studio specular sheen strictly inside dome shell */}
              <g clipPath="url(#domeClip)">
                <ellipse
                  cx="236"
                  cy="118"
                  rx="54"
                  ry="22"
                  transform="rotate(-24 236 118)"
                  fill="rgba(255,255,255,0.08)"
                />
                <ellipse
                  cx="228"
                  cy="110"
                  rx="26"
                  ry="8"
                  transform="rotate(-24 228 110)"
                  fill="rgba(255,255,255,0.12)"
                />
              </g>
              {/* Thin colored bottom edge rim catching bulb bounce */}
              <path
                d="M 168 176 Q 280 159 392 176"
                fill="none"
                stroke={modeConfig.isOn ? palette.shadeRimHighlight : 'rgba(255,255,255,0.12)'}
                strokeWidth="2"
                style={{ transition: 'stroke 450ms ease' }}
              />

              {/* === LAYER 8: INTERACTIVE GOLD TEARDROP PULL-CORD === */}
              {/* Brass eyelet grommet anchoring the chain beneath the rim */}
              <ellipse cx={cordBaseX} cy={cordTopY - 2} rx="5.5" ry="3" fill="url(#brassGrad)" />
              <path
                d={`M ${cordBaseX} ${cordTopY} Q ${cordControlX} ${cordControlY} ${cordEndX} ${cordEndY}`}
                fill="none"
                stroke="#D4A43C"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={`M ${cordBaseX} ${cordTopY} Q ${cordControlX} ${cordControlY} ${cordEndX} ${cordEndY}`}
                fill="none"
                stroke="#FFF0B8"
                strokeWidth="2"
                strokeDasharray="1.5 6.5"
                strokeLinecap="round"
                opacity="0.9"
              />
              {/* Brushed gold teardrop weight handle */}
              <g
                transform={`translate(${cordEndX}, ${cordEndY}) rotate(${beadAngle})`}
                style={{
                  filter: !modeConfig.isOn
                    ? 'drop-shadow(0 0 22px rgba(245, 207, 107, 0.95))'
                    : 'drop-shadow(0 6px 12px rgba(0, 0, 0, 0.55))',
                }}
              >
                {!modeConfig.isOn ? (
                  <circle
                    cx="0"
                    cy="16"
                    r="24"
                    fill="none"
                    stroke="rgba(245, 207, 107, 0.42)"
                    strokeWidth="1.5"
                    className="animate-ping"
                    style={{ transformOrigin: '0px 16px', animationDuration: '2.2s' }}
                  />
                ) : null}
                <rect x="-5" y="-5" width="10" height="7" rx="2.5" fill="url(#brassGrad)" />
                <path
                  d="M 0 0 C 12 0, 14 26, 0 34 C -14 26, -12 0, 0 0 Z"
                  fill="url(#brassVertGrad)"
                  stroke="#5C3D0A"
                  strokeWidth="1"
                />
                <ellipse
                  cx="-4"
                  cy="14"
                  rx="2.6"
                  ry="8"
                  fill="#FFF8DC"
                  opacity="0.65"
                />
              </g>
            </svg>

            {/* Draggable / Clickable / Keyboard Accessible Pull-Cord Handle */}
            <button
              type="button"
              data-testid="lamp-pull-cord"
              aria-label={`Pull lamp cord to change atmosphere. Current: ${modeConfig.label}`}
              onPointerDown={handleCordPointerDown}
              onPointerMove={handleCordPointerMove}
              onPointerUp={handleCordPointerUp}
              onPointerCancel={handleCordPointerUp}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  cordRef.current.y = 32;
                  cycleLamp();
                  runSpringLoop();
                }
              }}
              style={{
                left: `${(cordEndX / 560) * 100}%`,
                top: `${((cordEndY + 14) / 620) * 100}%`,
              }}
              className="absolute z-30 flex h-16 w-14 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:cursor-grabbing touch-none"
            >
              <span className="sr-only">Pull lamp cord</span>
            </button>
          </div>

          <p
            className={`-mt-2 text-center text-xs tracking-[0.06em] transition-all duration-500 ${
              modeConfig.isOn
                ? 'text-zinc-400'
                : 'font-medium text-amber-200/95 animate-pulse'
            }`}
          >
            {modeConfig.isOn
              ? 'Pull or click the brass cord to shift the light'
              : 'Pull the brass cord to turn on the light & sign in'}
          </p>
        </div>

        {/* RIGHT COLUMN: Dark Obsidian Frosted Glass Auth Card — pops out from the right when lamp is turned ON */}
        <div
          data-testid="lamp-auth-card-slot"
          data-visible={modeConfig.isOn ? 'true' : 'false'}
          aria-hidden={!modeConfig.isOn}
          className={`flex items-center justify-center lg:col-span-6 lg:justify-end ${
            modeConfig.isOn ? '' : 'max-h-0 overflow-hidden pointer-events-none lg:max-h-none lg:overflow-visible'
          }`}
        >
          {/* Ambient energy trail that briefly flashes across the right side as the card enters */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed right-[6%] top-1/2 z-10 hidden h-[2px] w-[42vw] max-w-[540px] -translate-y-1/2 rounded-full blur-md transition-all duration-700 lg:block"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${palette.accentHex} 50%, transparent 100%)`,
              opacity: lampFlash && modeConfig.isOn ? 0.65 : 0,
              transform: `translateY(-50%) scaleX(${lampFlash && modeConfig.isOn ? 1 : 0.35})`,
            }}
          />

          <div
            className="relative w-full max-w-[440px] overflow-hidden rounded-[26px] p-6 backdrop-blur-2xl sm:p-8"
            style={{
              background:
                'linear-gradient(180deg, rgba(16, 15, 24, 0.90) 0%, rgba(10, 10, 16, 0.94) 100%)',
              border: `1px solid ${palette.cardBorder}`,
              boxShadow:
                '0 32px 80px -20px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
              opacity: modeConfig.isOn ? 1 : 0,
              visibility: modeConfig.isOn ? 'visible' : 'hidden',
              pointerEvents: modeConfig.isOn ? 'auto' : 'none',
              transform: modeConfig.isOn
                ? `translate3d(${parallax.x * 5}px, ${parallax.y * 3}px, 0) scale(1)`
                : 'translate3d(120px, 12px, 0) scale(0.9)',
              transition: modeConfig.isOn
                ? 'opacity 480ms cubic-bezier(0.22, 1, 0.36, 1) 120ms, transform 720ms cubic-bezier(0.22, 1.18, 0.36, 1) 110ms, border-color 450ms ease, visibility 0ms linear 0ms'
                : 'opacity 280ms ease-in, transform 380ms cubic-bezier(0.4, 0, 1, 1), visibility 0ms linear 380ms',
            }}
          >
            {/* Luminous top-edge rim reflection matching active lamp glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] transition-all duration-500"
              style={{ background: palette.cardTopGlow }}
            />
            {/* Soft left-edge light bounce facing the lamp beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-[1.5px] transition-all duration-500"
              style={{ background: palette.cardLeftGlow }}
            />

            {/* Segmented Sign In / Create Account Tabs */}
            <div
              className="relative grid grid-cols-2 rounded-[14px] border border-white/[0.06] bg-black/50 p-1"
              role="tablist"
              aria-label="Choose sign in or create account"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-[10px] border border-white/10 bg-[#232433] shadow-sm transition-transform duration-300 ease-out"
                style={{
                  transform:
                    authMode === 'signin'
                      ? 'translateX(4px)'
                      : 'translateX(calc(100% + 4px))',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => {
                  setAuthMode('signin');
                  setError(null);
                  setNotice(null);
                }}
                className={`relative z-10 h-10 cursor-pointer rounded-[10px] text-[13px] font-medium transition-colors ${
                  authMode === 'signin'
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => {
                  setAuthMode('register');
                  setError(null);
                  setNotice(null);
                }}
                className={`relative z-10 h-10 cursor-pointer rounded-[10px] text-[13px] font-medium transition-colors ${
                  authMode === 'register'
                    ? 'text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Heading + Subtitle */}
            <div className="mt-7 text-center">
              <h1
                id="lamp-auth-title"
                className="text-[28px] font-semibold tracking-[-0.025em] text-white sm:text-[31px]"
              >
                {authMode === 'signin' ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="mt-1.5 text-[13.5px] text-zinc-400">
                {authMode === 'signin'
                  ? 'Sign in to enter the Forma storefront & view orders'
                  : 'Sign up to enter Forma for audio & desk essentials'}
              </p>
            </div>

            {/* Auth Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-3.5">
              {authMode === 'register' ? (
                <div className="relative">
                  <label htmlFor="lamp-name" className="sr-only">
                    Full Name
                  </label>
                  <User
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors"
                    style={{
                      color:
                        focusedField === 'name'
                          ? palette.accentHex
                          : '#71717A',
                    }}
                    aria-hidden="true"
                  />
                  <input
                    id="lamp-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Full Name"
                    className="h-12 w-full rounded-[13px] border bg-[#0A0B13]/90 pl-11 pr-4 text-sm text-white placeholder:text-zinc-400 transition-all focus:outline-none"
                    style={inputStyle('name')}
                  />
                </div>
              ) : null}

              <div className="relative">
                <label htmlFor="lamp-email" className="sr-only">
                  Email Address
                </label>
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors"
                  style={{
                    color:
                      focusedField === 'email'
                        ? palette.accentHex
                        : '#A1A1AA',
                  }}
                  aria-hidden="true"
                />
                <input
                  ref={emailInputRef}
                  id="lamp-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Email Address"
                  className="h-12 w-full rounded-[13px] border bg-[#0A0B13]/90 pl-11 pr-4 text-sm text-white placeholder:text-zinc-400 transition-all focus:outline-none"
                  style={inputStyle('email')}
                />
              </div>

              <div>
                <div className="relative">
                  <label htmlFor="lamp-password" className="sr-only">
                    Password
                  </label>
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors"
                    style={{
                      color:
                        focusedField === 'password'
                          ? palette.accentHex
                          : '#A1A1AA',
                    }}
                    aria-hidden="true"
                  />
                  <input
                    id="lamp-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      authMode === 'signin'
                        ? 'current-password'
                        : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Password"
                    className="h-12 w-full rounded-[13px] border bg-[#0A0B13]/90 pl-11 pr-11 text-sm text-white placeholder:text-zinc-400 transition-all focus:outline-none"
                    style={inputStyle('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Live Password Strength Meter in Create Account mode */}
                {authMode === 'register' && password.length > 0 ? (
                  <div className="mt-2.5 px-1" aria-live="polite">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">Password strength</span>
                      <span className="font-semibold text-zinc-200">
                        {strength.label}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((slot) => (
                        <div
                          key={slot}
                          className={`h-1 rounded-full transition-colors duration-300 ${strengthColor(slot)}`}
                          style={strengthStyle(slot)}
                        />
                      ))}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-zinc-400">
                      <span className={strength.checks.minLength ? 'text-zinc-200' : 'opacity-65'}>
                        {strength.checks.minLength ? (
                          <Check className="mr-0.5 inline h-3 w-3" aria-hidden="true" />
                        ) : null}
                        8+ chars
                      </span>
                      <span className={strength.checks.hasNumber ? 'text-zinc-200' : 'opacity-65'}>
                        {strength.checks.hasNumber ? (
                          <Check className="mr-0.5 inline h-3 w-3" aria-hidden="true" />
                        ) : null}
                        Number
                      </span>
                      <span className={strength.checks.hasUpperOrSymbol ? 'text-zinc-200' : 'opacity-65'}>
                        {strength.checks.hasUpperOrSymbol ? (
                          <Check className="mr-0.5 inline h-3 w-3" aria-hidden="true" />
                        ) : null}
                        Upper / symbol
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Remember me + Forgot password? */}
              <div className="flex items-center justify-between pt-1 text-[12.5px]">
                <label className="flex cursor-pointer items-center gap-2.5 text-zinc-300 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border transition-all duration-200"
                    style={{
                      backgroundColor: rememberMe
                        ? palette.accentHex
                        : 'rgba(255,255,255,0.04)',
                      borderColor: rememberMe
                        ? palette.accentHex
                        : 'rgba(255,255,255,0.2)',
                      color: palette.ctaText,
                      boxShadow:
                        rememberMe && modeConfig.isOn
                          ? `0 0 12px ${palette.accentSoft}`
                          : 'none',
                    }}
                  >
                    {rememberMe ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : null}
                  </span>
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  disabled={resetLoading}
                  onClick={() => void handleForgotPassword()}
                  className="cursor-pointer font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ color: palette.accentHex }}
                >
                  {resetLoading ? 'Sending…' : 'Forgot password?'}
                </button>
              </div>

              {/* Required Policy & Age Consent + Optional Marketing Opt-In (Create Account only) */}
              {authMode === 'register' ? (
                <div className="space-y-2.5 rounded-[12px] border border-white/10 bg-black/30 p-3 text-[11.5px] leading-relaxed text-zinc-200">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-amber-400"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('terms')}
                        className="cursor-pointer font-semibold text-amber-200 underline underline-offset-2 hover:text-white"
                      >
                        Terms of Service
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal?.('privacy')}
                        className="cursor-pointer font-semibold text-amber-200 underline underline-offset-2 hover:text-white"
                      >
                        Privacy Policy
                      </button>{' '}
                      <span className="text-zinc-300">(Required)</span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={ageConfirmed}
                      onChange={(e) => setAgeConfirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-amber-400"
                    />
                    <span>
                      I confirm I am 18+ (or using this site with verifiable
                      parental/guardian consent).{' '}
                      <span className="text-zinc-300">(Required)</span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 border-t border-white/10 pt-2">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-amber-400"
                    />
                    <span className="text-zinc-300">
                      Send me optional studio updates (unchecked by default;
                      unsubscribe anytime).
                    </span>
                  </label>
                </div>
              ) : null}

              {/* Validation / Firebase Error Banner */}
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[12px] border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              {/* Success Notice (e.g., password reset sent) */}
              {notice ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[12px] border border-emerald-500/35 bg-emerald-950/45 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-100"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              ) : null}

              {/* Primary Luminous CTA Button */}
              <button
                type="submit"
                disabled={submitting || googleLoading}
                className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[13px] text-[14.5px] font-semibold transition-all duration-200 hover:-translate-y-[1px] hover:brightness-110 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={{
                  background: palette.ctaGradient,
                  color: palette.ctaText,
                  boxShadow: palette.ctaShadow,
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>
                      {authMode === 'signin'
                        ? 'Signing In…'
                        : 'Creating Account…'}
                    </span>
                  </>
                ) : (
                  <span>
                    {authMode === 'signin' ? 'Sign In' : 'Get Started'}
                  </span>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-white/[0.08]" />
              <span className="text-[10.5px] font-medium tracking-[0.12em] text-zinc-400 uppercase">
                Or continue with
              </span>
              <span className="h-px flex-1 bg-white/[0.08]" />
            </div>

            {/* Real Firebase Google Sign-In Button */}
            <button
              type="button"
              disabled={googleLoading || submitting}
              onClick={() => void handleGoogleClick()}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[13px] border border-white/10 bg-[#141520]/85 text-[13.5px] font-medium text-zinc-100 transition-all hover:border-white/25 hover:bg-[#1B1D2C] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {googleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Connecting Google…</span>
                </>
              ) : (
                <>
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-zinc-300">
              By signing in, you acknowledge our{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="cursor-pointer underline underline-offset-2 hover:text-white"
              >
                Privacy Policy
              </button>
              ,{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('terms')}
                className="cursor-pointer underline underline-offset-2 hover:text-white"
              >
                Terms
              </button>
              , and{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('refund')}
                className="cursor-pointer underline underline-offset-2 hover:text-white"
              >
                Refund Policy
              </button>
              . Demo storefront — no real payments.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
