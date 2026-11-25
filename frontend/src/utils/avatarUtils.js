import api from '../api/axios';

export function getCanonicalPhone(phone) {
    if (!phone) return '';
    let digits = String(phone).split('_')[0].replace(/[^0-9]/g, '');
    if (digits.startsWith('94') && digits.length > 9) {
        digits = digits.substring(2);
    } else if (digits.startsWith('0') && digits.length > 9) {
        digits = digits.substring(1);
    }
    return digits;
}

export function getAvatarForPhone(phone) {
    const core = getCanonicalPhone(phone);
    if (!core) return { dpCode: null, imagePath: null };
    return {
        dpCode: null,
        imagePath: null
    };
}

export function resolveAvatarUrl(avatarOrImage, phone, backendBaseUrl = '') {
    let candidate = null;
    const isGood = (v) => v && v !== 'default.png' && v !== 'null' && v !== 'undefined' && String(v).trim() !== '' && !String(v).includes('chat_dps');

    if (Array.isArray(avatarOrImage)) {
        for (const item of avatarOrImage) {
            if (isGood(item)) {
                candidate = item;
                break;
            }
        }
    } else if (isGood(avatarOrImage)) {
        candidate = avatarOrImage;
    }

    if (!candidate) return null; // Returns null so clean Bento initials avatar badge renders without 404 flickering!

    const raw = String(candidate).trim();
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    if (raw.startsWith('data:image/')) return raw;

    const effectiveBase = backendBaseUrl || api?.defaults?.baseURL || '';
    const base = effectiveBase.replace(/\/api\/?$/, '');

    if (raw.startsWith('/')) return `${base}${raw}`;
    if (raw.startsWith('uploads/')) return `${base}/${raw}`;
    if (raw.startsWith('storage/')) return `${base}/${raw}`;
    return `${base}/uploads/avatars/${raw}`;
}
