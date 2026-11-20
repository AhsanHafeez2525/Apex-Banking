import { useCallback, useState } from 'react';
import { onboardingApi } from '../api/onboarding-api';

export type CnicSide = 'front' | 'back';
export type CameraCaptureStep = 'capturing' | 'preview' | 'processing' | 'done';

export interface OcrExtractedData {
  name: string;
  cnic: string;
  dob: string;
  expiryDate: string;
  fatherName?: string;
  chipDetected: boolean;
}

export interface UseCnicCameraReturn {
  // State
  isCameraOpen: boolean;
  activeSide: CnicSide;
  captureStep: CameraCaptureStep;
  frontImage: string | null;
  backImage: string | null;
  isFrontCaptured: boolean;
  isBackCaptured: boolean;
  bothSidesCaptured: boolean;
  flashMode: 'off' | 'on' | 'auto';
  isShutterActive: boolean;
  isProcessingOcr: boolean;
  extractedData: OcrExtractedData;
  error: string | null;

  // Actions
  openCamera: (side?: CnicSide) => void;
  closeCamera: () => void;
  switchSide: (side: CnicSide) => void;
  toggleFlash: () => void;
  takePhoto: () => Promise<void>;
  retakePhoto: () => void;
  confirmPhoto: () => Promise<void>;
  updateExtractedData: (data: Partial<OcrExtractedData>) => void;
  resetAll: () => void;
}

export function useCnicCamera(
  initialData: OcrExtractedData = {
    name: 'Muhammad Hamza',
    cnic: '42101-1234567-1',
    dob: '1995-08-14',
    expiryDate: '2030-08-14',
    fatherName: 'Tariq Mehmood',
    chipDetected: true,
  },
): UseCnicCameraReturn {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [activeSide, setActiveSide] = useState<CnicSide>('front');
  const [captureStep, setCaptureStep] = useState<CameraCaptureStep>('capturing');
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('auto');
  const [isShutterActive, setIsShutterActive] = useState(false);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [extractedData, setExtractedData] = useState<OcrExtractedData>(initialData);
  const [error, setError] = useState<string | null>(null);

  const isFrontCaptured = Boolean(frontImage);
  const isBackCaptured = Boolean(backImage);
  const bothSidesCaptured = isFrontCaptured && isBackCaptured;

  const openCamera = useCallback(
    (side?: CnicSide) => {
      setError(null);
      const targetSide = side || (!frontImage ? 'front' : 'back');
      setActiveSide(targetSide);
      setCaptureStep('capturing');
      setIsCameraOpen(true);
    },
    [frontImage],
  );

  const closeCamera = useCallback(() => {
    setIsCameraOpen(false);
    setCaptureStep('capturing');
    setIsShutterActive(false);
  }, []);

  const switchSide = useCallback((side: CnicSide) => {
    setActiveSide(side);
    setCaptureStep('capturing');
    setError(null);
  }, []);

  const toggleFlash = useCallback(() => {
    setFlashMode((prev) => {
      if (prev === 'off') return 'on';
      if (prev === 'on') return 'auto';
      return 'off';
    });
  }, []);

  const takePhoto = useCallback(async () => {
    // 1. Shutter flash effect
    setIsShutterActive(true);
    await new Promise((r) => setTimeout(r, 160));
    setIsShutterActive(false);

    // 2. Mock high-res captured card identifier/data
    const timestamp = Date.now();
    const photoId = `cnic_${activeSide}_${timestamp}`;

    if (activeSide === 'front') {
      setFrontImage(photoId);
    } else {
      setBackImage(photoId);
    }

    // 3. Move to preview state for user confirmation
    setCaptureStep('preview');
  }, [activeSide]);

  const retakePhoto = useCallback(() => {
    if (activeSide === 'front') {
      setFrontImage(null);
    } else {
      setBackImage(null);
    }
    setCaptureStep('capturing');
  }, [activeSide]);

  const confirmPhoto = useCallback(async () => {
    if (activeSide === 'front') {
      // Front confirmed -> Automatically transition to capturing Back side
      setActiveSide('back');
      setCaptureStep('capturing');
    } else {
      // Both front and back are confirmed -> Run OCR extraction
      setCaptureStep('processing');
      setIsProcessingOcr(true);
      setError(null);

      try {
        const ocrRes = await onboardingApi.runOcr();
        console.log('✅ [CNIC OCR Extraction Result]:', ocrRes);

        if (ocrRes) {
          setExtractedData((prev) => ({
            ...prev,
            name: ocrRes.name || prev.name,
            cnic: ocrRes.cnic || prev.cnic,
            dob: ocrRes.dob || prev.dob,
            expiryDate: ocrRes.expiryDate || prev.expiryDate,
            fatherName: ocrRes.fatherName || prev.fatherName,
            chipDetected: true,
          }));
        }

        setCaptureStep('done');
        // Brief pause to show completion before closing camera
        await new Promise((r) => setTimeout(r, 400));
        closeCamera();
      } catch (err: any) {
        console.warn('⚠️ [OCR Error, keeping parsed data]:', err?.message);
        setCaptureStep('done');
        closeCamera();
      } finally {
        setIsProcessingOcr(false);
      }
    }
  }, [activeSide, closeCamera]);

  const updateExtractedData = useCallback((data: Partial<OcrExtractedData>) => {
    setExtractedData((prev) => ({ ...prev, ...data }));
  }, []);

  const resetAll = useCallback(() => {
    setFrontImage(null);
    setBackImage(null);
    setActiveSide('front');
    setCaptureStep('capturing');
    setError(null);
  }, []);

  return {
    isCameraOpen,
    activeSide,
    captureStep,
    frontImage,
    backImage,
    isFrontCaptured,
    isBackCaptured,
    bothSidesCaptured,
    flashMode,
    isShutterActive,
    isProcessingOcr,
    extractedData,
    error,
    openCamera,
    closeCamera,
    switchSide,
    toggleFlash,
    takePhoto,
    retakePhoto,
    confirmPhoto,
    updateExtractedData,
    resetAll,
  };
}
