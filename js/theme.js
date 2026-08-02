/**
 * Shared color theme for 寶貝升級計劃 (Baby Upgrade).
 * Soft, muted "boutique" palette (sage / butter / blush / sky / lavender /
 * peach) using Tailwind arbitrary-value classes so exact hex tones render
 * via the Tailwind Play CDN (which watches the live DOM for class names).
 */

export const KID_THEME = {
    sage:      { chip: 'bg-[#E3EEE1] text-[#3F5A46]', solid: 'bg-[#7FA688]', ring: 'ring-[#BFDCC4]', text: 'text-[#5C7F65]', border: 'border-[#BFDCC4]', soft: 'bg-[#EAF3E7]' },
    butter:    { chip: 'bg-[#FBF3C7] text-[#7A6420]', solid: 'bg-[#E8C547]', ring: 'ring-[#F0DE96]', text: 'text-[#A6862B]', border: 'border-[#F0DE96]', soft: 'bg-[#FBF6DE]' },
    sky:       { chip: 'bg-[#DCEEF3] text-[#2F5A66]', solid: 'bg-[#7FB8C9]', ring: 'ring-[#B7DCE6]', text: 'text-[#3F7E8F]', border: 'border-[#B7DCE6]', soft: 'bg-[#EAF5F8]' },
    blush:     { chip: 'bg-[#FBE4E4] text-[#7A3B3F]', solid: 'bg-[#E2A0A5]', ring: 'ring-[#F0C8CB]', text: 'text-[#B5747A]', border: 'border-[#F0C8CB]', soft: 'bg-[#FDF0F0]' },
    lavender:  { chip: 'bg-[#EAE3F5] text-[#4A3866]', solid: 'bg-[#A78FCB]', ring: 'ring-[#D3C5E8]', text: 'text-[#7E67A3]', border: 'border-[#D3C5E8]', soft: 'bg-[#F3EFFA]' },
    peach:     { chip: 'bg-[#FBE7D6] text-[#7A4620]', solid: 'bg-[#E7A97A]', ring: 'ring-[#F1D2B7]', text: 'text-[#C08650]', border: 'border-[#F1D2B7]', soft: 'bg-[#FDF3EA]' }
};

export const KID_COLOR_KEYS = Object.keys(KID_THEME);

export function themeFor(colorKey) {
    return KID_THEME[colorKey] || KID_THEME.sage;
}

export function nextColor(existingChildren) {
    const used = (existingChildren || []).map(c => c.color);
    const free = KID_COLOR_KEYS.find(k => !used.includes(k));
    return free || KID_COLOR_KEYS[existingChildren.length % KID_COLOR_KEYS.length];
}
