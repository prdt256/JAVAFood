export interface TagOption {
    id: number;
    name: string;
    slug?: string;
}

const REGION_EXACT_SLUGS = new Set([
    'yogyakarta',
    'kudus-pati',
    'magelang-wonosobo',
    'banyumas-tegal',
    'pekalongan-cirebon',
    'surabaya-madura',
    'malang-batu',
    'madiun-kediri',
    'pandeglang-lebak',
    'tangerang-selatan',
]);

const REGION_NAME_PREFIXES = ['kota ', 'kab. ', 'kabupaten ', 'jakarta ', 'pulau '];

export function isRegionTag(tag: TagOption): boolean {
    const lowerName = (tag.name || '').trim().toLowerCase();
    const lowerSlug = (tag.slug || '').trim().toLowerCase();

    if (REGION_EXACT_SLUGS.has(lowerSlug)) return true;
    if (REGION_NAME_PREFIXES.some((prefix) => lowerName.startsWith(prefix))) return true;
    if (
        lowerSlug.startsWith('kota-') ||
        lowerSlug.startsWith('kab-') ||
        lowerSlug.startsWith('jakarta-') ||
        lowerSlug.startsWith('pulau-')
    ) {
        return true;
    }

    return false;
}

export function splitTagsByRegion<T extends TagOption>(tags: T[]): {
    regionTags: T[];
    attributeTags: T[];
} {
    const regionTags: T[] = [];
    const attributeTags: T[] = [];

    for (const tag of tags) {
        if (isRegionTag(tag)) {
            regionTags.push(tag);
        } else {
            attributeTags.push(tag);
        }
    }

    regionTags.sort((a, b) => a.name.localeCompare(b.name, 'id'));

    return { regionTags, attributeTags };
}

/**
 * Format a numeric string or number with Indonesian thousand separators (e.g. 25000 -> "25.000").
 */
export function formatRibuan(value: string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') return '';
    const digits = String(value).replace(/\D/g, '');
    if (!digits) return '';
    return Number(digits).toLocaleString('id-ID');
}

/**
 * Strip thousand separators and non-digits back to a clean numeric string (e.g. "25.000" -> "25000").
 */
export function parseRibuan(input: string): string {
    return input.replace(/\D/g, '');
}

/**
 * Match Nominatim reverse-geocode region hints (e.g. ["Kota Semarang", "Jawa Tengah"])
 * against available region tag options (e.g. "Kota Semarang", "Kab. Semarang & Salatiga").
 */
export function matchRegionTag<T extends TagOption>(
    regionHints: string[],
    regionTags: T[]
): T | null {
    if (!regionHints.length || !regionTags.length) return null;

    const normalize = (s: string) =>
        s
            .toLowerCase()
            .replace(/kabupaten\s+/g, 'kab. ')
            .replace(/\s+/g, ' ')
            .trim();

    const stripPrefix = (s: string) =>
        normalize(s)
            .replace(/^(kota|kab\.|pulau)\s+/g, '')
            .replace(/\s*\([^)]*\)/g, '')
            .trim();

    const normalizedTags = regionTags.map((tag) => ({
        tag,
        norm: normalize(tag.name),
        core: stripPrefix(tag.name),
        isKab: /^kab\./i.test(normalize(tag.name)),
        isKota: /^kota\s/i.test(normalize(tag.name)),
    }));

    // 1. Exact normalized match first (e.g. "kota semarang" === "kota semarang")
    for (const rawHint of regionHints) {
        const hint = normalize(rawHint);
        const exact = normalizedTags.find((t) => t.norm === hint);
        if (exact) return exact.tag;
    }

    // 2. Prefix-aware partial match (avoid mapping "Kota Semarang" to "Kab. Semarang & Salatiga")
    for (const rawHint of regionHints) {
        const hint = normalize(rawHint);
        const hintCore = stripPrefix(rawHint);
        if (hintCore.length < 3) continue;

        const hintIsKab = hint.startsWith('kab.');
        const hintIsKota = hint.startsWith('kota ');

        const match = normalizedTags.find((t) => {
            if (hintIsKota && t.isKab && !t.norm.includes('kota')) return false;
            if (hintIsKab && t.isKota && !t.norm.includes('kab')) return false;
            return (
                t.norm.includes(hintCore) ||
                t.core === hintCore ||
                (t.core.length >= 4 && hintCore.includes(t.core))
            );
        });
        if (match) return match.tag;
    }

    return null;
}
