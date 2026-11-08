import { TOAST_KINDS } from '../constants.js';
import { showErrorToast, showToast } from './toast.js';

export async function copyTextAsync(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard', TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('Copy failed', error, 'Select the text and copy it manually');
  }
}
