/**
 * Input validation utilities
 */

import { ValidationError } from '../lib/errors.js';
import type { Provider, Mode } from '../lib/types.js';

const MAX_QUERY_LENGTH = 400;

export function sanitizeQuery(query: string): string {
  const trimmed = query.trim();

  if (trimmed.length > MAX_QUERY_LENGTH) {
    throw new ValidationError(`Query exceeds maximum length of ${MAX_QUERY_LENGTH} characters`);
  }

  return trimmed;
}

export function validateProvider(provider: string | undefined): Provider {
  // Explicitly check for empty string
  if (provider === '') {
    throw new ValidationError('Provider cannot be empty');
  }
  
  if (!provider) {
    return 'osmand';
  }

  if (provider !== 'osmand' && provider !== 'google') {
    throw new ValidationError('Provider must be "osmand" or "google"');
  }

  return provider;
}

export function validateMode(mode: string | undefined): Mode {
  // Explicitly check for empty string
  if (mode === '') {
    throw new ValidationError('Mode cannot be empty');
  }
  
  if (!mode) {
    return 'auto';
  }

  if (mode !== 'auto' && mode !== 'list' && mode !== 'html') {
    throw new ValidationError('Mode must be "auto", "list", or "html"');
  }

  return mode;
}

export function validateZoom(zoom: string | undefined): number {
  if (!zoom) {
    return 17;
  }

  const parsed = parseInt(zoom, 10);

  if (isNaN(parsed) || !Number.isInteger(parseFloat(zoom))) {
    throw new ValidationError('Zoom must be an integer');
  }

  if (parsed < 1 || parsed > 20) {
    throw new ValidationError('Zoom must be between 1 and 20');
  }

  return parsed;
}

export function validateDecimals(decimals: string | undefined): number {
  if (!decimals) {
    return 6;
  }

  const parsed = parseInt(decimals, 10);

  if (isNaN(parsed) || !Number.isInteger(parseFloat(decimals))) {
    throw new ValidationError('Decimals must be an integer');
  }

  if (parsed < 1 || parsed > 10) {
    throw new ValidationError('Decimals must be between 1 and 10');
  }

  return parsed;
}