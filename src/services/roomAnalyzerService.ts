import {
  CabinetMaterialOption,
  CounterMaterialOption,
  HardwareFinishOption,
} from '../data/catalog';
import { RoomBlueprint, sanitizeBlueprint } from '../data/blueprint';

export interface AnalyzedRoomResult {
  blueprint: RoomBlueprint;
  recommendedBoardId?: string;
  recommendedStoneId?: string;
  recommendedHardwareId?: string;
  detectedSummary: string;
}

async function compressPhotoForAnalysis(
  file: File,
  maxDim: number
): Promise<{ imageBase64: string; mimeType: string }> {
  // Stream directly via ObjectURL without buffering raw multi-megabyte DataURLs in phone RAM
  const objUrl = URL.createObjectURL(file);

  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 1024;
        const h = img.naturalHeight || 768;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not prepare image canvas for upload.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outUrl = canvas.toDataURL('image/jpeg', 0.82);
        const [, b64 = ''] = outUrl.split(',');
        resolve({ imageBase64: b64, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('Could not decode the selected image file.'));
      img.src = objUrl;
    });
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

export async function analyzeExistingRoomPhoto(
  filesInput: File | File[],
  boards: CabinetMaterialOption[],
  stones: CounterMaterialOption[],
  hardware: HardwareFinishOption[]
): Promise<AnalyzedRoomResult> {
  const fileList = (Array.isArray(filesInput) ? filesInput : [filesInput]).slice(0, 3);
  if (fileList.length === 0) {
    throw new Error('Please select at least 1 room photo.');
  }

  const maxDim = fileList.length === 1 ? 1152 : 960;
  const encodedImages = await Promise.all(
    fileList.map((f) => compressPhotoForAnalysis(f, maxDim))
  );

  const response = await fetch('/api/analyze-room-photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      images: encodedImages,
      availableBoards: boards
        .filter((b) => b.isAvailable)
        .map((b) => ({
          id: b.id,
          name: b.name,
          swatchHex: b.swatchHex,
          finishType: b.finishType,
        })),
      availableStones: stones
        .filter((s) => s.isAvailable)
        .map((s) => ({
          id: s.id,
          name: s.name,
          swatchHex: s.swatchHex,
        })),
      availableHardware: hardware
        .filter((h) => h.isAvailable)
        .map((h) => ({
          id: h.id,
          name: h.name,
          swatchHex: h.swatchHex,
        })),
    }),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      response.ok
        ? 'Room analyzer endpoint is temporarily unavailable. Please try again in a moment.'
        : `Room analysis service returned HTTP ${response.status}. Please try again.`
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    blueprint?: unknown;
    recommendedBoardId?: string;
    recommendedStoneId?: string;
    recommendedHardwareId?: string;
    detectedSummary?: string;
  };

  if (!response.ok) {
    throw new Error(
      payload.error || 'Could not analyze the room photo. Please try again.'
    );
  }

  const sanitized = sanitizeBlueprint(payload.blueprint);
  if (!sanitized) {
    throw new Error(
      payload.error ||
        'Could not build a valid 3D layout from that photo. Please try a wider, well-lit photo.'
    );
  }

  return {
    blueprint: {
      ...sanitized,
      source: 'photo-ai',
      detectedSummary: payload.detectedSummary || sanitized.detectedSummary,
    },
    recommendedBoardId: payload.recommendedBoardId,
    recommendedStoneId: payload.recommendedStoneId,
    recommendedHardwareId: payload.recommendedHardwareId,
    detectedSummary:
      payload.detectedSummary || 'Room layout scanned into editable 3D blueprint.',
  };
}
