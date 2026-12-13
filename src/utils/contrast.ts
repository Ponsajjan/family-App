export type ContrastLevel = 'soft' | 'default' | 'high';

export const CONTRAST_STORAGE_KEY = 'bg-contrast';

export const CONTRAST_OPTIONS: { value: ContrastLevel; label: string; swatch: string; themeColor: string }[] = [
    { value: 'soft', label: 'Soft', swatch: 'rgb(232, 230, 225)', themeColor: '#e8e6e1' },
    { value: 'default', label: 'Default', swatch: 'rgb(250, 250, 250)', themeColor: '#fafafa' },
    { value: 'high', label: 'High', swatch: 'rgb(255, 255, 255)', themeColor: '#ffffff' },
];

export function isContrastLevel(value: unknown): value is ContrastLevel {
    return value === 'soft' || value === 'default' || value === 'high';
}

export function getStoredContrast(): ContrastLevel {
    if (typeof window === 'undefined') return 'default';
    try {
        const stored = localStorage.getItem(CONTRAST_STORAGE_KEY);
        return isContrastLevel(stored) ? stored : 'default';
    } catch {
        return 'default';
    }
}

export function applyContrast(level: ContrastLevel) {
    const root = document.documentElement;
    if (level === 'default') root.removeAttribute('data-contrast');
    else root.setAttribute('data-contrast', level);

    const themeColor = CONTRAST_OPTIONS.find(o => o.value === level)?.themeColor;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && themeColor) meta.setAttribute('content', themeColor);

    try {
        if (level === 'default') localStorage.removeItem(CONTRAST_STORAGE_KEY);
        else localStorage.setItem(CONTRAST_STORAGE_KEY, level);
    } catch {
        // storage unavailable (private mode) — still applied for this session
    }
}

/** Inline script run before first paint so the saved contrast doesn't flash. */
export const contrastInitScript = `(function(){try{var c=localStorage.getItem('${CONTRAST_STORAGE_KEY}');if(c==='soft'||c==='high'){document.documentElement.setAttribute('data-contrast',c);}}catch(e){}})();`;
