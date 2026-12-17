declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email: string;
                role?: unknown;
                roleName?: string | null;
                permissions?: string[];
            };
        }
    }
}

export {};
