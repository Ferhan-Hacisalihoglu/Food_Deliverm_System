import { User } from '../models/user.model';

export const TOKEN_VERSION_MODULO = 256;

export function normalizeTokenVersion(value: unknown): number {
    const numeric = Number(value);

    if (!Number.isFinite(numeric)) {
        return 0;
    }

    return ((Math.trunc(numeric) % TOKEN_VERSION_MODULO) + TOKEN_VERSION_MODULO) % TOKEN_VERSION_MODULO;
}

export function nextTokenVersion(current: unknown): number {
    return (normalizeTokenVersion(current) + 1) % TOKEN_VERSION_MODULO;
}

export async function advanceTokenVersion(userId: string): Promise<number> {
    const user = await User.findByIdAndUpdate(
        userId,
        [{
            $set: {
                tokenVersion: {
                    $mod: [
                        { $add: [{ $ifNull: ['$tokenVersion', 0] }, 1] },
                        TOKEN_VERSION_MODULO
                    ]
                }
            }
        }] as any,
        { returnDocument: 'after', updatePipeline: true } as any
    );

    if (!user) {
        throw new Error('User not found');
    }

    return normalizeTokenVersion((user as { tokenVersion?: number }).tokenVersion);
}
