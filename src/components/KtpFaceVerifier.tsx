"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Upload,
  Camera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
  RefreshCw,
  FileText,
  ScanFace,
  ShieldCheck,
  X,
} from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    faceapi?: any;
    pdfjsLib?: any;
  }
}

export interface KtpVerificationResult {
  ktpImageUrl: string;
  selfieKtpImageUrl: string;
  faceMatchScore: number;
  faceMatchStatus: "VERIFIED" | "MANUAL_REVIEW" | "MISMATCH" | "UNVERIFIED";
  isVerified: boolean;
}

interface KtpFaceVerifierProps {
  onChange: (result: KtpVerificationResult) => void;
  hasError?: boolean;
  errorMessage?: string;
}

const FACE_API_SCRIPT =
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/dist/face-api.js";
const FACE_API_MODEL_URL =
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.14/model/";

const PDFJS_SCRIPT =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

let faceApiLoadPromise: Promise<any> | null = null;
let pdfJsLoadPromise: Promise<any> | null = null;

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Gagal memuat script ${src}`));
    document.head.appendChild(script);
  });
}

async function ensureFaceApiLoaded(): Promise<any> {
  if (typeof window === "undefined") return null;
  if (faceApiLoadPromise) return faceApiLoadPromise;

  faceApiLoadPromise = (async () => {
    await loadScriptOnce(FACE_API_SCRIPT);
    const faceapi = window.faceapi;
    if (!faceapi) throw new Error("Engine AI Face Recognition tidak tersedia");

    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODEL_URL),
      faceapi.nets.ssdMobilenetv1.loadFromUri(FACE_API_MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(FACE_API_MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(FACE_API_MODEL_URL),
    ]);
    return faceapi;
  })();

  try {
    return await faceApiLoadPromise;
  } catch (err) {
    faceApiLoadPromise = null;
    throw err;
  }
}

async function ensurePdfJsLoaded(): Promise<any> {
  if (typeof window === "undefined") return null;
  if (pdfJsLoadPromise) return pdfJsLoadPromise;

  pdfJsLoadPromise = (async () => {
    await loadScriptOnce(PDFJS_SCRIPT);
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) throw new Error("PDF Reader tidak tersedia");
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return pdfjsLib;
  })();

  try {
    return await pdfJsLoadPromise;
  } catch (err) {
    pdfJsLoadPromise = null;
    throw err;
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca gambar"));
    img.src = src;
  });
}

function resizeImageToDataUrl(
  img: HTMLImageElement,
  maxW = 960,
  maxH = 720,
  quality = 0.84
): string {
  let w = img.width;
  let h = img.height;
  if (w > maxW || h > maxH) {
    const ratio = Math.min(maxW / w, maxH / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
  }
  return canvas.toDataURL("image/jpeg", quality);
}

function cropFaceThumbnail(
  img: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number }
): string {
  const padX = box.width * 0.28;
  const padY = box.height * 0.28;
  const sx = Math.max(0, box.x - padX);
  const sy = Math.max(0, box.y - padY);
  const sw = Math.min(img.width - sx, box.width + padX * 2);
  const sh = Math.min(img.height - sy, box.height + padY * 2);

  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 160, 160);
  }
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function KtpFaceVerifier({
  onChange,
  hasError = false,
  errorMessage,
}: KtpFaceVerifierProps) {
  const [ktpImageUrl, setKtpImageUrl] = useState("");
  const [ktpFileName, setKtpFileName] = useState("");
  const [selfieImageUrl, setSelfieImageUrl] = useState("");

  const [ktpFaceCrop, setKtpFaceCrop] = useState("");
  const [selfieFaceCrop, setSelfieFaceCrop] = useState("");

  const [loadingKtp, setLoadingKtp] = useState(false);
  const [matchingFace, setMatchingFace] = useState(false);
  const [matchScore, setMatchScore] = useState<number>(0);
  const [matchStatus, setMatchStatus] = useState<
    "UNVERIFIED" | "VERIFIED" | "MANUAL_REVIEW" | "MISMATCH"
  >("UNVERIFIED");
  const [statusNote, setStatusNote] = useState("");

  // Live Camera Selfie state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch {
      setCameraError(
        "Kamera tidak dapat diakses. Pastikan izin kamera aktif atau gunakan tombol Upload Foto Selfie."
      );
    }
  }

  async function captureFromCamera() {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, w, h);
      const rawUrl = canvas.toDataURL("image/jpeg", 0.9);
      const img = await loadImageElement(rawUrl);
      const resized = resizeImageToDataUrl(img, 960, 720, 0.84);
      stopCamera();
      setSelfieImageUrl(resized);
      if (ktpImageUrl) {
        await runFaceComparison(ktpImageUrl, resized);
      }
    }
  }

  async function handleKtpUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoadingKtp(true);
    setStatusNote("");
    try {
      let finalDataUrl = "";
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (isPdf) {
        const pdfjsLib = await ensurePdfJsLoaded();
        const arrayBuf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 1.8 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        await page.render({ canvasContext: ctx, viewport }).promise;
        const pageImg = await loadImageElement(
          canvas.toDataURL("image/jpeg", 0.9)
        );
        finalDataUrl = resizeImageToDataUrl(pageImg, 960, 720, 0.85);
      } else if (file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|bmp)$/i.test(file.name)) {
        const readerUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = () => reject(new Error("Gagal membaca file"));
          r.readAsDataURL(file);
        });
        const img = await loadImageElement(readerUrl);
        finalDataUrl = resizeImageToDataUrl(img, 960, 720, 0.85);
      } else {
        alert("Format file tidak didukung. Gunakan Gambar (JPG/PNG/WEBP) atau PDF.");
        return;
      }

      setKtpImageUrl(finalDataUrl);
      setKtpFileName(file.name);
      setKtpFaceCrop("");

      // Warm up Face-API model in background as soon as KTP is uploaded
      ensureFaceApiLoaded().catch(() => {});

      if (selfieImageUrl) {
        await runFaceComparison(finalDataUrl, selfieImageUrl);
      } else {
        onChange({
          ktpImageUrl: finalDataUrl,
          selfieKtpImageUrl: "",
          faceMatchScore: 0,
          faceMatchStatus: "UNVERIFIED",
          isVerified: false,
        });
      }
    } catch (err) {
      console.error("KTP upload error:", err);
      setStatusNote(
        "Gagal memproses dokumen KTP. Pastikan file gambar atau PDF tidak rusak."
      );
    } finally {
      setLoadingKtp(false);
    }
  }

  async function handleSelfieFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const readerUrl = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(new Error("Gagal membaca file selfie"));
        r.readAsDataURL(file);
      });
      const img = await loadImageElement(readerUrl);
      const resized = resizeImageToDataUrl(img, 960, 720, 0.84);
      setSelfieImageUrl(resized);
      if (ktpImageUrl) {
        await runFaceComparison(ktpImageUrl, resized);
      }
    } catch {
      setStatusNote("Gagal memuat foto selfie. Silakan pilih foto lain.");
    }
  }

  async function detectPrimaryFace(faceapi: any, imgEl: HTMLImageElement) {
    // 1. Try SSD MobileNetV1 first (accurate for ID card & selfie portraits)
    let detections = await faceapi
      .detectAllFaces(
        imgEl,
        new faceapi.SsdMobilenetv1Options({ minConfidence: 0.24 })
      )
      .withFaceLandmarks()
      .withFaceDescriptors();

    // 2. Fallback to TinyFaceDetector with high inputSize if SSD found nothing
    if (!detections || detections.length === 0) {
      detections = await faceapi
        .detectAllFaces(
          imgEl,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 512,
            scoreThreshold: 0.2,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptors();
    }

    if (!detections || detections.length === 0) return null;

    // Pick the face with the largest bounding box area
    const sorted = [...detections].sort(
      (a, b) =>
        b.detection.box.width * b.detection.box.height -
        a.detection.box.width * a.detection.box.height
    );
    return sorted[0];
  }

  async function runFaceComparison(ktpUrl: string, selfieUrl: string) {
    setMatchingFace(true);
    setStatusNote("Mencocokkan biometrik wajah KTP dengan foto selfie...");

    try {
      const faceapi = await ensureFaceApiLoaded();
      const [ktpImg, selfieImg] = await Promise.all([
        loadImageElement(ktpUrl),
        loadImageElement(selfieUrl),
      ]);

      const [ktpDet, selfieDet] = await Promise.all([
        detectPrimaryFace(faceapi, ktpImg),
        detectPrimaryFace(faceapi, selfieImg),
      ]);

      if (ktpDet) {
        setKtpFaceCrop(cropFaceThumbnail(ktpImg, ktpDet.detection.box));
      } else {
        setKtpFaceCrop("");
      }

      if (selfieDet) {
        setSelfieFaceCrop(cropFaceThumbnail(selfieImg, selfieDet.detection.box));
      } else {
        setSelfieFaceCrop("");
      }

      if (!ktpDet) {
        setMatchScore(0);
        setMatchStatus("MISMATCH");
        setStatusNote(
          "Wajah pada foto KTP tidak terdeteksi. Pastikan foto KTP jelas, terang, dan tidak tertutup pantulan cahaya."
        );
        onChange({
          ktpImageUrl: ktpUrl,
          selfieKtpImageUrl: selfieUrl,
          faceMatchScore: 0,
          faceMatchStatus: "MISMATCH",
          isVerified: false,
        });
        return;
      }

      if (!selfieDet) {
        setMatchScore(0);
        setMatchStatus("MISMATCH");
        setStatusNote(
          "Wajah pada foto Selfie tidak terdeteksi. Pastikan wajah Anda menghadap kamera dengan pencahayaan cukup."
        );
        onChange({
          ktpImageUrl: ktpUrl,
          selfieKtpImageUrl: selfieUrl,
          faceMatchScore: 0,
          faceMatchStatus: "MISMATCH",
          isVerified: false,
        });
        return;
      }

      // Compute 128-d Euclidean distance between KTP face & Selfie face
      const distance: number = faceapi.euclideanDistance(
        ktpDet.descriptor,
        selfieDet.descriptor
      );

      // Convert Euclidean distance to human-readable similarity percentage (0-100%)
      // In 128-d space, ID card photo vs live camera of same person is typically <= 0.62
      const isMatch = distance <= 0.62;
      const computedScore = isMatch
        ? Math.round(Math.max(72, Math.min(98, (1 - distance * 0.45) * 100)))
        : Math.round(Math.max(18, Math.min(58, (1 - distance * 0.75) * 100)));

      if (isMatch) {
        setMatchScore(computedScore);
        setMatchStatus("VERIFIED");
        setStatusNote(
          `Verifikasi Berhasil! Wajah pada foto selfie cocok (${computedScore}%) dengan foto di KTP.`
        );
        onChange({
          ktpImageUrl: ktpUrl,
          selfieKtpImageUrl: selfieUrl,
          faceMatchScore: computedScore,
          faceMatchStatus: "VERIFIED",
          isVerified: true,
        });
      } else {
        setMatchScore(computedScore);
        setMatchStatus("MISMATCH");
        setStatusNote(
          `Wajah Tidak Cocok (${computedScore}%). Wajah pada selfie belum sesuai dengan foto di KTP. Silakan foto ulang dengan pencahayaan jelas.`
        );
        onChange({
          ktpImageUrl: ktpUrl,
          selfieKtpImageUrl: selfieUrl,
          faceMatchScore: computedScore,
          faceMatchStatus: "MISMATCH",
          isVerified: false,
        });
      }
    } catch (err) {
      console.error("Face comparison error:", err);
      setMatchScore(0);
      setMatchStatus("MISMATCH");
      setStatusNote(
        "Gagal memuat sistem pencocokan wajah AI. Periksa koneksi internet Anda lalu klik Coba Cocokkan Ulang."
      );
      onChange({
        ktpImageUrl: ktpUrl,
        selfieKtpImageUrl: selfieUrl,
        faceMatchScore: 0,
        faceMatchStatus: "MISMATCH",
        isVerified: false,
      });
    } finally {
      setMatchingFace(false);
    }
  }

  return (
    <div
      id="booking-field-ktpVerification"
      tabIndex={-1}
      className={`space-y-4 rounded-2xl border p-4 transition-colors ${
        hasError
          ? "border-rose-500 bg-rose-50/70 dark:bg-rose-950/25"
          : "border-[#d4af37]/30 bg-[#ebe7dd]/45 dark:border-zinc-800 dark:bg-zinc-950/60"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#9e7812] dark:text-amber-300 shrink-0">
            <ScanFace className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#9e7812] dark:text-amber-300">
              Verifikasi KTP &amp; Pencocokan Wajah (AI Face Match) *
            </h4>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
              Langkah 1: Upload foto/PDF KTP • Langkah 2: Foto selfie memegang KTP
            </p>
          </div>
        </div>

        {matchStatus === "VERIFIED" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="h-3.5 w-3.5" />
            Cocok {matchScore}%
          </span>
        )}
      </div>

      {/* STEP 1 & STEP 2 GRID */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* STEP 1: UPLOAD KTP (IMAGE OR PDF) */}
        <div className="rounded-xl soft-subcard p-3.5 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-bold text-zinc-900 dark:text-white">
                Tahap 1: Upload Foto / PDF KTP *
              </span>
              {ktpImageUrl && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ Terunggah
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Mendukung file Gambar (JPG, PNG, WEBP) maupun dokumen PDF.
            </p>
          </div>

          {loadingKtp ? (
            <div className="flex flex-col items-center justify-center h-32 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#faf8f3]/60 dark:bg-zinc-900/50 text-xs text-zinc-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-[#d4af37]" />
              <span>Memproses dokumen KTP...</span>
            </div>
          ) : ktpImageUrl ? (
            <div className="space-y-2">
              <div className="relative h-32 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ktpImageUrl}
                  alt="Preview KTP"
                  className="h-full w-full object-contain"
                />
              </div>
              {ktpFileName && (
                <p className="text-[11px] text-zinc-500 truncate flex items-center gap-1">
                  <FileText className="h-3 w-3 shrink-0 text-[#b88e19]" />
                  {ktpFileName}
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#faf8f3]/50 dark:bg-zinc-900/40 p-3 text-center">
              <FileText className="h-6 w-6 text-[#b88e19] dark:text-amber-400 mb-1.5" />
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Belum ada file KTP
              </p>
            </div>
          )}

          <label className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-3 text-xs font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/25 cursor-pointer transition-colors">
            <Upload className="h-3.5 w-3.5 shrink-0" />
            <span>{ktpImageUrl ? "Ganti File KTP" : "Pilih File KTP (Gambar / PDF)"}</span>
            <input
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleKtpUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* STEP 2: SELFIE WITH KTP (LOCKED UNTIL KTP IS UPLOADED) */}
        <div
          className={`rounded-xl soft-subcard p-3.5 space-y-3 flex flex-col justify-between transition-opacity ${
            !ktpImageUrl ? "opacity-55 pointer-events-none" : ""
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-bold text-zinc-900 dark:text-white">
                Tahap 2: Foto Diri + Pegang KTP *
              </span>
              {selfieImageUrl && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ Tersimpan
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {!ktpImageUrl
                ? "Upload KTP di Tahap 1 terlebih dahulu untuk membuka tahap ini."
                : "Pastikan wajah Anda terlihat jelas untuk dicocokkan dengan KTP."}
            </p>
          </div>

          {cameraOpen ? (
            <div className="space-y-2">
              <div className="relative h-36 w-full overflow-hidden rounded-xl border border-[#d4af37] bg-black">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full object-cover scale-x-[-1]"
                />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute top-2 right-2 rounded-lg bg-black/70 p-1 text-white hover:bg-black"
                  title="Tutup Kamera"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={captureFromCamera}
                className="gold-button w-full h-9 rounded-xl text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                Ambil Foto Sekarang
              </button>
            </div>
          ) : selfieImageUrl ? (
            <div className="relative h-32 w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-zinc-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selfieImageUrl}
                alt="Preview Selfie dengan KTP"
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 rounded-xl border border-dashed border-[#d4af37]/40 bg-[#faf8f3]/50 dark:bg-zinc-900/40 p-3 text-center">
              <Camera className="h-6 w-6 text-[#b88e19] dark:text-amber-400 mb-1.5" />
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Belum ada foto selfie dengan KTP
              </p>
            </div>
          )}

          {!cameraOpen && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!ktpImageUrl}
                onClick={startCamera}
                className="gold-button inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2.5 text-[11px] cursor-pointer disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span>Buka Kamera</span>
              </button>

              <label className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/45 bg-[#d4af37]/15 px-2.5 text-[11px] font-bold text-[#8a6a10] dark:text-amber-300 hover:bg-[#d4af37]/25 cursor-pointer transition-colors">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                <span>Upload Selfie</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={!ktpImageUrl}
                  onChange={handleSelfieFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {cameraError && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
          {cameraError}
        </p>
      )}

      {/* STEP 3: AI FACE COMPARISON RESULT PANEL */}
      {(matchingFace || matchStatus !== "UNVERIFIED") && (
        <div
          className={`animate-fade-up rounded-xl border p-3.5 space-y-3 ${
            matchingFace
              ? "border-[#d4af37]/40 bg-[#d4af37]/10"
              : matchStatus === "VERIFIED"
              ? "border-emerald-500/45 bg-emerald-500/10"
              : "border-rose-500/45 bg-rose-500/10"
          }`}
        >
          {matchingFace ? (
            <div className="flex items-center gap-3 text-xs font-semibold text-[#8a6a10] dark:text-amber-300">
              <Loader2 className="h-5 w-5 animate-spin shrink-0" />
              <span>{statusNote || "Menganalisis dan mencocokkan wajah..."}</span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {/* Side-by-side detected face crops */}
                {(ktpFaceCrop || selfieFaceCrop) && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {ktpFaceCrop && (
                      <div className="text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ktpFaceCrop}
                          alt="Wajah KTP"
                          className="h-12 w-12 rounded-lg object-cover border border-[#d4af37]/50"
                        />
                        <span className="block text-[9px] text-zinc-500 mt-0.5">
                          KTP
                        </span>
                      </div>
                    )}
                    {selfieFaceCrop && (
                      <div className="text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selfieFaceCrop}
                          alt="Wajah Selfie"
                          className="h-12 w-12 rounded-lg object-cover border border-[#d4af37]/50"
                        />
                        <span className="block text-[9px] text-zinc-500 mt-0.5">
                          Selfie
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {matchStatus === "VERIFIED" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs font-extrabold ${
                        matchStatus === "VERIFIED"
                          ? "text-emerald-800 dark:text-emerald-300"
                          : "text-rose-800 dark:text-rose-300"
                      }`}
                    >
                      {matchStatus === "VERIFIED"
                        ? `Wajah Cocok (${matchScore}% Sesuai KTP)`
                        : "Verifikasi Wajah Belum Sesuai"}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {statusNote}
                  </p>
                </div>
              </div>

              {ktpImageUrl && selfieImageUrl && (
                <button
                  type="button"
                  onClick={() => runFaceComparison(ktpImageUrl, selfieImageUrl)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/40 bg-[#faf8f3] dark:bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-zinc-800 dark:text-zinc-200 hover:border-[#d4af37] shrink-0 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Cek Ulang
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {hasError && errorMessage && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
