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
  isRunning: boolean;
}

function clampProgress(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Number(val.toFixed(2))));
}

function generateBoxId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `box_${Date.now().toString(36)}_${rand}`;
}

function createDefaultBoxData(boxId: string): BoxVaultData {
  return {
    boxId,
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
    selectedPair: '',
    positions: [],
    history: [],
    errorLogs: [],
    isRunning: false,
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

const CODE_LINES = [
  '[PY]   net.scan_mesh(sat_orbit=True, nodes=148)',
  '[RUST] fn verify_block(hash: 0x9f4a..c21e) -> bool',
  '[GO]   pkt.route("SAT-LINK-07", "MAIL_RELAY_02")',
  '[TS]   chain.linkBlocks([BLK_88410, BLK_88411])',
  '[SOL]  tx.signPayload(vault_sig, nonce=0x44b9)',
  '[C++]  dl_stream("/sys/vault/archive_09.bin", 98%)',
  '[ALERT] WARN: packet_spike_detected -> rerouting',
];

function CyberTvMonitor({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width * dpr));
      const h = Math.max(150, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      if (active) tick += 0.025;

      ctx.fillStyle = '#05050a';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.11)';
      ctx.lineWidth = 1;
      const step = Math.max(18, Math.floor(w / 24));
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

      const gx = w * 0.23;
      const gy = h * 0.52;
      const gr = Math.min(w * 0.17, h * 0.36);

      ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();

      for (let lat = -0.6; lat <= 0.6; lat += 0.3) {
        const ry = Math.abs(lat) * gr * 0.75;
        const rx = Math.sqrt(Math.max(0.05, 1 - lat * lat)) * gr;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.ellipse(gx, gy + lat * gr * 0.6, rx, Math.max(3, ry * 0.28), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let k = 0; k < 4; k += 1) {
        const angle = tick + (k * Math.PI) / 4;
        const rx = Math.max(4, Math.abs(Math.cos(angle)) * gr);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.38)';
        ctx.beginPath();
        ctx.ellipse(gx, gy, rx, gr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let s = 0; s < 3; s += 1) {
        const orbAngle = tick * (1.2 + s * 0.35) + s * 2.1;
        const orbR = gr * (1.22 + s * 0.14);
        const sx = gx + Math.cos(orbAngle) * orbR;
        const sy = gy + Math.sin(orbAngle) * (orbR * 0.55);

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.22)';
        ctx.beginPath();
        ctx.ellipse(gx, gy, orbR, orbR * 0.55, -0.25, 0, Math.PI * 2);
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

      const bx = w * 0.46;
      const by = h * 0.14;
      for (let b = 0; b < 3; b += 1) {
        const shift = ((tick * 18 + b * 44) % 132) - 10;
        const x0 = bx + shift;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = b === 1 ? '#f87171' : '#38bdf8';
        ctx.lineWidth = 1.2;
        ctx.fillRect(x0, by, 34, 22);
        ctx.strokeRect(x0, by, 34, 22);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `bold ${Math.max(8, Math.floor(h * 0.045))}px monospace`;
        ctx.fillText('BLK', x0 + 6, by + 14);
      }

      const cx = w * 0.53;
      const cy = h * 0.52;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w * 0.055, h * 0.16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = `bold ${Math.max(10, Math.floor(h * 0.075))}px monospace`;
      ctx.fillText('₿', cx - 4, cy + 3);

      const dx = w * 0.65;
      const dy = h * 0.52;
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(dx, dy - 11);
      ctx.lineTo(dx + 12, dy + 9);
      ctx.lineTo(dx - 12, dy + 9);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillText('!', dx - 2.5, dy + 6);

      const rxStart = w * 0.69;
      const lineH = Math.max(12, Math.floor(h * 0.082));
      ctx.font = `${Math.max(8, Math.floor(h * 0.05))}px monospace`;
      const baseIdx = Math.floor(tick * 3) % CODE_LINES.length;

      for (let i = 0; i < 6; i += 1) {
        const line = CODE_LINES[(baseIdx + i) % CODE_LINES.length];
        const yPos = h * 0.16 + i * lineH;
        ctx.fillStyle = line.includes('[ALERT]')
          ? '#f87171'
          : i % 2 === 0
            ? '#34d399'
            : '#cbd5e1';
        ctx.fillText(line.slice(0, 34), rxStart, yPos);
      }

      const dlProgress = ((tick * 19) % 88) + 12;
      const barY = h - Math.max(18, Math.floor(h * 0.12));
      ctx.fillStyle = 'rgba(24, 24, 27, 0.9)';
      ctx.fillRect(w * 0.44, barY, w * 0.52, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(w * 0.44, barY, (w * 0.52 * dlProgress) / 100, 8);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `${Math.max(8, Math.floor(h * 0.048))}px monospace`;
      ctx.fillText(
        `DL/MAIL STREAM ${Math.floor(dlProgress)}% • ${active ? 'LIVE' : 'STANDBY'}`,
        w * 0.44,
        barY - 3
      );

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-36 sm:h-40 rounded-xl border border-red-900/70 bg-[#05050a] block"
    />
  );
}

export default function App() {
  const [boxId, setBoxId] = useState<string>(() => getActiveBoxId());
  const storageKey = `bb_top_ai_vault_${boxId}`;

  const [activeTab, setActiveTab] = useState<'AI' | 'Running' | 'API' | 'History'>('AI');
  const [isRunning, setIsRunning] = useState(false);
  const [reachedPercent, setReachedPercent] = useState(0);

  // Live Spot Balance (0 until real API balance is fetched)
  const [liveSpotUsdt, setLiveSpotUsdt] = useState<number>(0);
  const [liveAssetQty, setLiveAssetQty] = useState<number>(0);

  // API state: credentials are kept only in component memory/backend, never stored in localStorage
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiSecretInput, setApiSecretInput] = useState('');
  const [apiSubmitted, setApiSubmitted] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');

  // Steps (Buy Steps) with Yes & ✕ reset
  const [stepsInput, setStepsInput] = useState('1');
  const [maxBuySteps, setMaxBuySteps] = useState<number | null>(null);
  const [stepsLocked, setStepsLocked] = useState(false);

  // Minimum profit floor (% or USD) after fees
  const [floorMode, setFloorMode] = useState<'PCT' | 'USD'>('PCT');
  const [floorInput, setFloorInput] = useState('0.5');
  const [minProfitFloor, setMinProfitFloor] = useState(0.5);
  const [feeRatePct] = useState(0.1);

  // Day-range analysis lookback window
  const [analysisDaysInput, setAnalysisDaysInput] = useState('7');
  const [analysisDays, setAnalysisDays] = useState(7);

  // Live Binance Coin Pair selector (Yes & Cancel)
  const [selectedPair, setSelectedPair] = useState('');
  const [pairModalOpen, setPairModalOpen] = useState(false);
  const [pairSearch, setPairSearch] = useState('');
  const [candidatePair, setCandidatePair] = useState('');
  const [coinsList, setCoinsList] = useState<BinanceCoinItem[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(false);

  // Isolated per-box state
  const [positions, setPositions] = useState<RunningPosition[]>([]);
  const [history, setHistory] = useState<ClosedTrade[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLogEntry[]>([]);
  const [errorBoxOpen, setErrorBoxOpen] = useState(false);
  const [liveActivity, setLiveActivity] = useState('ISOLATED VAULT READY • ZERO DEMO DATA');
  const [serverEndpoint, setServerEndpoint] = useState('http://127.0.0.1:8787');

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

  const syncConfigToTermux = async (patch: Record<string, unknown>, rawSecret?: string) => {
    try {
      await fetch(`${serverEndpoint.replace(/\/+$/, '')}/api/box/config?boxId=${encodeURIComponent(boxId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boxId,
          ...patch,
          ...(rawSecret ? { binanceApiSecret: rawSecret } : {}),
        }),
      });
    } catch {
      // Optional when Termux backend is not running or on another network
    }
  };

  useEffect(() => {
    const fresh = createDefaultBoxData(boxId);
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setReachedPercent(fresh.reachedPercent);
        setLiveSpotUsdt(fresh.liveSpotUsdt);
        setLiveAssetQty(fresh.liveAssetQty);
        setApiSubmitted(false);
        setMaskedKey('');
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
        setIsRunning(false);
        return;
      }

      const s = JSON.parse(raw) as Partial<BoxVaultData>;
      setReachedPercent(typeof s.reachedPercent === 'number' ? clampProgress(s.reachedPercent) : 0);
      setLiveSpotUsdt(typeof s.liveSpotUsdt === 'number' ? s.liveSpotUsdt : 0);
      setLiveAssetQty(typeof s.liveAssetQty === 'number' ? s.liveAssetQty : 0);
      setApiSubmitted(false);
      setMaskedKey('');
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
      setSelectedPair(typeof s.selectedPair === 'string' ? s.selectedPair : '');
      setPositions(Array.isArray(s.positions) ? s.positions : []);
      setHistory(Array.isArray(s.history) ? s.history : []);
      setErrorLogs(Array.isArray(s.errorLogs) ? s.errorLogs : []);
      setIsRunning(false);
    } catch {
      setIsRunning(false);
    }
  }, [boxId, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem('bb_top_ai_active_box_id', boxId);
      const payload: BoxVaultData = {
        boxId,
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
        isRunning: false,
      };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage write error
    }
  }, [
    boxId,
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
  ]);

  const createNewIsolatedBox = () => {
    setIsRunning(false);
    setApiKeyInput('');
    setApiSecretInput('');
    setApiSubmitted(false);
    setMaskedKey('');
    const nextId = generateBoxId();
    setBoxId(nextId);
    setLiveActivity(`NEW ISOLATED VAULT CREATED (${nextId.slice(0, 12)}...)`);
  };

  const wipeCurrentBoxData = () => {
    setIsRunning(false);
    setApiKeyInput('');
    setApiSecretInput('');
    setApiSubmitted(false);
    setMaskedKey('');
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }
    const fresh = createDefaultBoxData(boxId);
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
    setLiveActivity('CURRENT BOX WIPED CLEAN');
  };

  useEffect(() => {
    const handleOffline = () => {
      setLiveActivity(`OFFLINE AT ${reachedPercent}% • RETRYING WHEN ONLINE`);
      logRealError('NETWORK', `Connection lost at ${reachedPercent}% — progress preserved`);
    };
    const handleOnline = () => {
      setLiveActivity(`ONLINE • RESUMING FROM ${reachedPercent}%`);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [reachedPercent]);

  useEffect(() => {
    if (!isRunning) {
      setLiveActivity('STOPPED BY USER');
      return;
    }

    let active = true;
    let retryCount = 0;

    const cycle = async () => {
      if (!active || !isRunning) return;
      if (!navigator.onLine) {
        setLiveActivity(`WAITING FOR NETWORK • CHECKPOINT ${reachedPercent}%`);
        return;
      }

      const pair = selectedPair || 'BTCUSDT';

      try {
        const srvRes = await fetch(
          `${serverEndpoint.replace(/\/+$/, '')}/api/box/state?boxId=${encodeURIComponent(boxId)}`
        );
        if (srvRes.ok) {
          const srvData = await srvRes.json();
          if (srvData?.ok && srvData.box) {
            if (typeof srvData.box.liveSpotUsdt === 'number') setLiveSpotUsdt(srvData.box.liveSpotUsdt);
            if (typeof srvData.box.liveAssetQty === 'number') setLiveAssetQty(srvData.box.liveAssetQty);
          }
        }
      } catch {
        // Optional when Termux backend is not reachable
      }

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

        const lastClose = Number(rows[rows.length - 1]?.[4] || 0);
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
              ? `PROFIT EXIT ELIGIBLE ON ${pair} (+$${netUsd.toFixed(4)} / +${netPct.toFixed(2)}%)`
              : `MONITORING ${pair} • NET ${netPct.toFixed(2)}% ($${netUsd.toFixed(4)})`
          );
        } else {
          setLiveActivity(`MONITORING ${pair} (${analysisDays}d) • CHECKPOINT ${nextPct}%`);
        }
      } catch (err) {
        retryCount += 1;
        setLiveActivity(`RETRYING FEED (#${retryCount}) FROM ${reachedPercent}%`);
        if (retryCount === 1 || retryCount % 5 === 0) {
          logRealError(
            'NETWORK',
            `Retry #${retryCount} at ${reachedPercent}%: ${err instanceof Error ? err.message : String(err)}`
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
    reachedPercent,
    selectedPair,
    analysisDays,
    serverEndpoint,
    boxId,
    positions,
    feeRatePct,
    floorMode,
    minProfitFloor,
  ]);

  const openCoinSelector = async () => {
    if (!apiSubmitted) {
      logRealError('API', 'Submit Spot API credentials first to load live Binance coins.');
      setErrorBoxOpen(true);
      return;
    }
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
    const n = Number.parseInt(stepsInput.trim(), 10);
    if (!Number.isFinite(n) || n < 1) {
      logRealError('SYSTEM', 'Enter a positive integer (>= 1) for Steps.');
      return;
    }
    setMaxBuySteps(n);
    setStepsLocked(true);
    void syncConfigToTermux({ maxBuySteps: n });
  };

  const resetStepsCross = () => {
    setStepsLocked(false);
    setMaxBuySteps(null);
    setStepsInput('');
    void syncConfigToTermux({ maxBuySteps: 1 });
  };

  const submitApiCredentials = () => {
    const k = apiKeyInput.trim();
    const s = apiSecretInput.trim();
    if (!k || !s) {
      logRealError('API', 'Both Spot API Key and Secret Key are required.');
      return;
    }
    setMaskedKey(`${k.slice(0, 4)}••••${k.slice(-4)}`);
    setApiSubmitted(true);
    setApiKeyInput('');
    setApiSecretInput('');
    void syncConfigToTermux({ binanceApiKey: k }, s);
  };

  const cancelApiCredentials = () => {
    setApiSubmitted(false);
    setMaskedKey('');
    setApiKeyInput('');
    setApiSecretInput('');
    setSelectedPair('');
    setLiveSpotUsdt(0);
    setLiveAssetQty(0);
    setIsRunning(false);
    void syncConfigToTermux({ binanceApiKey: '', binanceApiSecret: '', isRunning: false });
  };

  return (
    <div className="min-h-screen bg-[#050508] text-zinc-100 flex flex-col justify-between select-none">
      <div className="p-3 space-y-3 pb-24">
        <div className="flex items-center justify-between border border-red-900/70 bg-zinc-950 px-3 py-2 rounded-xl gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
            <span className="font-black tracking-wider text-red-500 text-base truncate">BB TOP AI</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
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

        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`rounded-xl border p-2.5 text-center ${
              apiSubmitted ? 'border-emerald-500/70 bg-emerald-950/30' : 'border-red-500/70 bg-red-950/30'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">API KEY</div>
            <div className={`text-xs font-extrabold mt-0.5 ${apiSubmitted ? 'text-emerald-400' : 'text-red-500'}`}>
              {apiSubmitted ? 'API KEY SUBMIT' : 'API KEY NOT SUBMIT'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setErrorBoxOpen((v) => !v)}
            className="rounded-xl border border-amber-500/60 bg-zinc-950 p-2.5 text-center active:scale-[0.99]"
          >
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">ERROR HANDLING</div>
            <div className="text-xs font-extrabold mt-0.5 text-amber-400">
              {errorLogs.length === 0 ? '0 ERRORS' : `${errorLogs.length} LOGS`}
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setErrorBoxOpen(true)}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2 text-left flex items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              LIVE SYSTEM & ERROR MONITOR (TAP TO INSPECT)
            </div>
            <div className="text-xs font-mono text-zinc-200 truncate">{liveActivity}</div>
          </div>
          <span className="text-[11px] font-bold text-red-400 shrink-0">
            {errorLogs.length > 0 ? `${errorLogs.length} Issues` : 'OK'}
          </span>
        </button>

        {errorBoxOpen && (
          <div className="rounded-xl border border-red-800/70 bg-zinc-950 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-red-400">LIVE STATUS & ERROR LOGS</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setErrorLogs([])}
                  className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-200"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setErrorBoxOpen(false)}
                  className="text-[11px] px-2 py-0.5 rounded bg-red-900/50 text-red-200"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="text-[11px] font-mono text-zinc-300 bg-black/60 p-2 rounded-lg">
              Current Activity: {liveActivity}
            </div>
            {errorLogs.length === 0 ? (
              <p className="text-xs text-zinc-400">No errors reported.</p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs font-mono">
                {errorLogs.map((item) => (
                  <div key={item.id} className="border-b border-zinc-800/80 pb-1">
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
            <div className="rounded-2xl border border-red-900/60 bg-zinc-950 p-2.5 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-red-400 font-bold">
                  CYBER TV VISUAL FEED • {reachedPercent}%
                </span>
                <span className="text-[10px] font-mono text-zinc-400">
                  {isRunning ? 'LIVE STREAM' : 'IDLE'}
                </span>
              </div>
              <CyberTvMonitor active={isRunning} />
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Progress</span>
                <span className="font-bold text-red-400">{reachedPercent}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-300"
                  style={{ width: `${reachedPercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsRunning(true);
                  void syncConfigToTermux({ isRunning: true });
                }}
                className="py-3 rounded-xl font-extrabold text-xs tracking-wider bg-red-600 hover:bg-red-500 text-white"
              >
                START BOT
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  void syncConfigToTermux({ isRunning: false });
                }}
                className="py-3 rounded-xl font-extrabold text-xs tracking-wider bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700"
              >
                STOP BOT
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-1.5">
              <div className="text-[11px] text-zinc-400">USDT Coin / Binance Spot Pair</div>
              <button
                type="button"
                onClick={() => void openCoinSelector()}
                className="w-full flex items-center justify-between rounded-lg border border-zinc-700 bg-black px-3 py-2.5 text-left text-xs font-bold"
              >
                <span>{selectedPair || 'USDT / BTC'}</span>
                <span className="text-red-400">{apiSubmitted ? 'Select Coin' : 'Connect API'}</span>
              </button>
            </div>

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
                  placeholder="Type steps (e.g. 1, 2, 3, 100)"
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
                    const d = Number.parseFloat(analysisDaysInput.trim());
                    if (Number.isFinite(d) && d > 0) {
                      setAnalysisDays(d);
                      void syncConfigToTermux({ analysisDays: d });
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                >
                  Apply
                </button>
              </div>
              <p className="text-[10px] text-zinc-400">
                Chart lookback window only; bot runs continuously until STOP BOT.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">Minimum Profit Floor (Fee-Aware)</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setFloorMode('PCT')}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      floorMode === 'PCT' ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => setFloorMode('USD')}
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
              <span className="font-bold text-red-400">Active Spot Positions</span>
              <span className="font-mono text-zinc-300">
                USDT: ${liveSpotUsdt.toFixed(2)} • Qty: {liveAssetQty}
              </span>
            </div>
            {positions.length === 0 ? (
              <p className="text-xs text-zinc-400">No open positions (0).</p>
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
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-200">Binance Spot API</span>
              <span className={`text-xs font-black ${apiSubmitted ? 'text-emerald-400' : 'text-red-500'}`}>
                {apiSubmitted ? `✓ Connected (${maskedKey})` : '✕ Disconnected'}
              </span>
            </div>

            <div className="rounded-lg border border-amber-600/50 bg-amber-950/20 p-2 text-[11px] text-amber-300 font-semibold">
              Spot Trading Only • Keep Withdrawals OFF • Secrets Never Saved in Browser Storage
            </div>

            <input
              type="text"
              value={serverEndpoint}
              onChange={(e) => setServerEndpoint(e.target.value)}
              placeholder="http://127.0.0.1:8787"
              className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste Binance Spot API Key"
              className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
            />
            <input
              type="password"
              value={apiSecretInput}
              onChange={(e) => setApiSecretInput(e.target.value)}
              placeholder="Paste Binance Spot Secret Key"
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
        )}

        {activeTab === 'History' && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 space-y-2">
            <div className="text-xs font-bold text-red-400">Closed Trade History</div>
            {history.length === 0 ? (
              <p className="text-xs text-zinc-400">No closed trades yet ($0.00).</p>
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

      {pairModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md rounded-2xl border border-red-800/70 bg-zinc-950 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-red-400">SELECT BINANCE COIN</span>
              <span className="text-[11px] text-zinc-400">{candidatePair || selectedPair || 'None'}</span>
            </div>

            <input
              type="text"
              value={pairSearch}
              onChange={(e) => setPairSearch(e.target.value)}
              placeholder="Search coin (e.g. BTC, SOL, ETH, BNB)"
              className="w-full rounded-lg border border-zinc-700 bg-black px-3 py-2 text-xs text-white"
            />

            <div className="max-h-52 overflow-y-auto space-y-1">
              {loadingCoins ? (
                <div className="text-xs text-zinc-400 py-4 text-center">Loading live Binance coins...</div>
              ) : filteredCoins.length === 0 ? (
                <div className="text-xs text-zinc-400 py-4 text-center">No matching coins.</div>
              ) : (
                filteredCoins.map((item) => {
                  const picked = candidatePair === item.symbol;
                  return (
                    <button
                      key={item.symbol}
                      type="button"
                      onClick={() => setCandidatePair(item.symbol)}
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
                  setCandidatePair('');
                  setSelectedPair('');
                  setPairModalOpen(false);
                }}
                className="py-2.5 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (candidatePair) {
                    setSelectedPair(candidatePair);
                    void syncConfigToTermux({ pair: candidatePair });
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

      <nav className="fixed bottom-0 inset-x-0 border-t border-zinc-800 bg-zinc-950/95 grid grid-cols-4">
        {(['AI', 'Running', 'API', 'History'] as const).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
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
