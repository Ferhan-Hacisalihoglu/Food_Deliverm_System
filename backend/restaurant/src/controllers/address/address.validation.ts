export function parseMobile(value: unknown): number | null {
    const mobile = typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
            ? Number(value)
            : NaN;

    return Number.isFinite(mobile) && mobile > 0 ? mobile : null;
}

export function parseLocation(value: unknown): { type: 'Point'; coordinates: [number, number] } | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return null;
    }

    const location = value as Record<string, unknown>;
    const coordinates = location.coordinates;

    if (
        (location.type !== undefined && location.type !== 'Point') ||
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        typeof coordinates[0] !== 'number' ||
        typeof coordinates[1] !== 'number' ||
        !Number.isFinite(coordinates[0]) ||
        !Number.isFinite(coordinates[1]) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90
    ) {
        return null;
    }

    return { type: 'Point', coordinates: [coordinates[0], coordinates[1]] };
}
