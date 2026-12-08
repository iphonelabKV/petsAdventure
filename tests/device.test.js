import { describe, it, expect } from 'vitest';
import { isPhone } from '../src/platform/device.js';

const UA = {
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
  androidTablet: 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  linux: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
};

describe('Controles táctiles sólo en teléfonos', () => {
  it('teléfonos táctiles: sí', () => {
    expect(isPhone({ userAgent: UA.android, maxTouchPoints: 5 })).toBe(true);
    expect(isPhone({ userAgent: UA.iphone, maxTouchPoints: 5 })).toBe(true);
    expect(isPhone({ uaData: { mobile: true }, userAgent: UA.android, maxTouchPoints: 5 })).toBe(true);
  });

  it('PC (aunque tenga pantalla táctil o ventana chica): no', () => {
    expect(isPhone({ userAgent: UA.windows, maxTouchPoints: 10 })).toBe(false);
    expect(isPhone({ uaData: { mobile: false }, userAgent: UA.windows, maxTouchPoints: 10 })).toBe(false);
    expect(isPhone({ userAgent: UA.linux, maxTouchPoints: 0 })).toBe(false);
  });

  it('userAgentData manda sobre el user agent; sin pantalla táctil nunca', () => {
    expect(isPhone({ uaData: { mobile: false }, userAgent: UA.android, maxTouchPoints: 5 })).toBe(false);
    expect(isPhone({ userAgent: UA.android, maxTouchPoints: 0 })).toBe(false);
  });

  it('tablets fuera del alcance', () => {
    expect(isPhone({ userAgent: UA.androidTablet, maxTouchPoints: 5 })).toBe(false);
    expect(isPhone({ userAgent: UA.ipad, maxTouchPoints: 5 })).toBe(false);
  });
});
