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
import * as cocoSsd from '@tensorflow-models/coco-ssd'
import '@tensorflow/tfjs'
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

function smoothBox(prev: NormalizedBox, next: NormalizedBox, alpha = 0.45): NormalizedBox {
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
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<cocoSsd.ObjectDetection | null>(null)
  const busyRef = useRef(false)
  const lastLoggedClassRef = useRef<string | null>(null)
  const boxRef = useRef<NormalizedBox>(DEFAULT_BOX)

  const [cameraActive, setCameraActive] = useState(false)
  const [autoScan, setAutoScan] = useState(false)
  const [cropToBox, setCropToBox] = useState(true)
  const [bbox, setBbox] = useState<NormalizedBox>(DEFAULT_BOX)
  const [loading, setLoading] = useState(false)
  const [detectorReady, setDetectorReady] = useState(false)
  const [objectStatus, setObjectStatus] = useState<'idle' | 'no-object' | 'person-only' | 'object-detected'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictResponse | null>(null)

  // Muat model filter objek (COCO-SSD) sekali saat halaman dibuka
  useEffect(() => {
    let active = true
    cocoSsd
      .load({ base: 'lite_mobilenet_v2' })
      .then((model) => {
        if (!active) return
        detectorRef.current = model
        setDetectorReady(true)
      })
      .catch(() => {
        if (!active) return
        setDetectorReady(false)
      })
    return () => {
      active = false
    }
  }, [])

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
    setObjectStatus('idle')
    setResult(null)
    lastLoggedClassRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  // Pelacak kotak real-time hanya menggunakan COCO-SSD (mengikuti objek, abaikan manusia & background)
  useEffect(() => {
    if (!cameraActive || !detectorReady) return
    let tracking = false

    const id = window.setInterval(async () => {
      const video = videoRef.current
      const detector = detectorRef.current
      if (!video || !detector || video.videoWidth === 0 || tracking) return

      tracking = true
      try {
        const predictions = await detector.detect(video)
        const nonPersonObjects = predictions.filter(
          (p) => p.class !== 'person' && p.score >= 0.45
        )
        const hasPerson = predictions.some((p) => p.class === 'person' && p.score >= 0.45)

        if (nonPersonObjects.length === 0) {
          setObjectStatus(hasPerson ? 'person-only' : 'no-object')
          return
        }

        // Ambil objek non-manusia terbesar
        const best = nonPersonObjects.sort(
          (a, b) => b.bbox[2] * b.bbox[3] - a.bbox[2] * a.bbox[3]
        )[0]
        const vw = video.videoWidth
        const vh = video.videoHeight
        const [bx, by, bw, bh] = best.bbox

        const nextBox: NormalizedBox = {
          x1: Math.max(0.02, bx / vw),
          y1: Math.max(0.02, by / vh),
          x2: Math.min(0.98, (bx + bw) / vw),
          y2: Math.min(0.98, (by + bh) / vh),
        }

        const smoothed = smoothBox(boxRef.current, nextBox, 0.45)
        boxRef.current = smoothed
        setBbox(smoothed)
        setObjectStatus('object-detected')
      } finally {
        tracking = false
      }
    }, 250)

    return () => window.clearInterval(id)
  }, [cameraActive, detectorReady])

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
        // 1. Cek keberadaan objek menggunakan COCO-SSD (abaikan manusia & background)
        let targetBox = boxRef.current
        if (detectorRef.current) {
          const predictions = await detectorRef.current.detect(video)
          const nonPersonObjects = predictions.filter(
            (p) => p.class !== 'person' && p.score >= 0.45
          )
          const hasPerson = predictions.some((p) => p.class === 'person' && p.score >= 0.45)

          if (nonPersonObjects.length === 0) {
            setObjectStatus(hasPerson ? 'person-only' : 'no-object')
            setResult(null)
            lastLoggedClassRef.current = null
            return
          }

          // Gunakan objek non-manusia terbesar sebagai fokus kotak
          const best = nonPersonObjects.sort(
            (a, b) => b.bbox[2] * b.bbox[3] - a.bbox[2] * a.bbox[3]
          )[0]
          const vw = video.videoWidth
          const vh = video.videoHeight
          const [bx, by, bw, bh] = best.bbox
          targetBox = {
            x1: Math.max(0.02, bx / vw),
            y1: Math.max(0.02, by / vh),
            x2: Math.min(0.98, (bx + bw) / vw),
            y2: Math.min(0.98, (by + bh) / vh),
          }
          boxRef.current = targetBox
          setBbox(targetBox)
          setObjectStatus('object-detected')
        }

        // 2. Potong frame sesuai area objek lalu kirim ke API sampah
        const vw = video.videoWidth
        const vh = video.videoHeight
        const sx = cropToBox ? Math.round(vw * targetBox.x1) : 0
        const sy = cropToBox ? Math.round(vh * targetBox.y1) : 0
        const sw = cropToBox ? Math.max(32, Math.round(vw * (targetBox.x2 - targetBox.x1))) : vw
        const sh = cropToBox ? Math.max(32, Math.round(vh * (targetBox.y2 - targetBox.y1))) : vh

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
  const boxColor = result
    ? isValid
      ? '#10B981'
      : '#F59E0B'
    : '#14B8A6'
  const refPhoto = result ? CATEGORY_PHOTO[result.predicted_class] : undefined
  const boxLabel = result
    ? `${meta?.label ?? result.predicted_class} · ${(result.confidence * 100).toFixed(0)}%`
    : 'Objek terdeteksi'

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Cinema-grade Camera Stage */}
      <div className="lg:col-span-7">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Pemindaian Kamera Langsung</h2>
              <p className="text-xs text-[#64748B]">
                Hanya mendeteksi objek sampah — wajah dan latar belakang otomatis diabaikan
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

            {/* Status kecil di atas saat belum ada objek / hanya wajah */}
            {cameraActive && objectStatus !== 'object-detected' && (
              <div className="pointer-events-none absolute left-3 top-3">
                <span className="rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  {objectStatus === 'person-only'
                    ? 'Wajah/orang diabaikan — arahkan sampah'
                    : detectorReady
                      ? 'Arahkan objek sampah ke kamera'
                      : 'Menyiapkan filter objek...'}
                </span>
              </div>
            )}

            {/* Dynamic YOLO-Style Bounding Box — hanya muncul saat objek terdeteksi */}
            {cameraActive && objectStatus === 'object-detected' && (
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

            {cameraActive && result && objectStatus === 'object-detected' && (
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
              <p className="text-sm font-bold text-[#475569]">
                {objectStatus === 'person-only'
                  ? 'Wajah/orang tidak dipindai'
                  : 'Belum ada objek yang dipindai'}
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-5 text-[#64748B]">
                {objectStatus === 'person-only'
                  ? 'Arahkan objek sampah (seperti botol, kertas, atau kardus) ke depan kamera.'
                  : 'Tekan Ambil Foto atau aktifkan Pindai Otomatis setelah kamera menyala.'}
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