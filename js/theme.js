/**
 * Shared color theme for 星星獎勵屋.
 * Each named "candy color" maps to literal Tailwind utility classes so the
 * Tailwind Play CDN (which watches the live DOM) can generate the styles.
 */

export const KID_THEME = {
    coral:      { chip: 'bg-red-100 text-red-600',       solid: 'bg-red-400',      ring: 'ring-red-300',      grad: 'from-red-400 to-orange-400',      soft: 'bg-red-50' },
    sun:        { chip: 'bg-amber-100 text-amber-600',   solid: 'bg-amber-400',    ring: 'ring-amber-300',    grad: 'from-amber-400 to-yellow-300',    soft: 'bg-amber-50' },
    sky:        { chip: 'bg-sky-100 text-sky-600',       solid: 'bg-sky-400',      ring: 'ring-sky-300',      grad: 'from-sky-400 to-blue-400',        soft: 'bg-sky-50' },
    grass:      { chip: 'bg-emerald-100 text-emerald-600', solid: 'bg-emerald-400', ring: 'ring-emerald-300', grad: 'from-emerald-400 to-teal-400',    soft: 'bg-emerald-50' },
    grape:      { chip: 'bg-purple-100 text-purple-600', solid: 'bg-purple-400',   ring: 'ring-purple-300',   grad: 'from-purple-400 to-indigo-400',   soft: 'bg-purple-50' },
    bubblegum:  { chip: 'bg-pink-100 text-pink-600',     solid: 'bg-pink-400',     ring: 'ring-pink-300',     grad: 'from-pink-400 to-rose-400',       soft: 'bg-pink-50' }
};

export const KID_COLOR_KEYS = Object.keys(KID_THEME);

export function themeFor(colorKey) {
    return KID_THEME[colorKey] || KID_THEME.sky;
}

export function nextColor(existingChildren) {
    const used = (existingChildren || []).map(c => c.color);
    const free = KID_COLOR_KEYS.find(k => !used.includes(k));
    return free || KID_COLOR_KEYS[existingChildren.length % KID_COLOR_KEYS.length];
}
