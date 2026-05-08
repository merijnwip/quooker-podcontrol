"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
exports.getPodTouchMessages = getPodTouchMessages;
exports.saveConfig = saveConfig;
exports.getConfigPath = getConfigPath;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
function loadConfig() {
    const configPath = path.resolve(process.cwd(), 'config.json');
    if (!fs.existsSync(configPath)) {
        throw new Error(`Config file not found at ${configPath}`);
    }
    const raw = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(raw);
    // Validate required fields
    if (!config.listenPort || !config.sendPort || !config.broadcastAddress) {
        throw new Error('Config missing required network fields (listenPort, sendPort, broadcastAddress)');
    }
    if (!config.pods || config.pods.length === 0) {
        throw new Error('Config must define at least one pod');
    }
    for (const pod of config.pods) {
        if (!pod.id || !pod.name || !pod.sensorTrigger || !pod.touchUdpMessages) {
            throw new Error(`Pod ${pod.id || '?'} missing required fields (id, name, sensorTrigger, touchUdpMessages)`);
        }
    }
    return config;
}
function getPodTouchMessages(pod) {
    return pod.touchUdpMessages.split(',').map(s => s.trim()).filter(s => s.length > 0);
}
function saveConfig(config) {
    const configPath = path.resolve(process.cwd(), 'config.json');
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}
function getConfigPath() {
    return path.resolve(process.cwd(), 'config.json');
}
//# sourceMappingURL=config.js.map