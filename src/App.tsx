import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface ErrorLogEntry {
  id: string;
  category: 'NETWORK' | 'API' | 'ORDER' | 'BALANCE' | 'SYSTEM';
  message: string;
  timestamp: number;
}

export interface BinanceCoinItem {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
}

export interface RunningPosition {
  pair: string;
  step: number;
  maxSteps: number;
  qty: number;
  avgPrice: number;
  investedUsdt: number;
}

export interface ClosedTrade {
  id: string;
  pair: string;
  buyPrice: number;
  sellPrice: number;
  profitUsd: number;
  profitPct: number;
  closedAt: number;
}

interface BoxVaultData {
  boxId: string;
  boxPinHash: string;
  reachedPercent: number;
  liveSpotUsdt: number;
  liveAssetQty: number;
  apiSubmitted: boolean;
  maskedKey: string;
  maxBuySteps: number | null;
  stepsInput: string;
  stepsLocked: boolean;
  floorMode: 'PCT' | 'USD';
  floorInput: string;
  minProfitFloor: number;
  analysisDaysInput: string;
  analysisDays: number;
  selectedPair: string;
  positions: RunningPosition[];
  history: ClosedTrade[];
  errorLogs: ErrorLogEntry[];
  serverEndpoint: string;
}

const HACK_STREAM_LINES = [
  '[SAT-MESH] uplink(sat="GEO-04", dbm="-62dBm", status="LOCKED")',
  '[INTERNET] bgp_probe(asn="AS13335", routes=128400, latency="11ms")',
  '[CHAIN]    block_sync(chain="BTC/ETH", height=#918640, verified=true)',
  '[CRYPTO]   orderbook_feed(stream="SPOT-L2", depth="100x", live=true)',
  '[PYTHON]   async def stream_nodes(): await gather(mesh(), vault())',
  '[RUST]     pub fn verify_sig(digest: &[u8; 32]) -> bool { true }',
  '[GO / C++] dl_engine.fetch("/vault/archive_19.tar.zst", rate="94MB/s")',
  '[SEC-CORE] box_isolation(mode="STRICT_PER_USER", leak_check="PASS")',
];

function clampProgress(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Number(val.toFixed(2))));
}

function generateBoxId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `box_${Date.now().toString(36)}_${rand}`;
}

function hashPin(pin: string): string {
  let h = 2166136261;
  for (let i = 0; i < pin.length; i += 1) {
    h ^= pin.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function createDefaultBoxData(boxId: string, boxPinHash = ''): BoxVaultData {
  return {
    boxId,
    boxPinHash,
    reachedPercent: 0,
    liveSpotUsdt: 0,
    liveAssetQty: 0,
    apiSubmitted: false,
    maskedKey: '',
    maxBuySteps: null,
    stepsInput: '1',
    stepsLocked: false,
    floorMode: 'PCT',
    floorInput: '0.5',
    minProfitFloor: 0.5,
    analysisDaysInput: '7',
    analysisDays: 7,
    selectedPair: 'BTCUSDT',
    positions: [],
    history: [],
    errorLogs: [],
    serverEndpoint: 'http://127.0.0.1:8787',
  };
}

function getActiveBoxId(): string {
  const activeKey = 'bb_top_ai_active_box_id';
  try {
    const existing = localStorage.getItem(activeKey);
    if (existing && existing.trim()) return existing.trim();
    const created = generateBoxId();
    localStorage.setItem(activeKey, created);
    return created;
  } catch {
    return generateBoxId();
  }
}

function useCyberAudio(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);

  const ensureContext = () => {
    if (!enabled) return null;
    if (!ctxRef.current && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        ctxRef.current = new AudioCtx();
      }
    }
    if (ctxRef.current && ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  };

  const playKeyClick = () => {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(540 + Math.random() * 280, now);
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  };

  const playTransferPulse = () => {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  };

  return { playKeyClick, playTransferPulse };
}

function MasterCyberMonitor({
  active,
  pair,
  livePrice,
  boxId,
  onTickPulse,
}: {
  active: boolean;
  pair: string;
  livePrice: number | null;
  boxId: string;
  onTickPulse: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(onTickPulse);
  pulseRef.current = onTickPulse;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;
    let lastSoundAt = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width * dpr));
      const h = Math.max(200, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (nowMs: number) => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      tick += active ? 0.035 : 0.014;

      if (active && nowMs - lastSoundAt > 620) {
        lastSoundAt = nowMs;
        pulseRef.current();
      }

      ctx.fillStyle = '#030308';
      ctx.fillRect(0, 0, w, h);

      // Cyber grid
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.12)';
      ctx.lineWidth = 1;
      const step = Math.max(16, Math.floor(w / 30));
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // World globe + satellites + internet arcs
      const gx = w * 0.19;
      const gy = h * 0.54;
      const gr = Math.min(w * 0.135, h * 0.34);

      ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();

      for (let lat = -0.6; lat <= 0.6; lat += 0.3) {
        const ry = Math.abs(lat) * gr * 0.72;
        const rx = Math.sqrt(Math.max(0.05, 1 - lat * lat)) * gr;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.ellipse(gx, gy + lat * gr * 0.55, rx, Math.max(2.5, ry * 0.25), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let m = 0; m < 5; m += 1) {
        const angle = tick + (m * Math.PI) / 5;
        const rx = Math.max(3, Math.abs(Math.cos(angle)) * gr);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.34)';
        ctx.beginPath();
        ctx.ellipse(gx, gy, rx, gr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let s = 0; s < 4; s += 1) {
        const orbAngle = tick * (1.35 + s * 0.32) + s * 1.57;
        const orbR = gr * (1.22 + s * 0.13);
        const sx = gx + Math.cos(orbAngle) * orbR;
        const sy = gy + Math.sin(orbAngle) * (orbR * 0.55);

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.2)';
        ctx.beginPath();
        ctx.ellipse(gx, gy, orbR, orbR * 0.55, -0.22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }

      // Blockchain blocks & coin core
      const bx = w * 0.38;
      const by = h * 0.14;
      for (let b = 0; b < 3; b += 1) {
        const shift = ((tick * 22 + b * 44) % 132) - 8;
        const x0 = bx + shift;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = b === 1 ? '#f87171' : '#38bdf8';
        ctx.lineWidth = 1.2;
        ctx.fillRect(x0, by, 34, 21);
        ctx.strokeRect(x0, by, 34, 21);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `bold ${Math.max(8, Math.floor(h * 0.04))}px monospace`;
        ctx.fillText('BLK', x0 + 6, by + 13);
      }

      const cx = w * 0.46;
      const cy = h * 0.54;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w * 0.048, h * 0.14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = `bold ${Math.max(10, Math.floor(h * 0.066))}px monospace`;
      ctx.fillText('₿', cx - 4, cy + 3);

      // Multi-language code & file download feed
      const rxStart = w * 0.56;
      const lineH = Math.max(12, Math.floor(h * 0.076));
      ctx.font = `${Math.max(8, Math.floor(h * 0.044))}px monospace`;
      const baseIdx = Math.floor(tick * 3.8) % HACK_STREAM_LINES.length;

      for (let i = 0; i < 8; i += 1) {
        const line = HACK_STREAM_LINES[(baseIdx + i) % HACK_STREAM_LINES.length];
        const yPos = h * 0.15 + i * lineH;
        ctx.fillStyle = line.includes('[SAT-MESH]') || line.includes('[SEC-CORE]')
          ? '#fb7185'
          : i % 2 === 0
            ? '#34d399'
            : '#cbd5e1';
        ctx.fillText(line.slice(0, 48), rxStart, yPos);
      }

      // Continuous file transfer / stream progress bar
      const dlPct = ((tick * 25) % 90) + 10;
      const barY = h - Math.max(20, Math.floor(h * 0.11));
      ctx.fillStyle = 'rgba(24, 24, 27, 0.94)';
      ctx.fillRect(w * 0.38, barY, w * 0.58, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(w * 0.38, barY, (w * 0.58 * dlPct) / 100, 8);

      const priceText = livePrice && livePrice > 0 ? `$${livePrice.toFixed(2)}` : 'LIVE FEED';
      ctx.fillStyle = '#94a3b8';
      ctx.font = `${Math.max(8, Math.floor(h * 0.044))}px monospace`;
      ctx.fillText(
        `BOX:${boxId.slice(0, 10)} • ${pair} ${priceText} • DL ${Math.floor(dlPct)}%`,
        w * 0.38,
        barY - 3
      );

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, pair, livePrice, boxId]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-48 sm:h-56 rounded-xl border border-red-900/80 bg-[#030308] block"
    />
  );
}

export default function App() {
  const [boxId, setBoxId] = useState<string>(() => getActiveBoxId());
  const storageKey = `bb_top_ai_vault_${boxId}`;

  // Per-box PIN lock so each user's history/data stays private to their box
  const [boxPinHash, setBoxPinHash] = useState<string>('');
  const [boxLocked, setBoxLocked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState<string>('');
  const [newPinInput, setNewPinInput] = useState<string>('');

  const [activeTab, setActiveTab] = useState<'AI' | 'Running' | 'API' | 'History'>('AI');
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [reachedPercent, setReachedPercent] = useState(0);

  // Exact balance from connected backend/Binance only (0 until real balance arrives)
  const [liveSpotUsdt, setLiveSpotUsdt] = useState<number>(0);
  const [liveAssetQty, setLiveAssetQty] = useState<number>(0);
  const [liveTickerPrice, setLiveTickerPrice] = useState<number | null>(null);
  const [clockText, setClockText] = useState<string>(() => new Date().toLocaleString());

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSecretInput, setApiSecretInput] = useState('');
  const [apiSubmitted, setApiSubmitted] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');

  const [stepsInput, setStepsInput] = useState('1');
  const [maxBuySteps, setMaxBuySteps] = useState<number | null>(null);
  const [stepsLocked, setStepsLocked] = useState(false);

  const [floorMode, setFloorMode] = useState<'PCT' | 'USD'>('PCT');
  const [floorInput, setFloorInput] = useState('0.5');
  const [minProfitFloor, setMinProfitFloor] = useState(0.5);
  const [feeRatePct] = useState(0.1);

  const [analysisDaysInput, setAnalysisDaysInput] = useState('7');
  const [analysisDays, setAnalysisDays] = useState(7);

  const [selectedPair, setSelectedPair] = useState('BTCUSDT');
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [pairSearch, setPairSearch] = useState('');
  const [candidatePair, setCandidatePair] = useState('BTCUSDT');
  const [coinsList, setCoinsList] = useState<BinanceCoinItem[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(false);

  // Strictly isolated per boxId
  const [positions, setPositions] = useState<RunningPosition[]>([]);
  const [history, setHistory] = useState<ClosedTrade[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLogEntry[]>([]);
  const [errorBoxOpen, setErrorBoxOpen] = useState(false);
  const [liveActivity, setLiveActivity] = useState('ISOLATED BOX READY • EXACT SPOT BALANCE ONLY');

  const [serverEndpoint, setServerEndpoint] = useState('http://127.0.0.1:8787');
  const [termuxToken, setTermuxToken] = useState('');
  const [termuxStatus, setTermuxStatus] = useState<'STANDBY' | 'CONNECTED' | 'UNREACHABLE'>('STANDBY');

  const { playKeyClick, playTransferPulse } = useCyberAudio(soundEnabled);

  const logRealError = (category: ErrorLogEntry['category'], message: string) => {
    setErrorLogs((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        category,
        message,
        timestamp: Date.now(),
      },
      ...prev,
    ].slice(0, 120));
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(new Date().toLocaleString());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load only the selected boxId's own data
  useEffect(() => {
    const fresh = createDefaultBoxData(boxId);
    setIsRunning(false);
    setApiSubmitted(false);
    setMaskedKey('');
    setLiveTickerPrice(null);
    setPinInput('');
    setNewPinInput('');

    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setBoxPinHash('');
        setBoxLocked(false);
        setReachedPercent(fresh.reachedPercent);
        setLiveSpotUsdt(fresh.liveSpotUsdt);
        setLiveAssetQty(fresh.liveAssetQty);
        setMaxBuySteps(fresh.maxBuySteps);
        setStepsInput(fresh.stepsInput);
        setStepsLocked(fresh.stepsLocked);
        setFloorMode(fresh.floorMode);
        setFloorInput(fresh.floorInput);
        setMinProfitFloor(fresh.minProfitFloor);
        setAnalysisDaysInput(fresh.analysisDaysInput);
        setAnalysisDays(fresh.analysisDays);
        setSelectedPair(fresh.selectedPair);
        setPositions(fresh.positions);
        setHistory(fresh.history);
        setErrorLogs(fresh.errorLogs);
        setServerEndpoint(fresh.serverEndpoint);
        return;
      }

      const s = JSON.parse(raw) as Partial<BoxVaultData>;
      const savedHash = typeof s.boxPinHash === 'string' ? s.boxPinHash : '';
      setBoxPinHash(savedHash);
      setBoxLocked(Boolean(savedHash));
      setReachedPercent(typeof s.reachedPercent === 'number' ? clampProgress(s.reachedPercent) : 0);
      setLiveSpotUsdt(typeof s.liveSpotUsdt === 'number' ? s.liveSpotUsdt : 0);
      setLiveAssetQty(typeof s.liveAssetQty === 'number' ? s.liveAssetQty : 0);
      if (typeof s.maxBuySteps === 'number' && s.maxBuySteps >= 1) {
        setMaxBuySteps(s.maxBuySteps);
        setStepsInput(String(s.maxBuySteps));
        setStepsLocked(Boolean(s.stepsLocked));
      } else {
        setMaxBuySteps(null);
        setStepsInput(typeof s.stepsInput === 'string' ? s.stepsInput : '1');
        setStepsLocked(false);
      }
      setFloorMode(s.floorMode === 'USD' ? 'USD' : 'PCT');
      if (typeof s.minProfitFloor === 'number' && s.minProfitFloor >= 0) {
        setMinProfitFloor(s.minProfitFloor);
        setFloorInput(typeof s.floorInput === 'string' ? s.floorInput : String(s.minProfitFloor));
      }
      if (typeof s.analysisDays === 'number' && s.analysisDays > 0) {
        setAnalysisDays(s.analysisDays);
        setAnalysisDaysInput(
          typeof s.analysisDaysInput === 'string' ? s.analysisDaysInput : String(s.analysisDays)
        );
      }
      setSelectedPair(typeof s.selectedPair === 'string' && s.selectedPair ? s.selectedPair : 'BTCUSDT');
      setPositions(Array.isArray(s.positions) ? s.positions : []);
      setHistory(Array.isArray(s.history) ? s.history : []);
      setErrorLogs(Array.isArray(s.errorLogs) ? s.errorLogs : []);
      setServerEndpoint(
        typeof s.serverEndpoint === 'string' && s.serverEndpoint
          ? s.serverEndpoint
          : 'http://127.0.0.1:8787'
      );
    } catch {
      setBoxPinHash('');
      setBoxLocked(false);
    }
  }, [boxId, storageKey]);

  // Save only to this boxId's isolated storage key
  useEffect(() => {
    try {
      localStorage.setItem('bb_top_ai_active_box_id', boxId);
      const payload: BoxVaultData = {
        boxId,
        boxPinHash,
        reachedPercent,
        liveSpotUsdt,
        liveAssetQty,
        apiSubmitted: false,
        maskedKey: '',
        maxBuySteps,
        stepsInput,
        stepsLocked,
        floorMode,
        floorInput,
        minProfitFloor,
        analysisDaysInput,
        analysisDays,
        selectedPair,
        positions,
        history,
        errorLogs,
        serverEndpoint,
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage write error
    }
  }, [
    boxId,
    boxPinHash,
    storageKey,
    reachedPercent,
    liveSpotUsdt,
    liveAssetQty,
    maxBuySteps,
    stepsInput,
    stepsLocked,
    floorMode,
    floorInput,
    minProfitFloor,
    analysisDaysInput,
    analysisDays,
    selectedPair,
    positions,
    history,
    errorLogs,
    serverEndpoint,
  ]);

  const createNewIsolatedBox = () => {
    playKeyClick();
    setIsRunning(false);
    const nextId = generateBoxId();
    setBoxId(nextId);
    setLiveActivity(`CREATED ISOLATED USER BOX (${nextId.slice(0, 12)}...)`);
  };

  const switchToExistingBox = (targetId: string) => {
    playKeyClick();
    const clean = targetId.trim();
    if (!clean) return;
    setIsRunning(false);
    setBoxId(clean);
  };

  const wipeCurrentBoxData = () => {
    playKeyClick();
    setIsRunning(false);
    setApiSubmitted(false);
    setMaskedKey('');
    setLiveTickerPrice(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    const fresh = createDefaultBoxData(boxId, boxPinHash);
    setReachedPercent(fresh.reachedPercent);
    setLiveSpotUsdt(fresh.liveSpotUsdt);
    setLiveAssetQty(fresh.liveAssetQty);
    setMaxBuySteps(fresh.maxBuySteps);
    setStepsInput(fresh.stepsInput);
    setStepsLocked(fresh.stepsLocked);
    setFloorMode(fresh.floorMode);
    setFloorInput(fresh.floorInput);
    setMinProfitFloor(fresh.minProfitFloor);
    setAnalysisDaysInput(fresh.analysisDaysInput);
    setAnalysisDays(fresh.analysisDays);
    setSelectedPair(fresh.selectedPair);
    setPositions(fresh.positions);
    setHistory(fresh.history);
    setErrorLogs(fresh.errorLogs);
    setLiveActivity('THIS BOX WIPED CLEAN');
  };

  useEffect(() => {
    const handleOffline = () => {
      setLiveActivity(`OFFLINE AT ${reachedPercent}% • WAITING FOR NETWORK`);
      logRealError('NETWORK', `Network offline at ${reachedPercent}% progress`);
    };
    const handleOnline = () => {
      setLiveActivity(`ONLINE • RESUMING LIVE FEED AT ${reachedPercent}%`);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [reachedPercent]);

  useEffect(() => {
    if (!isRunning || boxLocked) {
      setLiveActivity(boxLocked ? 'BOX LOCKED • ENTER PIN TO VIEW' : 'BOT STANDBY • PRESS START BOT');
      return;
    }

    let active = true;
    let retryCount = 0;

    const cycle = async () => {
      if (!active || !isRunning || boxLocked) return;
      if (!navigator.onLine) {
        setLiveActivity(`WAITING FOR NETWORK • CHECKPOINT ${reachedPercent}%`);
        return;
      }

      const pair = selectedPair || 'BTCUSDT';

      try {
        const limit = Math.min(500, Math.max(20, Math.round(analysisDays * 96)));
        const kRes = await fetch(
          `https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(pair)}&interval=15m&limit=${limit}`
        );
        if (!kRes.ok) throw new Error(`Binance klines HTTP ${kRes.status}`);
        const rows = await kRes.json();
        if (!active || !isRunning || !Array.isArray(rows) || rows.length < 2) return;

        retryCount = 0;
        const nextPct = reachedPercent >= 100 ? 10 : clampProgress(reachedPercent + 10);
        setReachedPercent(nextPct);
        playTransferPulse();

        const lastClose = Number(rows[rows.length - 1]?.[4] || 0);
        if (lastClose > 0) {
          setLiveTickerPrice(lastClose);
        }

        const pos = positions.find((p) => p.pair === pair);
        if (pos && pos.qty > 0 && pos.investedUsdt > 0 && lastClose > 0) {
          const grossExit = lastClose * pos.qty;
          const feeEst = grossExit * (feeRatePct / 100);
          const netUsd = grossExit - feeEst - pos.investedUsdt;
          const netPct = (netUsd / pos.investedUsdt) * 100;
          const minRequiredUsd =
            floorMode === 'USD' ? minProfitFloor : (minProfitFloor / 100) * pos.investedUsdt;
          setLiveActivity(
            netUsd >= minRequiredUsd && netUsd > 0
              ? `TARGET ELIGIBLE ON ${pair} (+$${netUsd.toFixed(4)} / +${netPct.toFixed(2)}%)`
              : `LIVE ${pair} $${lastClose.toFixed(2)} • NET ${netPct.toFixed(2)}%`
          );
        } else {
          setLiveActivity(
            `LIVE ${pair} ${lastClose > 0 ? `$${lastClose.toFixed(2)}` : ''} • CYCLE ${nextPct}%`
          );
        }
      } catch (err) {
        retryCount += 1;
        setLiveActivity(`RETRYING FEED (#${retryCount}) AT ${reachedPercent}%`);
        if (retryCount === 1 || retryCount % 5 === 0) {
          logRealError(
            'NETWORK',
            `Feed retry #${retryCount} at ${reachedPercent}%: ${err instanceof Error ? err.message : String(err)}`
          );
        }
      }
    };

    const id = window.setInterval(() => {
      void cycle();
    }, 2500);
    void cycle();

    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [
    isRunning,
    boxLocked,
    reachedPercent,
    selectedPair,
    analysisDays,
    positions,
    feeRatePct,
    floorMode,
    minProfitFloor,
    playTransferPulse,
  ]);

  // Fetches exact balance from backend/Termux only if backend returns a numeric balance
  const syncExactBalanceFromBridge = async () => {
    playKeyClick();
    const base = serverEndpoint.trim().replace(/\/+$/, '');
    if (!base) {
      setTermuxStatus('UNREACHABLE');
      logRealError('BALANCE', 'No bridge endpoint configured for live Spot USDT balance.');
      return;
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (termuxToken.trim()) {
        headers.Authorization = `Bearer ${termuxToken.trim()}`;
      }
      const res = await fetch(`${base}/api/box/state?boxId=${encodeURIComponent(boxId)}`, {
        method: 'GET',
        headers,
      });
      if (!res.ok) throw new Error(`Bridge HTTP ${res.status}`);
      const data = await res.json();
      setTermuxStatus('CONNECTED');
      if (data?.box && typeof data.box.liveSpotUsdt === 'number' && Number.isFinite(data.box.liveSpotUsdt)) {
        setLiveSpotUsdt(Math.max(0, data.box.liveSpotUsdt));
      }
      if (data?.box && typeof data.box.liveAssetQty === 'number' && Number.isFinite(data.box.liveAssetQty)) {
        setLiveAssetQty(Math.max(0, data.box.liveAssetQty));
      }
      setLiveActivity('EXACT SPOT BALANCE SYNCED');
    } catch (err) {
      setTermuxStatus('UNREACHABLE');
      logRealError(
        'NETWORK',
        `Balance sync failed: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const openCoinSelector = async () => {
    playKeyClick();
    setPairModalOpen(true);
    setPairSearch('');
    setCandidatePair(selectedPair);

    if (coinsList.length > 0) return;
    setLoadingCoins(true);
    try {
      const res = await fetch('https://api.binance.com/api/v3/exchangeInfo');
      if (!res.ok) throw new Error(`Binance exchangeInfo HTTP ${res.status}`);
      const json = await res.json();
      const tradable: BinanceCoinItem[] = Array.isArray(json?.symbols)
        ? json.symbols
            .filter((s: Record<string, unknown>) => s.status === 'TRADING' && s.isSpotTradingAllowed !== false)
            .map((s: Record<string, unknown>) => ({
              symbol: String(s.symbol),
              baseAsset: String(s.baseAsset),
              quoteAsset: String(s.quoteAsset),
            }))
        : [];
      setCoinsList(tradable);
    } catch (err) {
      logRealError('API', `Failed to load Binance coins: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoadingCoins(false);
    }
  };

  const filteredCoins = useMemo(() => {
    const q = pairSearch.trim().toUpperCase();
    if (!q) return coinsList.slice(0, 80);
    return coinsList
      .filter((c) => c.symbol.includes(q) || c.baseAsset.includes(q) || c.quoteAsset.includes(q))
      .slice(0, 80);
  }, [coinsList, pairSearch]);

  const confirmStepsYes = () => {
    playKeyClick();
    const n = Number.parseInt(stepsInput.trim(), 10);
    if (!Number.isFinite(n) || n < 1) {
      logRealError('SYSTEM', 'Enter a positive integer (>= 1) for Steps.');
      setErrorBoxOpen(true);
      return;
    }
    setMaxBuySteps(n);
    setStepsLocked(true);
  };

  const resetStepsCross = () => {
    playKeyClick();
    setStepsLocked(false);
    setMaxBuySteps(null);
    setStepsInput('');
  };

  const submitApiCredentials = () => {
    playKeyClick();
    const k = apiKeyInput.trim();
    const s = apiSecretInput.trim();
    if (!k || !s) {
      logRealError('API', 'Both Spot API Key and Secret Key are required.');
      setErrorBoxOpen(true);
      return;
    }
    setMaskedKey(`${k.slice(0, 4)}••••${k.slice(-4)}`);
    setApiSubmitted(true);
    setApiKeyInput('');
    setApiSecretInput('');
  };

  const cancelApiCredentials = () => {
    playKeyClick();
    setApiSubmitted(false);
    setMaskedKey('');
    setApiKeyInput('');
    setApiSecretInput('');
    setLiveSpotUsdt(0);
    setLiveAssetQty(0);
    setIsRunning(false);
  };

  // Lock screen when user locks their box so history and data remain strictly hidden
  if (boxLocked) {
    return (
      <div className="min-h-screen bg-[#050508] text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-2xl border border-red-800/80 bg-zinc-950 p-4 space-y-3">
          <div className="text-xs font-extrabold tracking-wider text-red-400">
            PRIVATE BOX LOCKED • HISTORY HIDDEN
          </div>
          <div className="text-[11px] font-mono text-zinc-400 break-all">Box ID: {boxId}</div>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter Box PIN to unlock"
            className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                if (hashPin(pinInput.trim()) === boxPinHash) {
                  setBoxLocked(false);
                  setPinInput('');
                } else {
                  setPinInput('');
                }
              }}
              className="py-2.5 rounded-lg bg-red-600 text-white text-xs font-bold"
            >
              Unlock Box
            </button>
            <button
              type="button"
              onClick={createNewIsolatedBox}
              className="py-2.5 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-bold"
            >
              + New Box
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onKeyDown={() => playKeyClick()}
      className="min-h-screen bg-[#050508] text-zinc-100 flex flex-col justify-between select-none"
    >
      <div className="p-3 space-y-3 pb-24">
        {/* Top Header */}
        <div className="flex items-center justify-between border border-red-900/75 bg-zinc-950 px-3 py-2 rounded-xl gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className="font-black tracking-wider text-red-500 text-base truncate">BB TOP AI</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`text-[10px] font-mono px-2 py-1 rounded border ${
                soundEnabled
                  ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
              }`}
            >
              {soundEnabled ? 'SFX ON' : 'SFX OFF'}
            </button>
            <button
              type="button"
              onClick={createNewIsolatedBox}
              className="text-[10px] font-mono px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-200"
            >
              + New Box
            </button>
            <button
              type="button"
              onClick={wipeCurrentBoxData}
              className="text-[10px] font-mono px-2 py-1 rounded bg-red-950/60 border border-red-800/60 text-red-300"
            >
              Wipe
            </button>
          </div>
        </div>

        {/* Exact Spot USDT Balance & Active Isolated Box */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">SPOT USDT BALANCE</div>
            <div className="text-sm font-black font-mono text-emerald-400 mt-0.5">
              ${liveSpotUsdt.toFixed(2)} USDT
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">ISOLATED USER BOX</div>
            <div className="text-[11px] font-mono font-bold text-red-400 truncate mt-0.5">
              {boxId}
            </div>
          </div>
        </div>

        {/* Live Clock & Selected Pair */}
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 bg-zinc-950/80 border border-zinc-800/80 rounded-lg px-3 py-1.5">
          <span>LIVE: {clockText}</span>
          <span className="text-red-400 font-bold">{selectedPair}</span>
        </div>

        {/* API Status + Error Dashboard Trigger */}
        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-xl border p-2.5 text-center ${
              apiSubmitted ? 'border-emerald-500/70 bg-emerald-950/30' : 'border-red-500/70 bg-red-950/30'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">API KEY</div>
            <div
              className={`text-xs font-extrabold mt-0.5 ${
                apiSubmitted ? 'text-emerald-400' : 'text-red-500'
              }`}
            >
              {apiSubmitted ? 'API KEY SUBMIT' : 'API KEY NOT SUBMIT'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playKeyClick();
              setErrorBoxOpen((v) => !v);
            }}
            className="rounded-xl border border-amber-500/65 bg-zinc-950 p-2.5 text-center active:scale-[0.99]"
          >
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">ERROR DASHBOARD</div>
            <div className="text-xs font-extrabold mt-0.5 text-amber-400">
              {errorLogs.length === 0 ? '0 ERRORS (TAP)' : `${errorLogs.length} LOGS (TAP)`}
            </div>
          </button>
        </div>

        {/* Live Status & Error Monitor Bar */}
        <button
          type="button"
          onClick={() => {
            playKeyClick();
            setErrorBoxOpen((v) => !v);
          }}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-left flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              LIVE SYSTEM & ERROR MONITOR (TAP TO INSPECT)
            </div>
            <div className="text-xs font-mono text-zinc-200 truncate">{liveActivity}</div>
          </div>
          <span className="text-[11px] font-bold text-red-400 shrink-0">
            {errorLogs.length > 0 ? `${errorLogs.length} Issues` : 'Inspect'}
          </span>
        </button>

        {/* Full Error & Status Dashboard Drawer */}
        {errorBoxOpen && (
          <div className="rounded-xl border border-red-800/80 bg-zinc-950 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-red-400">SYSTEM & ERROR DASHBOARD</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick();
                    setErrorLogs([]);
                  }}
                  className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-200"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick();
                    setErrorBoxOpen(false);
                  }}
                  className="text-[11px] px-2 py-0.5 rounded bg-red-900/50 text-red-200"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="text-[11px] font-mono text-zinc-300 bg-black/70 p-2 rounded-lg space-y-1">
              <div>
                Status: {isRunning ? 'RUNNING' : 'STOPPED'} • Bridge: {termuxStatus} • Box: {boxId}
              </div>
              <div>Activity: {liveActivity}</div>
            </div>
            {errorLogs.length === 0 ? (
              <p className="text-xs text-emerald-400">No errors recorded right now.</p>
            ) : (
              <div className="max-h-44 overflow-y-auto space-y-1.5 text-xs font-mono">
                {errorLogs.map((item) => (
                  <div key={item.id} className="border-b border-zinc-800/80 pb-1.5">
                    <span className="text-red-400">[{item.category}]</span>{' '}
                    <span className="text-zinc-200">{item.message}</span>
                    <div className="text-[10px] text-zinc-500">
                      {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'AI' && (
          <div className="space-y-3">
            {/* Large Cyber Hacking Monitor */}
            <div className="rounded-2xl border border-red-900/75 bg-zinc-950 p-2.5 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-red-400 font-bold">
                  MASTER CYBER MONITOR • GLOBE • CHAIN • STREAM
                </span>
                <span className="text-[10px] font-mono text-emerald-400">
                  {liveTickerPrice ? `${selectedPair} $${liveTickerPrice.toFixed(2)}` : 'LIVE FEED'}
                </span>
              </div>
              <MasterCyberMonitor
                active={isRunning}
                pair={selectedPair}
                livePrice={liveTickerPrice}
                boxId={boxId}
                onTickPulse={() => {
                  if (isRunning && soundEnabled) playKeyClick();
                }}
              />
            </div>

            {/* Progress Bar */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Live Scan Progress</span>
                <span className="font-bold text-red-400">{reachedPercent}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-300"
                  style={{ width: `${reachedPercent}%` }}
                />
              </div>
            </div>

            {/* Start / Stop Bot */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTransferPulse();
                  setIsRunning(true);
                }}
                className="py-3 rounded-xl font-extrabold text-xs tracking-wider bg-red-600 hover:bg-red-500 text-white"
              >
                START BOT
              </button>
              <button
                type="button"
                onClick={() => {
                  playKeyClick();
                  setIsRunning(false);
                }}
                className="py-3 rounded-xl font-extrabold text-xs tracking-wider bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700"
              >
                STOP BOT
              </button>
            </div>

            {/* Coin / USDT Pair Selector */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-1.5">
              <div className="text-[11px] text-zinc-400">Coin / USDT Spot Pair</div>
              <button
                type="button"
                onClick={() => void openCoinSelector()}
                className="w-full flex items-center justify-between rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-left text-xs font-bold"
              >
                <span>{selectedPair || 'BTCUSDT'}</span>
                <span className="text-red-400">Select Coin</span>
              </button>
            </div>

            {/* Steps */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">Steps (Buy Steps)</span>
                <span className="text-[11px] text-zinc-400">
                  {stepsLocked && maxBuySteps ? `Saved: ${maxBuySteps}` : 'Enter steps'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  step={1}
                  disabled={stepsLocked}
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="Type steps (e.g. 1, 2, 3)"
                  className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white disabled:opacity-60"
                />
                {!stepsLocked ? (
                  <button
                    type="button"
                    onClick={confirmStepsYes}
                    className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold"
                  >
                    Yes
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resetStepsCross}
                    aria-label="Reset steps"
                    className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-red-900/60 text-red-400 text-xs font-black"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Analysis Range */}
            <div className="rounded-xl border border-emerald-700/50 bg-zinc-950 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400">ANALYSIS RANGE (Days)</span>
                <span className="text-[11px] text-zinc-400">{analysisDays} Days</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={analysisDaysInput}
                  onChange={(e) => setAnalysisDaysInput(e.target.value)}
                  className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick();
                    const d = Number.parseFloat(analysisDaysInput.trim());
                    if (Number.isFinite(d) && d > 0) setAnalysisDays(d);
                  }}
                  className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Minimum Profit Floor */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">Minimum Profit Floor (Fee-Aware)</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      playKeyClick();
                      setFloorMode('PCT');
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      floorMode === 'PCT' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playKeyClick();
                      setFloorMode('USD');
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      floorMode === 'USD' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    USD
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={floorInput}
                  onChange={(e) => setFloorInput(e.target.value)}
                  className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick();
                    const v = Number.parseFloat(floorInput.trim());
                    if (Number.isFinite(v) && v >= 0) setMinProfitFloor(v);
                  }}
                  className="px-3 py-2 rounded-lg bg-zinc-800 text-white text-xs font-bold"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Running' && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-red-400">Active Spot Positions ({boxId.slice(0, 8)})</span>
              <span className="font-mono text-zinc-300">
                ${liveSpotUsdt.toFixed(2)} USDT • Qty: {liveAssetQty}
              </span>
            </div>
            {positions.length === 0 ? (
              <p className="text-xs text-zinc-400">No open positions in this box (0).</p>
            ) : (
              positions.map((pos) => (
                <div key={pos.pair} className="rounded-lg border border-zinc-800 p-2.5 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{pos.pair}</span>
                    <span>
                      Step {pos.step}/{pos.maxSteps}
                    </span>
                  </div>
                  <div className="text-zinc-400">
                    Qty: {pos.qty} • Avg: ${pos.avgPrice.toFixed(4)} • Invested: ${pos.investedUsdt.toFixed(2)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'API' && (
          <div className="space-y-3">
            {/* Per-User Box Privacy & Isolation Controls */}
            <div className="rounded-xl border border-red-900/60 bg-zinc-950 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-400">User Box Privacy & Isolation</span>
                <span className="text-[10px] font-mono text-emerald-400">STRICT ISOLATION</span>
              </div>
              <div className="text-[11px] font-mono text-zinc-400 break-all">
                Active Box ID: {boxId}
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder={boxPinHash ? 'New PIN (optional)' : 'Set Box PIN to lock history'}
                  className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    playKeyClick();
                    const trimmed = newPinInput.trim();
                    if (trimmed) {
                      setBoxPinHash(hashPin(trimmed));
                      setNewPinInput('');
                    }
                    if (boxPinHash || trimmed) {
                      setBoxLocked(true);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold"
                >
                  Lock Box
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  defaultValue=""
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      switchToExistingBox((e.target as HTMLInputElement).value);
                    }
                  }}
                  placeholder="Switch to another Box ID & press Enter"
                  className="flex-1 rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {/* Bridge / Exact Spot Balance Sync */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">Exact Spot Balance Bridge</span>
                <span className="text-[10px] font-mono text-zinc-400">{termuxStatus}</span>
              </div>
              <input
                type="text"
                value={serverEndpoint}
                onChange={(e) => setServerEndpoint(e.target.value)}
                placeholder="http://127.0.0.1:8787"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
              />
              <input
                type="password"
                value={termuxToken}
                onChange={(e) => setTermuxToken(e.target.value)}
                placeholder="Bridge Access Token"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void syncExactBalanceFromBridge()}
                className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white"
              >
                Sync Exact Spot Balance
              </button>
            </div>

            {/* Spot API Credentials */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">Binance Spot API</span>
                <span className={`text-xs font-black ${apiSubmitted ? 'text-emerald-400' : 'text-red-500'}`}>
                  {apiSubmitted ? `✓ Submitted (${maskedKey})` : '✕ Not Submitted'}
                </span>
              </div>

              <div className="rounded-lg border border-amber-600/50 bg-amber-950/20 p-2 text-[11px] text-amber-300 font-semibold">
                Spot Only • Withdrawals OFF • Secrets Never Saved in Browser Storage
              </div>

              <input
                type="text"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste Spot API Key"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
              />
              <input
                type="password"
                value={apiSecretInput}
                onChange={(e) => setApiSecretInput(e.target.value)}
                placeholder="Paste Spot Secret Key"
                className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={submitApiCredentials}
                  className="py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  API Submit
                </button>
                <button
                  type="button"
                  onClick={cancelApiCredentials}
                  className="py-2.5 rounded-lg bg-zinc-800 text-red-400 text-xs font-bold"
                >
                  Cancel API
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'History' && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-red-400">Private Box Trade History</span>
              <span className="text-[10px] font-mono text-zinc-500">{boxId.slice(0, 12)}</span>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-zinc-400">No closed trades in this box ($0.00).</p>
            ) : (
              history.map((t) => {
                const dt = new Date(t.closedAt);
                return (
                  <div key={t.id} className="rounded-lg border border-zinc-800 p-2.5 text-xs space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{t.pair}</span>
                      <span className={t.profitUsd >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {t.profitUsd >= 0 ? '+' : ''}${t.profitUsd.toFixed(4)} ({t.profitPct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="text-zinc-400">
                      Buy: ${t.buyPrice.toFixed(4)} → Sell: ${t.sellPrice.toFixed(4)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {dt.toLocaleDateString()} • {dt.toLocaleDateString(undefined, { weekday: 'long' })} •{' '}
                      {dt.toLocaleTimeString()}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Coin / USDT Pair Selector Modal */}
      {pairModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl border border-red-800/70 bg-zinc-950 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-red-400">SELECT COIN / USDT PAIR</span>
              <span className="text-[11px] text-zinc-400">{candidatePair || selectedPair}</span>
            </div>

            <input
              type="text"
              value={pairSearch}
              onChange={(e) => setPairSearch(e.target.value)}
              placeholder="Search coin (e.g. BTC, ETH, SOL, BNB, USDT)"
              className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
            />

            <div className="max-h-52 overflow-y-auto space-y-1">
              {loadingCoins ? (
                <div className="text-xs text-zinc-400 py-4 text-center">Loading live coins...</div>
              ) : filteredCoins.length === 0 ? (
                <div className="text-xs text-zinc-400 py-4 text-center">No matching coins.</div>
              ) : (
                filteredCoins.map((item) => {
                  const picked = candidatePair === item.symbol;
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => {
                        playKeyClick();
                        setCandidatePair(item.symbol);
                      }}
                      className={`w-full flex justify-between px-3 py-2 rounded-lg text-xs ${
                        picked
                          ? 'bg-red-600/30 border border-red-500 text-white font-bold'
                          : 'bg-zinc-900/70 text-zinc-300'
                      }`}
                    >
                      <span>{item.symbol}</span>
                      <span className="text-zinc-400">
                        {item.baseAsset} / {item.quoteAsset}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playKeyClick();
                  setPairModalOpen(false);
                }}
                className="py-2.5 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  playTransferPulse();
                  if (candidatePair) {
                    setSelectedPair(candidatePair);
                  }
                  setPairModalOpen(false);
                }}
                className="py-2.5 rounded-lg bg-red-600 text-white text-xs font-bold"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 border-t border-zinc-800 bg-zinc-950/95 grid grid-cols-4">
        {(['AI', 'Running', 'API', 'History'] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                playKeyClick();
                setActiveTab(tab);
              }}
              className={`py-3 text-xs font-extrabold tracking-wide ${
                isActive ? 'text-red-500 border-t-2 border-red-500 bg-red-950/15' : 'text-zinc-400'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
