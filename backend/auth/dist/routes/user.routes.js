"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requireAuth_1 = __importDefault(require("../middleware/requireAuth"));
const getMe_controller_1 = require("../controllers/user/getMe.controller");
const router = (0, express_1.Router)();
router.get('/me', requireAuth_1.default, getMe_controller_1.getMeHandler);
exports.default = router;
