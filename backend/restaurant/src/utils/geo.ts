const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
    return degrees * Math.PI / 180;
}

export function calculateDistanceKm(
    start: [number, number],
    end: [number, number]
): number {
    const [startLongitude, startLatitude] = start;
    const [endLongitude, endLatitude] = end;
    const latitudeDelta = toRadians(endLatitude - startLatitude);
    const longitudeDelta = toRadians(endLongitude - startLongitude);
    const value =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(toRadians(startLatitude)) *
        Math.cos(toRadians(endLatitude)) *
        Math.sin(longitudeDelta / 2) ** 2;

    return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function isCoordinatePair(value: unknown): value is [number, number] {
    return (
        Array.isArray(value) &&
        value.length === 2 &&
        typeof value[0] === 'number' &&
        Number.isFinite(value[0]) &&
        value[0] >= -180 &&
        value[0] <= 180 &&
        typeof value[1] === 'number' &&
        Number.isFinite(value[1]) &&
        value[1] >= -90 &&
        value[1] <= 90
    );
}
