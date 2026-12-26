import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { Box, Layers, Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import { generateWorkshopBlueprint } from '../services/aiAssistantService';
import type { LanguageCode, WorkshopLayer, WorkshopModel } from '../types';

interface ArcherWorkshopPanelProps {
  language: LanguageCode;
}

const COLOR_MAP: Record<
  WorkshopLayer['color'],
  { top: string; left: string; right: string; stroke: string; glow: string; dot: string }
> = {
  cyan: {
    top: 'rgba(34,211,238,0.28)',
    left: 'rgba(8,145,178,0.42)',
    right: 'rgba(6,182,212,0.25)',
    stroke: '#67e8f9',
    glow: 'rgba(34,211,238,0.55)',
    dot: 'bg-cyan-400',
  },
  sky: {
    top: 'rgba(56,189,248,0.28)',
    left: 'rgba(2,132,199,0.42)',
    right: 'rgba(14,165,233,0.24)',
    stroke: '#7dd3fc',
    glow: 'rgba(56,189,248,0.5)',
    dot: 'bg-sky-400',
  },
  emerald: {
    top: 'rgba(52,211,153,0.28)',
    left: 'rgba(5,150,105,0.42)',
    right: 'rgba(16,185,129,0.24)',
    stroke: '#6ee7b7',
    glow: 'rgba(16,185,129,0.5)',
    dot: 'bg-emerald-400',
  },
  amber: {
    top: 'rgba(251,191,36,0.28)',
    left: 'rgba(217,119,6,0.42)',
    right: 'rgba(245,158,11,0.24)',
    stroke: '#fcd34d',
    glow: 'rgba(245,158,11,0.5)',
    dot: 'bg-amber-400',
  },
  violet: {
    top: 'rgba(167,139,250,0.28)',
    left: 'rgba(109,40,217,0.42)',
    right: 'rgba(139,92,246,0.24)',
    stroke: '#c4b5fd',
    glow: 'rgba(139,92,246,0.5)',
    dot: 'bg-violet-400',
  },
  rose: {
    top: 'rgba(251,113,133,0.26)',
    left: 'rgba(190,18,60,0.4)',
    right: 'rgba(244,63,94,0.22)',
    stroke: '#fda4af',
    glow: 'rgba(244,63,94,0.45)',
    dot: 'bg-rose-400',
  },
};

const PRESET_MODELS: WorkshopModel[] = [
  {
    id: 'archer-neural-core',
    title: 'Archer Neural Chip',
    subtitle: 'Exploded Assembly · 5 Layers',
    summary: 'Layered architecture of a holographic voice & vision AI core.',
    layers: [
      { id: '01', label: 'Optics Array', role: 'Vision & Gaze Input', shape: 'pyramid', color: 'cyan', width: 120, depth: 120, thickness: 22, accentNote: 'Real-time frame sampling & OCR' },
      { id: '02', label: 'Voice Matrix', role: '16kHz Audio Pipeline', shape: 'ring', color: 'sky', width: 175, depth: 175, thickness: 12, accentNote: 'Echo-cancelled duplex PCM stream' },
      { id: '03', label: 'Logic Plane', role: 'Gemini Tool Routing', shape: 'grid', color: 'violet', width: 195, depth: 175, thickness: 14, accentNote: 'Multi-step autonomous planning' },
      { id: '04', label: 'Memory Bus', role: 'Firestore & Context', shape: 'core', color: 'amber', width: 165, depth: 165, thickness: 16, accentNote: 'Contacts, tasks, notes & recall' },
      { id: '05', label: 'Thermal Base', role: 'Device Bridge Layer', shape: 'slab', color: 'emerald', width: 215, depth: 190, thickness: 14, accentNote: 'Android calling & accessibility hooks' },
    ],
  },
  {
    id: 'arc-reactor',
    title: 'Arc Reactor Core',
    subtitle: 'Energy Containment · 5 Layers',
    summary: 'Concentric magnetic coil stack for a high-output energy core.',
    layers: [
      { id: '01', label: 'Emitter Crown', role: 'Output Lens Ring', shape: 'ring', color: 'cyan', width: 150, depth: 150, thickness: 14 },
      { id: '02', label: 'Plasma Core', role: 'Primary Energy Cell', shape: 'core', color: 'sky', width: 135, depth: 135, thickness: 20 },
      { id: '03', label: 'Copper Coil', role: 'Flux Stabilization', shape: 'ring', color: 'amber', width: 195, depth: 195, thickness: 14 },
      { id: '04', label: 'Containment Grid', role: 'Heat Dissipation', shape: 'grid', color: 'violet', width: 190, depth: 190, thickness: 12 },
      { id: '05', label: 'Housing Plate', role: 'Chassis Mount', shape: 'frame', color: 'emerald', width: 210, depth: 210, thickness: 16 },
    ],
  },
  {
    id: 'cloud-microservices',
    title: 'Cloud Microservices',
    subtitle: 'System Stack · 4 Layers',
    summary: 'Edge gateway, API services, realtime bus, and persistent datastore.',
    layers: [
      { id: '01', label: 'Edge Gateway', role: 'TLS & Routing', shape: 'frame', color: 'cyan', width: 195, depth: 165, thickness: 12 },
      { id: '02', label: 'API Mesh', role: 'Stateless Workers', shape: 'grid', color: 'sky', width: 185, depth: 160, thickness: 14 },
      { id: '03', label: 'Event Stream', role: 'WebSocket Live Bus', shape: 'ring', color: 'amber', width: 170, depth: 170, thickness: 14 },
      { id: '04', label: 'Data Cluster', role: 'Distributed Storage', shape: 'slab', color: 'emerald', width: 210, depth: 180, thickness: 18 },
    ],
  },
  {
    id: 'voice-sequence',
    title: 'AI Voice Flow',
    subtitle: 'Realtime Sequence · 5 Layers',
    summary: 'End-to-end streaming loop from microphone capture to spoken audio.',
    layers: [
      { id: '01', label: 'Mic Capture', role: 'PCM 16kHz Stream', shape: 'slab', color: 'emerald', width: 165, depth: 145, thickness: 11 },
      { id: '02', label: 'WS Transport', role: 'Low-Latency Bridge', shape: 'ring', color: 'cyan', width: 185, depth: 185, thickness: 11 },
      { id: '03', label: 'Live Model', role: 'Gemini Audio Reasoning', shape: 'core', color: 'violet', width: 155, depth: 155, thickness: 18 },
      { id: '04', label: 'Tool Calls', role: 'App & Screen Actions', shape: 'grid', color: 'amber', width: 195, depth: 165, thickness: 12 },
      { id: '05', label: 'Audio Playback', role: 'PCM 24kHz Output', shape: 'pyramid', color: 'sky', width: 155, depth: 155, thickness: 18 },
    ],
  },
];

const QUICK_PROMPTS = [
  { bn: 'রোবট ব্লুপ্রিন্ট', en: 'Explode a 3D humanoid robot blueprint' },
  { bn: 'আর্ক রিঅ্যাক্টর', en: 'Assemble a 3D Mark-85 Arc Reactor core' },
  { bn: 'ক্লাউড আর্কিটেকচার', en: 'Diagram a cloud microservices architecture' },
  { bn: 'AI ভয়েস ফ্লো', en: 'Map a real-time AI voice sequence flow' },
];

function projectIso(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  cx: number,
  cy: number,
): [number, number] {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = x * cosY - z * sinY;
  const rz = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const ry = y * cosP - rz * sinP;
  return [cx + rx, cy - ry];
}

export function ArcherWorkshopPanel({ language }: ArcherWorkshopPanelProps) {
  const [activeModel, setActiveModel] = useState<WorkshopModel>(PRESET_MODELS[0]);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(PRESET_MODELS[0].layers[0].id);
  const [explode, setExplode] = useState<number>(36);
  const [rotation, setRotation] = useState<{ yaw: number; pitch: number }>({
    yaw: 0.72,
    pitch: 0.56,
  });
  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; yaw: number; pitch: number }>({
    active: false,
    x: 0,
    y: 0,
    yaw: 0.72,
    pitch: 0.56,
  });

  useEffect(() => {
    setSelectedLayerId(activeModel.layers[0]?.id || '');
  }, [activeModel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let startTime = performance.now();

    const drawBox = (
      cx: number,
      cy: number,
      yOffset: number,
      hw: number,
      hd: number,
      th: number,
      yaw: number,
      pitch: number,
      palette: (typeof COLOR_MAP)['cyan'],
      isSelected: boolean,
      shape: WorkshopLayer['shape'],
    ) => {
      const p = (x: number, y: number, z: number) => projectIso(x, y + yOffset, z, yaw, pitch, cx, cy);

      if (shape === 'pyramid') {
        const apex = p(0, th * 1.45, 0);
        const b0 = p(-hw * 0.6, 0, -hd * 0.6);
        const b1 = p(hw * 0.6, 0, -hd * 0.6);
        const b2 = p(hw * 0.6, 0, hd * 0.6);
        const b3 = p(-hw * 0.6, 0, hd * 0.6);

        const faces = [
          [b0, b1, apex],
          [b1, b2, apex],
          [b2, b3, apex],
          [b3, b0, apex],
        ];
        ctx.save();
        if (isSelected) {
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 18;
        }
        faces.forEach((f, idx) => {
          ctx.beginPath();
          ctx.moveTo(f[0][0], f[0][1]);
          ctx.lineTo(f[1][0], f[1][1]);
          ctx.lineTo(f[2][0], f[2][1]);
          ctx.closePath();
          ctx.fillStyle = idx % 2 === 0 ? palette.left : palette.right;
          ctx.fill();
          ctx.strokeStyle = palette.stroke;
          ctx.lineWidth = isSelected ? 1.8 : 1.1;
          ctx.stroke();
        });
        ctx.restore();
        return;
      }

      if (shape === 'ring') {
        const steps = 28;
        const rx = hw * 0.85;
        const rz = hd * 0.85;
        ctx.save();
        if (isSelected) {
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 18;
        }
        for (const ringScale of [1, 0.66]) {
          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const ang = (i / steps) * Math.PI * 2;
            const pt = p(Math.cos(ang) * rx * ringScale, th * 0.5, Math.sin(ang) * rz * ringScale);
            if (i === 0) ctx.moveTo(pt[0], pt[1]);
            else ctx.lineTo(pt[0], pt[1]);
          }
          ctx.strokeStyle = palette.stroke;
          ctx.lineWidth = ringScale === 1 ? (isSelected ? 2.1 : 1.4) : 1.05;
          ctx.stroke();
          if (ringScale === 1) {
            ctx.fillStyle = palette.top;
            ctx.fill();
          }
        }
        for (let i = 0; i < 4; i += 1) {
          const ang = (i / 4) * Math.PI * 2 + 0.4;
          const a = p(Math.cos(ang) * rx * 0.66, th * 0.5, Math.sin(ang) * rz * 0.66);
          const b = p(Math.cos(ang) * rx, th * 0.5, Math.sin(ang) * rz);
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.strokeStyle = palette.stroke;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      const t0 = p(-hw, th, -hd);
      const t1 = p(hw, th, -hd);
      const t2 = p(hw, th, hd);
      const t3 = p(-hw, th, hd);
      const b0 = p(-hw, 0, -hd);
      const b1 = p(hw, 0, -hd);
      const b2 = p(hw, 0, hd);
      const b3 = p(-hw, 0, hd);

      const poly = (pts: [number, number][], fill: string, lw = 1.1) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = palette.stroke;
        ctx.lineWidth = isSelected ? lw + 0.7 : lw;
        ctx.stroke();
      };

      ctx.save();
      if (isSelected) {
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = 18;
      }

      poly([b0, b1, t1, t0], palette.left, 0.9);
      poly([b1, b2, t2, t1], palette.right, 1.0);
      poly([b2, b3, t3, t2], palette.left, 1.1);
      poly([b3, b0, t0, t3], palette.right, 1.0);
      poly([t0, t1, t2, t3], palette.top, 1.25);

      if (shape === 'grid') {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = palette.stroke;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 0.75;
        for (let k = -0.5; k <= 0.5; k += 0.5) {
          const ga = p(-hw, th + 0.5, hd * k);
          const gb = p(hw, th + 0.5, hd * k);
          ctx.beginPath();
          ctx.moveTo(ga[0], ga[1]);
          ctx.lineTo(gb[0], gb[1]);
          ctx.stroke();
          const gc = p(hw * k, th + 0.5, -hd);
          const gd = p(hw * k, th + 0.5, hd);
          ctx.beginPath();
          ctx.moveTo(gc[0], gc[1]);
          ctx.lineTo(gd[0], gd[1]);
          ctx.stroke();
        }
      } else if (shape === 'core') {
        const iw = hw * 0.44;
        const id = hd * 0.44;
        poly(
          [p(-iw, th + 6, -id), p(iw, th + 6, -id), p(iw, th + 6, id), p(-iw, th + 6, id)],
          palette.stroke,
          1.2,
        );
      } else if (shape === 'frame') {
        const iw = hw * 0.65;
        const id = hd * 0.65;
        poly(
          [p(-iw, th + 1, -id), p(iw, th + 1, -id), p(iw, th + 1, id), p(-iw, th + 1, id)],
          'rgba(2,8,20,0.85)',
          1.1,
        );
      }

      ctx.restore();
    };

    const render = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Subtle HUD backdrop grid
      ctx.strokeStyle = 'rgba(34,211,238,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < rect.width; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, rect.height);
        ctx.stroke();
      }
      for (let y = 0; y < rect.height; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(rect.width, y);
        ctx.stroke();
      }

      const cx = rect.width * 0.5;
      const cy = rect.height * 0.53;
      const scale = Math.min(rect.width / 300, rect.height / 245, 1.08) * 0.62;
      const count = activeModel.layers.length;
      const stepY = explode * 0.95;
      const totalH = (count - 1) * stepY;
      const autoYaw = dragRef.current.active ? rotation.yaw : rotation.yaw + Math.sin(elapsed * 0.35) * 0.14;

      // Vertical spine guide line
      const topPt = projectIso(0, totalH * 0.5 + 24, 0, autoYaw, rotation.pitch, cx, cy);
      const botPt = projectIso(0, -totalH * 0.5 - 12, 0, autoYaw, rotation.pitch, cx, cy);
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(34,211,238,0.28)';
      ctx.beginPath();
      ctx.moveTo(topPt[0], topPt[1]);
      ctx.lineTo(botPt[0], botPt[1]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw from bottom to top so painter's order is correct
      for (let i = count - 1; i >= 0; i -= 1) {
        const layer = activeModel.layers[i];
        const yOffset = totalH * 0.5 - i * stepY + Math.sin(elapsed * 1.1 + i * 0.6) * 1.8;
        const pal = COLOR_MAP[layer.color] || COLOR_MAP.cyan;
        const isSel = layer.id === selectedLayerId;

        drawBox(
          cx,
          cy,
          yOffset,
          layer.width * 0.5 * scale,
          layer.depth * 0.5 * scale,
          layer.thickness * scale,
          autoYaw,
          rotation.pitch,
          pal,
          isSel,
          layer.shape,
        );

        // Layer index callout line on right edge
        const edgePt = projectIso(layer.width * 0.52 * scale, yOffset + 4, 0, autoYaw, rotation.pitch, cx, cy);
        ctx.fillStyle = isSel ? pal.stroke : 'rgba(148,163,184,0.85)';
        ctx.font = isSel ? '600 10px "JetBrains Mono", monospace' : '500 9px "JetBrains Mono", monospace';
        ctx.fillText(layer.id, Math.min(rect.width - 20, edgePt[0] + 6), edgePt[1] + 3);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [activeModel, explode, rotation, selectedLayerId]);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      yaw: rotation.yaw,
      pitch: rotation.pitch,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRotation({
      yaw: dragRef.current.yaw + dx * 0.012,
      pitch: Math.max(0.2, Math.min(1.15, dragRef.current.pitch + dy * 0.008)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const runBuildPrompt = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const built = await generateWorkshopBlueprint({ prompt: trimmed, language });
      setActiveModel(built);
      setPromptInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to construct diagram.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runBuildPrompt(promptInput);
  };

  const selectedLayer =
    activeModel.layers.find((l) => l.id === selectedLayerId) || activeModel.layers[0];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
        {/* Interactive Isometric 3D Canvas */}
        <div className="md:col-span-7 relative rounded-xl border border-cyan-500/25 bg-[#020A16] overflow-hidden min-h-[215px]">
          <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-cyan-200 truncate">{activeModel.title}</p>
              <p className="text-[10px] text-slate-400 truncate">{activeModel.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setRotation({ yaw: 0.72, pitch: 0.56 });
                setExplode(36);
              }}
              aria-label="Reset 3D view"
              className="pointer-events-auto h-7 w-7 rounded-lg border border-cyan-500/30 bg-[#051224]/85 text-cyan-300 hover:bg-cyan-500/15 flex items-center justify-center shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-[220px] block cursor-grab active:cursor-grabbing touch-none"
          />

          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-3 z-10">
            <span className="flex items-center gap-1.5 text-[10px] text-slate-400 whitespace-nowrap">
              <Layers className="w-3 h-3 text-cyan-400" />
              {language === 'bn' ? 'স্তর বিস্তার' : 'Explode'}
            </span>
            <input
              type="range"
              min={16}
              max={54}
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              aria-label="Explode layer spacing"
              className="flex-1 accent-cyan-400 h-1 cursor-pointer"
            />
            <span className="text-[10px] font-mono tabular-nums text-cyan-300 shrink-0">
              {explode}px
            </span>
          </div>
        </div>

        {/* Layer Inspector + Quick Blueprints */}
        <div className="md:col-span-5 flex flex-col justify-between gap-2.5">
          <div>
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-cyan-300" />
              {language === 'bn' ? '৩ডি মডেল ও ডায়াগ্রাম' : 'Build 3D Models & Diagrams'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
              {activeModel.summary}
            </p>

            <div className="mt-2.5 space-y-1 max-h-[120px] overflow-y-auto pr-1">
              {activeModel.layers.map((layer) => {
                const pal = COLOR_MAP[layer.color] || COLOR_MAP.cyan;
                const active = layer.id === selectedLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setSelectedLayerId(layer.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'border-cyan-400/65 bg-cyan-500/15 text-white'
                        : 'border-white/5 bg-white/[0.03] text-slate-300 hover:border-cyan-500/35'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pal.dot}`} />
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">{layer.id}</span>
                      <span className="truncate font-medium">{layer.label}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 truncate max-w-[90px] hidden sm:inline">
                      {layer.role}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedLayer?.accentNote && (
              <p className="mt-2 text-[10px] text-cyan-200/90 leading-snug">
                {selectedLayer.label}: {selectedLayer.accentNote}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {PRESET_MODELS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setActiveModel(preset)}
                className={`px-2 py-1 rounded-md border text-[10px] font-medium transition-colors whitespace-nowrap ${
                  activeModel.id === preset.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-cyan-500/20 bg-white/[0.03] text-slate-300 hover:border-cyan-400/50'
                }`}
              >
                {preset.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom 3D Blueprint Prompt */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={promptInput}
            maxLength={320}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder={
              language === 'bn'
                ? 'কীসের ৩ডি ডায়াগ্রাম চান লিখুন (যেমন: স্মার্ট ড্রোন, সোলার সিস্টেম)...'
                : 'Describe a 3D diagram to build (e.g., drone, solar stack)...'
            }
            className="w-full min-h-[38px] pl-8 pr-3 rounded-xl border border-cyan-500/30 bg-[#020A16] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-400"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !promptInput.trim()}
          className="min-h-[38px] px-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#020A16] text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>{language === 'bn' ? 'তৈরি' : 'Build'}</span>
        </button>
      </form>

      {!promptInput && !loading && (
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp.en}
              type="button"
              onClick={() => void runBuildPrompt(language === 'bn' ? qp.en : qp.en)}
              className="text-[10px] text-cyan-300/85 hover:text-cyan-100 underline decoration-cyan-500/40 underline-offset-2 whitespace-nowrap"
            >
              {language === 'bn' ? qp.bn : qp.en}
            </button>
          ))}
        </div>
      )}

      {errorMsg && <p className="text-[11px] text-rose-400">{errorMsg}</p>}
    </div>
  );
}
