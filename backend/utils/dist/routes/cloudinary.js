"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cloudinary_1 = __importDefault(require("cloudinary"));
const router = express_1.default.Router();
router.post('/upload', async (req, res) => {
    var _a;
    const buffer = (_a = req.body) === null || _a === void 0 ? void 0 : _a.buffer;
    if (typeof buffer !== 'string' || buffer.trim().length === 0) {
        return res.status(400).json({ message: 'A non-empty image buffer is required' });
    }
    try {
        const cloud = await cloudinary_1.default.v2.uploader.upload(buffer);
        return res.status(200).json({ message: 'Image uploaded successfully', data: cloud });
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Image upload failed';
        return res.status(500).json({ message });
    }
});
exports.default = router;
