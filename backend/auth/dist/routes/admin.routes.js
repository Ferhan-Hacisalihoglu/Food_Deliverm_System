"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requireAuth_1 = __importDefault(require("../middleware/requireAuth"));
const requireRole_1 = __importDefault(require("../middleware/requireRole"));
const getUsers_controller_1 = require("../controllers/admin/getUsers.controller");
const router = (0, express_1.Router)();
router.get('/users', requireAuth_1.default, (0, requireRole_1.default)('admin'), getUsers_controller_1.getUsersHandler);
exports.default = router;
