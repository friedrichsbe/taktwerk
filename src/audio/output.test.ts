import { expect, test } from 'vitest';
import { outputFromLabels } from './output';

test('erkennt Bluetooth am Gerätenamen und rät sonst nicht', () => {
  expect(outputFromLabels(['Standard', 'Bluetooth headset'])).toBe('bluetooth');
  expect(outputFromLabels(['AirPods Pro'])).toBe('bluetooth');
  expect(outputFromLabels(['', 'Speakerphone'])).toBeNull();
});
