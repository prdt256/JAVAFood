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
