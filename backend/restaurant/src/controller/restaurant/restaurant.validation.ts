import { isValidObjectId } from 'mongoose';
import type { RestaurantLocation } from '../../models/restaurant.model';

export function parseLocation(value: unknown): RestaurantLocation | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return null;
    }

    const location = value as Record<string, unknown>;
    const coordinates = location.coordinates;

    if (
        location.type !== 'Point' ||
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        typeof coordinates[0] !== 'number' ||
        typeof coordinates[1] !== 'number' ||
        !Number.isFinite(coordinates[0]) ||
        !Number.isFinite(coordinates[1]) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90 ||
        (location.formattedAddress !== undefined && typeof location.formattedAddress !== 'string')
    ) {
        return null;
    }

    return {
        type: 'Point',
        coordinates: [coordinates[0], coordinates[1]],
        ...(typeof location.formattedAddress === 'string'
            ? { formattedAddress: location.formattedAddress }
            : {})
    };
}

export function parseCoordinate(value: unknown, min: number, max: number): number | null {
    if (typeof value !== 'string' || value.trim() === '') {
        return null;
    }

    const coordinate = Number(value);

    if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) {
        return null;
    }

    return coordinate;
}

export function isValidRestaurantId(id: unknown): id is string {
    return typeof id === 'string' && isValidObjectId(id);
}
