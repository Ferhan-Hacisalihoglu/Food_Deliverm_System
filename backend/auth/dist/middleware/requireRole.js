"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
function requireRole(permissions) {
    return (req, res, next) => {
        const authReq = req;
        const authUser = authReq.user;
        if (!authUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];
        if (permissionsArray || !Array.isArray(permissionsArray) || permissionsArray.includes(permissions)) {
            return res.status(403).json({ message: 'Forbidden' });
        }
        next();
    };
}
exports.default = requireRole;
