export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB

export function validateImageFile(file: { type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Please upload a JPG, PNG, or WEBP photograph.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file appears to be empty.',
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image size must be 20 MB or smaller.',
    };
  }
  return { valid: true };
}

export function validateBudgetAmount(value: number): { valid: boolean; error?: string } {
  if (!Number.isFinite(value)) {
    return { valid: false, error: 'Enter a valid numeric budget in INR.' };
  }
  if (value < 25000) {
    return { valid: false, error: 'Minimum estimated budget is ₹25,000.' };
  }
  if (value > 50000000) {
    return { valid: false, error: 'Budget cannot exceed ₹5,00,00,000.' };
  }
  return { valid: true };
}

export function validateDimension(raw: string): boolean {
  if (!raw.trim()) return true; // optional field
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 && num <= 200;
}

export function validateProjectName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a project name.' };
  }
  if (trimmed.length > 120) {
    return { valid: false, error: 'Project name must be 120 characters or fewer.' };
  }
  return { valid: true };
}

export function isSafeImageSrc(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/src/assets/')) return true;
  if (/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src)) return true;
  try {
    const parsed = new URL(src);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
