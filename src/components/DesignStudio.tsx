import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ASSETS, DESIGN_STYLES, ROOM_TYPES, createSampleDemoProject } from '../data/catalog';
import { buildDefaultBudgetItems, formatINR } from '../lib/budget';
import { optionalAuthFetch } from '../lib/firebase';
import {
  validateBudgetAmount,
  validateDimension,
  validateImageFile,
} from '../lib/validation';
import type {
  BudgetItem,
  DesignConcept,
  DesignStyleId,
  RoomType,
  SavedProject,
  StudioFormState,
} from '../types/spacecraft';
import { SafeImage } from './SafeImage';

interface DesignStudioProps {
  initialState: StudioFormState;
  aiConfigured: boolean;
  onResultReady: (project: SavedProject) => void;
  onBackHome: () => void;
}

const STEPS = [
  { id: 1, label: 'Upload Room' },
  { id: 2, label: 'Room Details' },
  { id: 3, label: 'Design Style' },
  { id: 4, label: 'Budget & Brief' },
  { id: 5, label: 'Generate' },
];

export function DesignStudio({
  initialState,
  aiConfigured,
  onResultReady,
  onBackHome,
}: DesignStudioProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<StudioFormState>(initialState);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [genError, setGenError] = useState<string | null>(null);
  const [missingKeyError, setMissingKeyError] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraFallbackAvailable, setCameraFallbackAvailable] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const closeCamera = useCallback(() => {
    stopCameraStream();
    setCameraOpen(false);
  }, [stopCameraStream]);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user') => {
      setFileError(null);
      setCameraFallbackAvailable(false);
      stopCameraStream();

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setCameraOpen(false);
        setCameraFallbackAvailable(true);
        setFileError(
          'Live camera preview is not supported in this browser. Use "Open Device Camera" below to capture a photo.',
        );
        return;
      }

      setCameraOpen(true);
      setCameraFacing(facing);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1600 },
            height: { ideal: 1200 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch (err: unknown) {
        stopCameraStream();
        setCameraOpen(false);
        setCameraFallbackAvailable(true);
        const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setFileError(
            'Camera permission was denied. Allow camera access in your browser settings, or use "Open Device Camera" below.',
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setFileError(
            'No camera was detected on this device. You can upload a photo or use "Open Device Camera" on a mobile device.',
          );
        } else {
          setFileError(
            'Unable to start live camera preview right now. Try "Open Device Camera" below or upload a photo.',
          );
        }
      }
    },
    [stopCameraStream],
  );

  const capturePhotoFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setFileError('Camera feed is still initializing. Please wait a moment and try again.');
      return;
    }

    const maxWidth = 1600;
    const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setFileError('Unable to capture photo from camera feed.');
      return;
    }

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setFileError(null);
    setCameraFallbackAvailable(false);
    setForm((prev) => ({ ...prev, originalImage: dataUrl }));
    closeCamera();
  };

  useEffect(() => {
    if (cameraOpen && streamRef.current && videoRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  useEffect(() => {
    if (step !== 1 && cameraOpen) {
      closeCamera();
    }
  }, [step, cameraOpen, closeCamera]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const readFile = (file: File) => {
    setFileError(null);
    const check = validateImageFile(file);
    if (!check.valid) {
      setFileError(check.error ?? 'Invalid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, originalImage: reader.result as string }));
      }
    };
    reader.onerror = () => setFileError('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  };

  const useSampleRoomPhoto = () => {
    setFileError(null);
    setForm((prev) => ({ ...prev, originalImage: ASSETS.roomBefore }));
  };

  const validateCurrentStep = (currentStep: number): boolean => {
    setValidationError(null);
    if (currentStep === 2) {
      if (
        !validateDimension(form.length) ||
        !validateDimension(form.width) ||
        !validateDimension(form.height)
      ) {
        setValidationError('Optional room dimensions must be positive numbers up to 200.');
        return false;
      }
    }
    if (currentStep === 4) {
      const check = validateBudgetAmount(form.targetBudgetInr);
      if (!check.valid) {
        setValidationError(check.error ?? 'Enter a valid budget amount.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (!validateCurrentStep(step)) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const jumpToStep = (target: number) => {
    if (generating) return;
    if (target > step) {
      if (step <= 2 && target > 2 && !validateCurrentStep(2)) return;
      if (step <= 4 && target > 4 && !validateCurrentStep(4)) return;
    }
    setValidationError(null);
    setStep(target);
  };

  const ensureDataUrl = async (src: string): Promise<string> => {
    if (!src || src.startsWith('data:image/')) return src;
    try {
      const response = await fetch(src);
      if (!response.ok) return '';
      const blob = await response.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(blob);
      });
    } catch {
      return '';
    }
  };

  const prepareImageForAnalysis = async (src: string): Promise<string> => {
    const dataUrl = await ensureDataUrl(src);
    if (!dataUrl || dataUrl.length < 280_000) return dataUrl;

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = dataUrl;
      });
      const maxDim = 1024;
      const scale = Math.max(img.naturalWidth, img.naturalHeight) > maxDim
        ? maxDim / Math.max(img.naturalWidth, img.naturalHeight)
        : 1;
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return dataUrl;
      ctx.drawImage(img, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.78);
    } catch {
      return dataUrl;
    }
  };

  const runLiveAiGeneration = async () => {
    if (!validateCurrentStep(2) || !validateCurrentStep(4)) return;
    setGenError(null);
    setMissingKeyError(false);
    setGenerating(true);
    setProgressLabel('Analysing room geometry, natural light, and proportions...');

    const stepTimer = window.setTimeout(() => {
      setProgressLabel('Drafting concept, palette, and INR budget plan...');
    }, 1800);
    const imgTimer = window.setTimeout(() => {
      setProgressLabel('Finalizing your redesigned interior visualization...');
    }, 3200);

    try {
      const imagePayload = await prepareImageForAnalysis(form.originalImage);
      const res = await optionalAuthFetch('/api/design/generate', {
        method: 'POST',
        body: JSON.stringify({
          originalImage: imagePayload,
          roomType: form.roomType,
          style: form.style,
          unit: form.unit,
          length: form.length,
          width: form.width,
          height: form.height,
          targetBudgetInr: form.targetBudgetInr,
          furniturePreferences: form.furniturePreferences,
          preferredColors: form.preferredColors,
          materialPreferences: form.materialPreferences,
          keepExistingFurniture: form.keepExistingFurniture,
          additionalInstructions: form.additionalInstructions,
          generateImage: true,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        if (payload?.code === 'missing_api_key') {
          setMissingKeyError(true);
        }
        setGenError(payload?.error || 'AI generation failed. Please try again.');
        return;
      }

      const concept = payload.concept as DesignConcept;
      const aiBudgetItems: BudgetItem[] = Array.isArray(concept.budgetItems) && concept.budgetItems.length > 0
        ? concept.budgetItems.map((row, idx) => ({
            clientId: `ai-${Date.now()}-${idx}`,
            category: row.category || 'Miscellaneous',
            name: row.name,
            estimatedCost: Math.max(0, Math.round(row.estimatedCost)),
            quantity: Math.max(1, Math.round(row.quantity || 1)),
            notes: row.notes || '',
            isManualOverride: false,
          }))
        : buildDefaultBudgetItems(form.targetBudgetInr, form.roomType);

      const resultProject: SavedProject = {
        name: form.projectName.trim() || `${form.style} ${form.roomType}`,
        roomType: form.roomType,
        style: form.style,
        unit: form.unit,
        length: form.length,
        width: form.width,
        height: form.height,
        targetBudgetInr: form.targetBudgetInr,
        furniturePreferences: form.furniturePreferences,
        preferredColors: form.preferredColors,
        materialPreferences: form.materialPreferences,
        keepExistingFurniture: form.keepExistingFurniture,
        additionalInstructions: form.additionalInstructions,
        originalImage: form.originalImage,
        redesignedImage: payload.redesignedImage || '',
        sourceType: 'ai',
        conceptJson: concept,
        budgetItems: aiBudgetItems,
        imageGenerationWarning: payload.imageGenerationWarning,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      onResultReady(resultProject);
    } catch {
      setGenError('Network error while contacting the design server. Please check your connection and retry.');
    } finally {
      window.clearTimeout(stepTimer);
      window.clearTimeout(imgTimer);
      setGenerating(false);
      setProgressLabel('');
    }
  };

  const runSampleDemo = () => {
    const sample = createSampleDemoProject({
      name: form.projectName.trim() || `${form.style} ${form.roomType} (Sample Demo)`,
      roomType: form.roomType,
      style: form.style,
      unit: form.unit,
      length: form.length || '18',
      width: form.width || '13',
      height: form.height || '10',
      targetBudgetInr: form.targetBudgetInr,
      furniturePreferences: form.furniturePreferences,
      preferredColors: form.preferredColors,
      materialPreferences: form.materialPreferences,
      keepExistingFurniture: form.keepExistingFurniture,
      additionalInstructions: form.additionalInstructions,
      originalImage: form.originalImage || ASSETS.roomBefore,
    });
    onResultReady(sample);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-6 md:px-12 py-12 md:py-16">
      {/* Studio Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-[13px] font-medium text-[#747D64] mb-1.5">AI Design Studio</p>
          <h1 className="font-editorial font-normal text-3xl md:text-[2.65rem] tracking-[-0.02em] text-[#20221F]">
            Design your space in five steps
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="text-xs font-medium text-[#6E716A] hover:text-[#20221F] transition-colors self-start sm:self-auto cursor-pointer"
        >
          Back to Home
        </button>
      </div>

      {/* Progress Stepper */}
      <ol
        aria-label="Design studio steps"
        className="grid grid-cols-5 border-y border-[#DDD3C4] mb-12"
      >
        {STEPS.map((s) => {
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <li key={s.id} className="border-r last:border-r-0 border-[#DDD3C4]">
              <button
                type="button"
                onClick={() => jumpToStep(s.id)}
                className={`w-full py-4 px-2.5 md:px-4 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#20221F] text-[#F7F5F0]'
                    : completed
                      ? 'bg-[#F0ECE3] text-[#20221F]'
                      : 'text-[#6E716A] hover:bg-[#F0ECE3]/70'
                }`}
              >
                <span className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums">
                  {completed ? <Check className="w-3.5 h-3.5 text-[#747D64]" aria-hidden="true" /> : `0${s.id}`}
                </span>
                <span className="hidden sm:block text-xs font-medium mt-1 truncate">
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {validationError && (
        <div
          role="alert"
          className="mb-6 p-4 border border-[#91342D]/40 bg-[#91342D]/5 text-sm text-[#6E2620] flex items-start gap-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Step 1: Upload Room */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="font-editorial font-normal text-2xl md:text-[1.85rem] tracking-[-0.015em] text-[#20221F] mb-2">
              Upload a room photograph
            </h2>
            <p className="text-sm text-[#4B4F48]">
              JPG, PNG, or WEBP up to 20 MB. Eye-level shots capturing windows and walls produce the
              most accurate redesign geometry.
            </p>
          </div>

          {cameraOpen ? (
            <div className="border border-[#DDD3C4] bg-[#F0ECE3] p-4 md:p-6">
              <div className="relative aspect-[4/3] max-h-[480px] w-full overflow-hidden bg-[#20221F] mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {!cameraReady && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#20221F] text-[#F7F5F0]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#DDD3C4] mb-3" aria-hidden="true" />
                    <p className="text-sm">Starting camera...</p>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#4B4F48]">
                  Hold your camera steady at eye level showing walls and natural light.
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => startCamera(cameraFacing === 'environment' ? 'user' : 'environment')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#20221F] text-xs font-medium text-[#20221F] hover:bg-[#EAE4D9] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Switch Camera
                  </button>
                  <button
                    type="button"
                    onClick={capturePhotoFromCamera}
                    disabled={!cameraReady}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#20221F] text-[#F7F5F0] text-xs font-medium hover:bg-[#747D64] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    Capture Photo
                  </button>
                  <button
                    type="button"
                    onClick={closeCamera}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#4B4F48] hover:text-[#20221F] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : !form.originalImage ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border border-dashed p-10 md:p-16 text-center transition-colors ${
                dragActive ? 'border-[#747D64] bg-[#747D64]/10' : 'border-[#B8AEA0] bg-[#F0ECE3]'
              }`}
            >
              <Upload className="w-8 h-8 mx-auto text-[#747D64] mb-4" aria-hidden="true" />
              <p className="font-editorial font-normal text-2xl text-[#20221F] mb-2">
                Drag & drop your room image here
              </p>
              <p className="text-sm text-[#4B4F48] mb-6">
                Choose a photograph from your device or take a photo directly with your camera
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  Select Photograph
                </button>
                <button
                  type="button"
                  onClick={() => startCamera('environment')}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-[#20221F] text-[#20221F] text-sm font-medium hover:bg-[#EAE4D9] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={useSampleRoomPhoto}
                  className="px-6 py-3 border border-[#DDD3C4] text-[#4B4F48] text-sm font-medium hover:border-[#20221F] hover:text-[#20221F] transition-colors cursor-pointer"
                >
                  Use Sample Room Photo
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readFile(file);
                  e.target.value = '';
                }}
              />
            </div>
          ) : (
            <div className="border border-[#DDD3C4] bg-[#F0ECE3] p-4 md:p-6">
              <div className="aspect-[16/10] max-h-[440px] w-full overflow-hidden bg-[#EAE4D9] mb-4">
                <SafeImage
                  src={form.originalImage}
                  alt="Uploaded room preview"
                  className="w-full h-full object-contain bg-[#EAE4D9]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#4B4F48]">
                  Room image ready for analysis and transformation
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => startCamera('environment')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#20221F] text-xs font-medium text-[#20221F] hover:bg-[#EAE4D9] cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    Retake Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 border border-[#20221F] text-xs font-medium text-[#20221F] hover:bg-[#EAE4D9] cursor-pointer"
                  >
                    Replace Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, originalImage: '' }))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#7A2E27] hover:bg-[#91342D]/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readFile(file);
                  e.target.value = '';
                }}
              />
            </div>
          )}

          {/* Native camera fallback input for mobile devices or browsers blocking live preview */}
          <input
            ref={nativeCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setCameraFallbackAvailable(false);
                readFile(file);
              }
              e.target.value = '';
            }}
          />

          {fileError && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 border border-[#91342D]/30 bg-[#91342D]/5 text-sm text-[#7A2E27]">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                {fileError}
              </span>
              {cameraFallbackAvailable && (
                <button
                  type="button"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#20221F] text-[#F7F5F0] text-xs font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  Open Device Camera
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Room Details */}
      {step === 2 && (
        <div className="space-y-8">
          <div>
            <h2 className="font-editorial font-normal text-2xl md:text-[1.85rem] tracking-[-0.015em] text-[#20221F] mb-2">
              Room type & dimensions
            </h2>
            <p className="text-sm text-[#4B4F48]">
              Select the primary function of this room and optionally enter dimensions to tailor
              furniture sizing and flooring estimates.
            </p>
          </div>

          <div>
            <label htmlFor="project-name-input" className="block text-xs font-medium text-[#20221F] mb-2">
              Project Name
            </label>
            <input
              id="project-name-input"
              type="text"
              value={form.projectName}
              onChange={(e) => setForm((prev) => ({ ...prev, projectName: e.target.value }))}
              placeholder={`${form.style} ${form.roomType}`}
              className="w-full max-w-md px-4 py-3 bg-[#F7F5F0] border border-[#DDD3C4] text-sm text-[#20221F] focus:outline-none focus:border-[#20221F]"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#20221F] mb-3">Room Category</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {ROOM_TYPES.map((room) => {
                const selected = form.roomType === room;
                return (
                  <button
                    key={room}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, roomType: room as RoomType }))}
                    className={`py-4 px-4 text-left border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#20221F] bg-[#20221F] text-[#F7F5F0]'
                        : 'border-[#DDD3C4] bg-[#F0ECE3] text-[#20221F] hover:border-[#747D64]'
                    }`}
                  >
                    {room}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#DDD3C4] pt-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <p className="text-xs font-medium text-[#20221F]">Room Dimensions (optional)</p>
              <div className="inline-flex border border-[#DDD3C4]">
                {(['ft', 'm'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, unit }))}
                    className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                      form.unit === unit
                        ? 'bg-[#20221F] text-[#F7F5F0]'
                        : 'bg-[#F7F5F0] text-[#4B4F48]'
                    }`}
                  >
                    {unit === 'ft' ? 'Feet' : 'Meters'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 max-w-lg">
              {[
                { key: 'length' as const, label: `Length (${form.unit})`, placeholder: form.unit === 'ft' ? '18' : '5.5' },
                { key: 'width' as const, label: `Width (${form.unit})`, placeholder: form.unit === 'ft' ? '13' : '4.0' },
                { key: 'height' as const, label: `Height (${form.unit})`, placeholder: form.unit === 'ft' ? '10' : '3.0' },
              ].map((field) => (
                <div key={field.key}>
                  <label htmlFor={`dim-${field.key}`} className="block text-xs text-[#4B4F48] mb-1.5">
                    {field.label}
                  </label>
                  <input
                    id={`dim-${field.key}`}
                    type="number"
                    min="0"
                    step="0.1"
                    value={form[field.key]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="w-full px-3.5 py-2.5 bg-[#F7F5F0] border border-[#DDD3C4] text-sm tabular-nums text-[#20221F] focus:outline-none focus:border-[#20221F]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Design Style */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="font-editorial font-normal text-2xl md:text-[1.85rem] tracking-[-0.015em] text-[#20221F] mb-2">
              Choose your design style
            </h2>
            <p className="text-sm text-[#4B4F48]">
              Selected style: <strong className="text-[#20221F]">{form.style}</strong>. Pick the
              direction that resonates most with your space.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {DESIGN_STYLES.map((style) => {
              const selected = form.style === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, style: style.id as DesignStyleId }))}
                  className={`text-left border transition-colors cursor-pointer flex flex-col ${
                    selected
                      ? 'border-[#20221F] bg-[#EAE4D9]'
                      : 'border-[#DDD3C4] bg-[#F7F5F0] hover:border-[#747D64]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    {style.hasDedicatedPhoto ? (
                      <SafeImage
                        src={style.image}
                        alt={`${style.name} style preview`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-4 bg-[#EAE4D9] flex flex-col justify-between">
                        <span className="text-[11px] font-medium text-[#6E716A]">
                          Material Direction
                        </span>
                        <div className="grid grid-cols-4 gap-1.5 flex-1 my-3">
                          {style.palette.map((c) => (
                            <div key={c.hex} style={{ backgroundColor: c.hex }} />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#4B4F48] truncate">
                          {style.materials.slice(0, 2).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-editorial text-xl text-[#20221F]">{style.name}</span>
                        {selected && <Check className="w-4 h-4 text-[#747D64]" aria-hidden="true" />}
                      </div>
                      <p className="text-xs text-[#4B4F48] leading-snug">{style.tagline}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 4: Budget and Preferences */}
      {step === 4 && (
        <div className="space-y-8 max-w-3xl">
          <div>
            <h2 className="font-editorial font-normal text-2xl md:text-[1.85rem] tracking-[-0.015em] text-[#20221F] mb-2">
              Budget & preferences
            </h2>
            <p className="text-sm text-[#4B4F48]">
              Set a realistic target in INR so material, lighting, and furniture suggestions match
              your project scope.
            </p>
          </div>

          <div className="p-6 bg-[#F0ECE3] border border-[#DDD3C4]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
              <div>
                <p className="text-xs text-[#4B4F48] mb-1">Target Renovation Budget</p>
                <p className="font-editorial font-normal text-3xl text-[#20221F] tabular-nums">
                  {formatINR(form.targetBudgetInr)}
                </p>
              </div>
              <div>
                <label htmlFor="custom-budget-input" className="block text-xs text-[#4B4F48] mb-1">
                  Custom amount (INR)
                </label>
                <input
                  id="custom-budget-input"
                  type="number"
                  min={25000}
                  max={50000000}
                  step={5000}
                  value={form.targetBudgetInr}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      targetBudgetInr: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-44 px-3 py-2 bg-[#F7F5F0] border border-[#DDD3C4] text-sm tabular-nums text-[#20221F] focus:outline-none focus:border-[#20221F]"
                />
              </div>
            </div>
            <input
              type="range"
              min={50000}
              max={1500000}
              step={10000}
              aria-label="Target budget slider in INR"
              value={Math.min(1500000, Math.max(50000, form.targetBudgetInr))}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, targetBudgetInr: Number(e.target.value) }))
              }
              className="sc-range w-full"
            />
            <div className="flex justify-between text-[11px] text-[#4B4F48] tabular-nums mt-2">
              <span>₹50,000</span>
              <span>₹5,00,000</span>
              <span>₹15,00,000+</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="pref-furniture" className="block text-xs font-medium text-[#20221F] mb-2">
                Furniture preferences
              </label>
              <input
                id="pref-furniture"
                type="text"
                value={form.furniturePreferences}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, furniturePreferences: e.target.value }))
                }
                placeholder="e.g., Low modular linen sofa, oval coffee table, reading chair"
                className="w-full px-4 py-3 bg-[#F7F5F0] border border-[#DDD3C4] text-sm text-[#20221F] focus:outline-none focus:border-[#20221F]"
              />
            </div>

            <div>
              <label htmlFor="pref-colors" className="block text-xs font-medium text-[#20221F] mb-2">
                Preferred colours
              </label>
              <input
                id="pref-colors"
                type="text"
                value={form.preferredColors}
                onChange={(e) => setForm((prev) => ({ ...prev, preferredColors: e.target.value }))}
                placeholder="e.g., Warm ivory, muted olive, natural sand"
                className="w-full px-4 py-3 bg-[#F7F5F0] border border-[#DDD3C4] text-sm text-[#20221F] focus:outline-none focus:border-[#20221F]"
              />
            </div>

            <div>
              <label htmlFor="pref-materials" className="block text-xs font-medium text-[#20221F] mb-2">
                Material preferences
              </label>
              <input
                id="pref-materials"
                type="text"
                value={form.materialPreferences}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, materialPreferences: e.target.value }))
                }
                placeholder="e.g., White oak, honed travertine, cane, matte brass"
                className="w-full px-4 py-3 bg-[#F7F5F0] border border-[#DDD3C4] text-sm text-[#20221F] focus:outline-none focus:border-[#20221F]"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.keepExistingFurniture}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, keepExistingFurniture: e.target.checked }))
                  }
                  className="mt-1 w-4 h-4 accent-[#747D64]"
                />
                <span className="text-sm text-[#20221F]">
                  Keep existing furniture
                  <span className="block text-xs text-[#4B4F48] mt-0.5">
                    Preserve major pieces and upgrade upholstery, paint, flooring, and lighting
                  </span>
                </span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="pref-instructions" className="block text-xs font-medium text-[#20221F] mb-2">
              Additional instructions
            </label>
            <textarea
              id="pref-instructions"
              rows={3}
              value={form.additionalInstructions}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, additionalInstructions: e.target.value }))
              }
              placeholder="Mention Vastu preferences, storage needs, pet-friendly fabrics, or specific lighting goals..."
              className="w-full px-4 py-3 bg-[#F7F5F0] border border-[#DDD3C4] text-sm text-[#20221F] focus:outline-none focus:border-[#20221F]"
            />
          </div>
        </div>
      )}

      {/* Step 5: Generate Design */}
      {step === 5 && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] overflow-hidden bg-[#EAE4D9] border border-[#DDD3C4]">
                {form.originalImage ? (
                  <SafeImage
                    src={form.originalImage}
                    alt="Room photo queued for redesign"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#4B4F48]">
                    <p className="font-editorial text-xl text-[#20221F] mb-2">Text-only brief</p>
                    <p className="text-xs">
                      You can generate recommendations without a photo or return to Step 1 to add one.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <h2 className="font-editorial font-normal text-3xl tracking-[-0.015em] text-[#20221F] mb-3">
                  Ready to generate your redesign
                </h2>
                <p className="text-sm text-[#4B4F48] mb-6 leading-relaxed">
                  SpaceCraft AI analyses your photograph and brief on the server, returning a
                  structured design concept, colour palette, material & furniture list, itemized
                  INR budget, and redesigned room visualization.
                </p>

                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[#DDD3C4] py-5 text-sm mb-6">
                  <div>
                    <dt className="text-xs text-[#4B4F48]">Room</dt>
                    <dd className="font-medium text-[#20221F]">{form.roomType}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4B4F48]">Style</dt>
                    <dd className="font-medium text-[#20221F]">{form.style}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4B4F48]">Target Budget</dt>
                    <dd className="font-medium text-[#20221F] tabular-nums">
                      {formatINR(form.targetBudgetInr)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#4B4F48]">Dimensions</dt>
                    <dd className="font-medium text-[#20221F] tabular-nums">
                      {form.length && form.width
                        ? `${form.length} × ${form.width}${form.height ? ` × ${form.height}` : ''} ${form.unit}`
                        : 'Optional / omitted'}
                    </dd>
                  </div>
                </dl>
              </div>

              {!aiConfigured && (
                <div className="mb-5 p-4 border border-[#747D64]/40 bg-[#F0ECE3] text-sm text-[#20221F]">
                  <p className="font-medium mb-1">Server AI configuration needed</p>
                  <p className="text-xs text-[#4B4F48]">
                    Live Gemini generation requires <code className="font-mono">GEMINI_API_KEY</code>{' '}
                    in Settings &gt; Secrets. You can still preview the full workflow using the
                    explicitly labeled Sample Demonstration below.
                  </p>
                </div>
              )}

              {genError && (
                <div
                  role="alert"
                  className="mb-5 p-4 border border-[#91342D]/40 bg-[#91342D]/5 text-sm text-[#6E2620] flex items-start gap-3"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p>{genError}</p>
                    {missingKeyError && (
                      <p className="text-xs mt-1">
                        Sample Demonstration results remain available below for presentations.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {generating ? (
                <div className="p-6 border border-[#DDD3C4] bg-[#F0ECE3] flex items-center gap-4">
                  <Loader2 className="w-5 h-5 animate-spin text-[#747D64] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-[#20221F]">{progressLabel}</p>
                    <p className="text-xs text-[#4B4F48] mt-0.5">
                      Preserving room geometry, windows, and lighting perspective...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={runLiveAiGeneration}
                    className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
                  >
                    Generate AI Design
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={runSampleDemo}
                    className="px-6 py-3.5 border border-[#20221F] text-[#20221F] text-sm font-medium hover:bg-[#EAE4D9] transition-colors cursor-pointer"
                  >
                    Run Sample Demonstration
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Wizard Navigation Controls */}
      <div className="mt-12 pt-6 border-t border-[#DDD3C4] flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(1, s - 1))}
          disabled={step === 1 || generating}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#20221F] border border-[#DDD3C4] disabled:opacity-40 hover:border-[#20221F] transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Previous
        </button>

        {step < 5 && (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#20221F] text-[#F7F5F0] text-sm font-medium hover:bg-[#747D64] transition-colors cursor-pointer"
          >
            Continue
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
