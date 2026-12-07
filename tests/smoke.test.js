import { test, assertEqual } from './harness.js';

test('smoke: harness runs async tests and OffscreenCanvas is available', async () => {
  const oc = new OffscreenCanvas(32, 32);
  assertEqual(oc.width, 32, 'OffscreenCanvas width');
  assertEqual(typeof oc.getContext('2d'), 'object', '2d context available');
});
