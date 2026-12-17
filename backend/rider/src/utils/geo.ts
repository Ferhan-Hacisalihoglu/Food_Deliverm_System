const EARTH_RADIUS_KM = 6371;

export function parseCoordinate(value: unknown, min: number, max: number): number | null {
    if (typeof value !== 'string' || value.trim() === '') {
        return null;
    }

    const number = Number(value);
    if (!Number.isFinite(number) || number < min || number > max) {
        return null;
    }

    return number;
}

export function distanceKm(
    start: [number, number],
    end: [number, number]
): number {
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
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
