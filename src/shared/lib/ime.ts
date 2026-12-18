import type { KeyboardEvent } from 'react';

// The browser's fixed key code for a key the IME is handling. Safari marks the Enter that ends a composition only this way.
const IME_PROCESSING_KEY_CODE = 229;
const keyCodeOf = ({ keyCode }: { keyCode: number }) => keyCode;

/** Reports whether a key press belongs to an IME composition, including the one that ends it. */
export const isComposingKey = (event: KeyboardEvent) =>
  event.nativeEvent.isComposing || keyCodeOf(event) === IME_PROCESSING_KEY_CODE;

/** Keeps the Enter that ends an IME composition from submitting the form. */
export const holdComposingEnter = (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key === 'Enter' && isComposingKey(event)) event.preventDefault();
};
