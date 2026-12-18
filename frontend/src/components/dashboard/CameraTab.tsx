import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Focus,
  Loader2,
  Play,
  Square,
} from 'lucide-react'
import { CATEGORY_STYLES, WASTE_BY_KEY } from '../../data/wasteClasses'
import { predictImage, type PredictResponse } from '../../services/wasteApi'
import { createHistoryEntry, type HistoryEntry } from '../../types/dashboard'

interface Props {
  threshold: number
  topK: number
  apiOnline: boolean
  onRecordHistory: (entries: HistoryEntry[]) => void
}

interface NormalizedBox {
  x1: number
  y1: number
  x2: number
  y2: number
}

const DEFAULT_BOX: NormalizedBox = { x1: 0.22, y1: 0.14, x2: 0.78, y2: 0.86 }

const CATEGORY_PHOTO: Record<string, string> = {
  battery: '/samples/kategori/kategori-baterai.jpeg',
  cardboard: '/samples/kategori/kategori-kardus.jpeg',
  glass: '/samples/kategori/kategori-kaca.jpeg',
  metal: '/samples/kategori/kategori-logam.jpeg',
  organic: '/samples/kategori/kategori-organik.jpeg',
  paper: '/samples/kategori/kategori-kertas.jpeg',
  plastic: '/samples/kategori/kategori-plastik.jpeg',
  textile: '/samples/kategori/kategori-tekstil.jpeg',
  trash: '/samples/kategori/kategori-residu.jpeg',
}

function detectForegroundBox(
  video: HTMLVideoElement,
  analysisCanvas: HTMLCanvasElement
): NormalizedBox {
  const w = 160
  const h = 90
  analysisCanvas.width = w
  analysisCanvas.height = h
  const ctx = analysisCanvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return DEFAULT_BOX

  ctx.drawImage(video, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)

  const gray = new Float32Array(w * h)
  for (let i = 0, p = 0; i < gray.length; i += 1, p += 4) {
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
  }

  const cols = 20
  const rows = 15
  const cellW = w / cols
  const cellH = h / rows
  const grid = new Float32Array(cols * rows)

  for (let y = 1; y < h - 1; y += 1) {
    const rowOff = y * w
    for (let x = 1; x < w - 1; x += 1) {
      const gx =
        -gray[rowOff - w + x - 1] +
        gray[rowOff - w + x + 1] -
        2 * gray[rowOff + x - 1] +
        2 * gray[rowOff + x + 1] -
        gray[rowOff + w + x - 1] +
        gray[rowOff + w + x + 1]
      const gy =
        -gray[rowOff - w + x - 1] -
        2 * gray[rowOff - w + x] -
        gray[rowOff - w + x + 1] +
        gray[rowOff + w + x - 1] +
        2 * gray[rowOff + w + x] +
        gray[rowOff + w + x + 1]
      const mag = Math.abs(gx) + Math.abs(gy)
      if (mag > 110) {
        const cx = Math.min(cols - 1, Math.floor(x / cellW))
        const cy = Math.min(rows - 1, Math.floor(y / cellH))
        const dx = (cx + 0.5) / cols - 0.5
        const dy = (cy + 0.5) / rows - 0.5
        const centerWeight = Math.max(0.25, 1 - Math.hypot(dx, dy) * 1.1)
        grid[cy * cols + cx] += centerWeight
      }
    }
  }

  let maxEnergy = 0
  for (let i = 0; i < grid.length; i += 1) {
    if (grid[i] > maxEnergy) maxEnergy = grid[i]
  }
  if (maxEnergy < 4) return DEFAULT_BOX

  const activeThreshold = maxEnergy * 0.34
  let minC = cols
  let maxC = -1
  let minR = rows
  let maxR = -1
  let activeCount = 0

  for (let r = 1; r < rows - 1; r += 1) {
    for (let c = 1; c < cols - 1; c += 1) {
      if (grid[r * cols + c] >= activeThreshold) {
        if (c < minC) minC = c
        if (c > maxC) maxC = c
        if (r < minR) minR = r
        if (r > maxR) maxR = r
        activeCount += 1
      }
    }
  }

  if (activeCount < 4 || maxC <= minC || maxR <= minR) return DEFAULT_BOX

  const padX = 0.04
  const padY = 0.05
  const x1 = Math.max(0.05, minC / cols - padX)
  const y1 = Math.max(0.06, minR / rows - padY)
  const x2 = Math.min(0.95, (maxC + 1) / cols + padX)
  const y2 = Math.min(0.94, (maxR + 1) / rows + padY)

  const area = (x2 - x1) * (y2 - y1)
  if (area < 0.06 || area > 0.82) return DEFAULT_BOX
  return { x1, y1, x2, y2 }
}

function smoothBox(prev: NormalizedBox, next: NormalizedBox, alpha = 0.32): NormalizedBox {
  return {
    x1: prev.x1 + (next.x1 - prev.x1) * alpha,
    y1: prev.y1 + (next.y1 - prev.y1) * alpha,
    x2: prev.x2 + (next.x2 - prev.x2) * alpha,
    y2: prev.y2 + (next.y2 - prev.y2) * alpha,
  }
}

export function CameraTab({ threshold, topK, apiOnline, onRecordHistory }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const analysisCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const busyRef = useRef(false)
  const lastLoggedClassRef = useRef<string | null>(null)
  const boxRef = useRef<NormalizedBox>(DEFAULT_BOX)

  const [cameraActive, setCameraActive] = useState(false)
  const [autoScan, setAutoScan] = useState(false)
  const [cropToBox, setCropToBox] = useState(true)
  const [bbox, setBbox] = useState<NormalizedBox>(DEFAULT_BOX)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictResponse | null>(null)

  const stopCamera = useCallback(() => {
    setAutoScan(false)
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
    lastLoggedClassRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  useEffect(() => {
    if (!cameraActive) return
    const id = window.setInterval(() => {
      const video = videoRef.current
      const analysisCanvas = analysisCanvasRef.current
      if (!video || !analysisCanvas || video.videoWidth === 0) return
      const detected = detectForegroundBox(video, analysisCanvas)
      const smoothed = smoothBox(boxRef.current, detected)
      boxRef.current = smoothed
      setBbox(smoothed)
    }, 125)
    return () => window.clearInterval(id)
  }, [cameraActive])

  const startCamera = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini belum mendukung akses kamera.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      boxRef.current = DEFAULT_BOX
      setBbox(DEFAULT_BOX)
      setCameraActive(true)
    } catch {
      setError('Kamera tidak dapat dibuka. Pastikan izin kamera aktif dan tidak sedang dipakai aplikasi lain.')
    }
  }

  const captureAndPredict = useCallback(
    async (isAuto: boolean) => {
      const video = videoRef.current
      const canvas = captureCanvasRef.current
      if (!video || !canvas || !cameraActive || !apiOnline || busyRef.current) return
      if (video.videoWidth === 0 || video.videoHeight === 0) return

      busyRef.current = true
      if (!isAuto) setLoading(true)
      setError(null)

      try {
        const vw = video.videoWidth
        const vh = video.videoHeight
        const activeBox = boxRef.current
        const sx = cropToBox ? Math.round(vw * activeBox.x1) : 0
        const sy = cropToBox ? Math.round(vh * activeBox.y1) : 0
        const sw = cropToBox ? Math.max(32, Math.round(vw * (activeBox.x2 - activeBox.x1))) : vw
        const sh = cropToBox ? Math.max(32, Math.round(vh * (activeBox.y2 - activeBox.y1))) : vh

        canvas.width = sw
        canvas.height = sh
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh)

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
        )
        if (!blob) return

        const response = await predictImage(
          blob,
          isAuto ? 'kamera_live.jpg' : 'kamera_foto.jpg',
          topK
        )
        setResult(response)

        const valid = response.confidence > threshold
        if (!isAuto) {
          onRecordHistory([
            createHistoryEntry({
              source: 'camera',
              filename: 'kamera_foto.jpg',
              predictedClass: response.predicted_class,
              confidence: response.confidence,
              threshold,
              inferenceMs: response.inference_ms,
            }),
          ])
        } else if (valid && response.predicted_class !== lastLoggedClassRef.current) {
          lastLoggedClassRef.current = response.predicted_class
          onRecordHistory([
            createHistoryEntry({
              source: 'camera',
              filename: 'kamera_live.jpg',
              predictedClass: response.predicted_class,
              confidence: response.confidence,
              threshold,
              inferenceMs: response.inference_ms,
            }),
          ])
        } else if (!valid) {
          lastLoggedClassRef.current = null
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal menganalisis tangkapan kamera.')
        if (isAuto) setAutoScan(false)
      } finally {
        busyRef.current = false
        if (!isAuto) setLoading(false)
      }
    },
    [apiOnline, cameraActive, cropToBox, onRecordHistory, threshold, topK]
  )

  useEffect(() => {
    if (!cameraActive || !autoScan) return
    const firstId = window.setTimeout(() => {
      void captureAndPredict(true)
    }, 150)
    const id = window.setInterval(() => {
      void captureAndPredict(true)
    }, 1200)
    return () => {
      window.clearTimeout(firstId)
      window.clearInterval(id)
    }
  }, [autoScan, cameraActive, captureAndPredict])

  const meta = result ? WASTE_BY_KEY[result.predicted_class] : undefined
  const cat = meta ? CATEGORY_STYLES[meta.category] : undefined
  const isValid = result ? result.confidence > threshold : false
  const boxColor = result ? (isValid ? '#10B981' : '#F59E0B') : '#14B8A6'
  const refPhoto = result ? CATEGORY_PHOTO[result.predicted_class] : undefined
  const boxLabel = result
    ? `${meta?.label ?? result.predicted_class} · ${(result.confidence * 100).toFixed(0)}%`
    : 'Arahkan objek'

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Cinema-grade Camera Stage */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Pemindaian Kamera Langsung</h2>
              <p className="text-xs text-[#64748B]">
                Arahkan sampah ke kamera — foto tidak disimpan di perangkat maupun server
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCropToBox((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                cropToBox
                  ? 'border-[#0D9488]/40 bg-[#ECFEFF] text-[#0F766E]'
                  : 'border-slate-200 bg-[#F6F5F1] text-[#64748B]'
              }`}
            >
              <Focus size={13} /> Fokus Objek: {cropToBox ? 'Aktif' : 'Penuh'}
            </button>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#0F172A]">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            <canvas ref={captureCanvasRef} className="hidden" />
            <canvas ref={analysisCanvasRef} className="hidden" />

            {!cameraActive && (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center text-slate-300">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-[#2DD4BF]">
                  <Camera size={28} />
                </div>
                <p className="mt-4 text-base font-bold text-white">Kamera Siap Digunakan</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
                  Nyalakan kamera untuk memindai sampah secara langsung dengan kotak pelacak otomatis.
                </p>
              </div>
            )}

            {/* Dynamic YOLO-Style Bounding Box */}
            {cameraActive && (
              <div
                className="pointer-events-none absolute transition-all duration-150 ease-out"
                style={{
                  left: `${bbox.x1 * 100}%`,
                  top: `${bbox.y1 * 100}%`,
                  width: `${(bbox.x2 - bbox.x1) * 100}%`,
                  height: `${(bbox.y2 - bbox.y1) * 100}%`,
                }}
              >
                <div
                  className="h-full w-full rounded-xl border-2"
                  style={{
                    borderColor: boxColor,
                    boxShadow: cropToBox ? '0 0 0 9999px rgba(15, 23, 42, 0.22)' : 'none',
                  }}
                />
                <span
                  className="absolute -left-[2px] -top-[2px] h-5 w-5 rounded-tl-xl border-l-4 border-t-4"
                  style={{ borderColor: boxColor }}
                />
                <span
                  className="absolute -right-[2px] -top-[2px] h-5 w-5 rounded-tr-xl border-r-4 border-t-4"
                  style={{ borderColor: boxColor }}
                />
                <span
                  className="absolute -bottom-[2px] -left-[2px] h-5 w-5 rounded-bl-xl border-b-4 border-l-4"
                  style={{ borderColor: boxColor }}
                />
                <span
                  className="absolute -bottom-[2px] -right-[2px] h-5 w-5 rounded-br-xl border-b-4 border-r-4"
                  style={{ borderColor: boxColor }}
                />

                <div
                  className="absolute -top-8 left-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold text-white shadow-md"
                  style={{ backgroundColor: boxColor }}
                >
                  {result ? isValid ? <CheckCircle2 size={13} /> : <AlertCircle size={13} /> : null}
                  <span>{boxLabel}</span>
                </div>
              </div>
            )}

            {cameraActive && result && (
              <div className="pointer-events-none absolute right-3 top-3">
                <span className="mono rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  {result.inference_ms.toFixed(0)} ms
                </span>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Controls */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {!cameraActive ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(13,148,136,0.8)] transition hover:bg-[#0F766E]"
              >
                <Camera size={16} /> Nyalakan Kamera
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!apiOnline || loading}
                  onClick={() => void captureAndPredict(false)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0F766E] disabled:opacity-50"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                  Ambil Foto
                </button>
                <button
                  type="button"
                  disabled={!apiOnline}
                  onClick={() => setAutoScan((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                    autoScan
                      ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-slate-200 bg-[#F6F5F1] text-[#0F172A] hover:bg-slate-100'
                  }`}
                >
                  {autoScan ? <Square size={14} /> : <Play size={14} />}
                  {autoScan ? 'Berhenti Pindai' : 'Pindai Otomatis'}
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <CameraOff size={15} /> Matikan
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Clean Result Card */}
      <div className="lg:col-span-5">
        <div className="flex h-full flex-col rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          <h3 className="text-base font-bold text-[#0F172A]">Hasil Pemindaian</h3>
          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
              <p className="text-sm font-bold text-[#475569]">Belum ada objek yang dipindai</p>
              <p className="mt-1.5 max-w-xs text-xs leading-5 text-[#64748B]">
                Tekan <strong>Ambil Foto</strong> atau aktifkan <strong>Pindai Otomatis</strong> setelah kamera menyala.
              </p>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-[#F6F5F1]/70 p-4">
                {refPhoto && (
                  <img
                    src={refPhoto}
                    alt={meta?.label ?? result.predicted_class}
                    className="h-16 w-16 shrink-0 rounded-2xl border border-white object-cover shadow-sm"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="truncate text-2xl font-extrabold text-[#0F172A]">
                      {meta?.label ?? result.predicted_class}
                    </div>
                    <div className="mono text-xl font-extrabold text-[#0D9488]">
                      {(result.confidence * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {cat && (
                      <span
                        className="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          background: cat.badgeBg,
                          color: cat.badgeText,
                          borderColor: cat.badgeBorder,
                        }}
                      >
                        {cat.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {meta && cat && (
                <div
                  className="rounded-2xl border p-4 text-xs leading-5"
                  style={{ background: cat.softBg, borderColor: cat.badgeBorder }}
                >
                  <div className="font-extrabold uppercase tracking-wider" style={{ color: cat.badgeText }}>
                    Panduan Pemilahan
                  </div>
                  <p className="mt-1 font-medium text-[#0F172A]">{meta.guidance}</p>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#475569]">Perbandingan Keyakinan</div>
                {result.top_k.map((item, idx) => {
                  const pct = Math.min(100, Math.max(0, item.confidence * 100))
                  return (
                    <div key={item.class} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">
                          {WASTE_BY_KEY[item.class]?.label ?? item.class}
                        </span>
                        <span className="mono text-[#475569]">{pct.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEBE6]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: idx === 0 ? '#0D9488' : '#94A3B8',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
