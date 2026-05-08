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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardServer = void 0;
const express_1 = __importDefault(require("express"));
const http = __importStar(require("http"));
const path = __importStar(require("path"));
const ws_1 = require("ws");
const config_1 = require("../config");
class DashboardServer {
    constructor(podManager, port) {
        this.udpLog = [];
        this.maxLogEntries = 50;
        this.podManager = podManager;
        this.port = port;
        this.app = (0, express_1.default)();
        this.app.use(express_1.default.json());
        this.server = http.createServer(this.app);
        this.wss = new ws_1.WebSocketServer({ server: this.server });
        // Serve static files (resolve from project root / cwd)
        this.app.use(express_1.default.static(path.join(process.cwd(), 'public')));
        // API endpoint for initial state
        this.app.get('/api/state', (_req, res) => {
            res.json({
                pods: this.podManager.getAllStatuses(),
                isStandby: this.podManager.getIsStandby(),
                log: this.udpLog,
            });
        });
        // Settings API
        this.app.get('/api/settings', (_req, res) => {
            try {
                const config = (0, config_1.loadConfig)();
                res.json(config);
            }
            catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
        this.app.post('/api/settings', (req, res) => {
            try {
                const config = req.body;
                // Validate
                if (!config.listenPort || !config.sendPort || !config.broadcastAddress) {
                    res.status(400).json({ error: 'Missing required network fields' });
                    return;
                }
                if (!config.pods || config.pods.length === 0) {
                    res.status(400).json({ error: 'At least one pod is required' });
                    return;
                }
                for (const pod of config.pods) {
                    if (!pod.id || !pod.name || !pod.sensorTrigger || !pod.touchUdpMessages) {
                        res.status(400).json({ error: `Pod ${pod.id || '?'} missing required fields` });
                        return;
                    }
                }
                (0, config_1.saveConfig)(config);
                res.json({ success: true, message: 'Settings saved. Server restarting...' });
                // Auto-restart: exit after response is sent; the bat loop will restart us
                setTimeout(() => process.exit(0), 1000);
            }
            catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
        // Reset to standby API
        this.app.post('/api/reset-standby', async (_req, res) => {
            try {
                await this.podManager.resetToStandby();
                res.json({ success: true });
            }
            catch (err) {
                res.status(500).json({ error: err.message });
            }
        });
        // WebSocket connections
        this.wss.on('connection', (ws) => {
            // Send current state on connect
            ws.send(JSON.stringify({
                type: 'state',
                pods: this.podManager.getAllStatuses(),
                isStandby: this.podManager.getIsStandby(),
                log: this.udpLog,
            }));
        });
        // Listen for pod events
        this.podManager.on('pod-changed', () => this.broadcastState());
        this.podManager.on('pod-activity', () => this.broadcastState());
        this.podManager.on('standby-entered', () => this.broadcastState());
        this.podManager.on('standby-exit', () => this.broadcastState());
    }
    addLogEntry(direction, message) {
        const entry = {
            timestamp: new Date().toISOString(),
            direction,
            message,
        };
        this.udpLog.unshift(entry);
        if (this.udpLog.length > this.maxLogEntries) {
            this.udpLog.pop();
        }
        this.broadcastLog(entry);
    }
    broadcastState() {
        const data = JSON.stringify({
            type: 'state',
            pods: this.podManager.getAllStatuses(),
            isStandby: this.podManager.getIsStandby(),
        });
        for (const client of this.wss.clients) {
            if (client.readyState === ws_1.WebSocket.OPEN) {
                client.send(data);
            }
        }
    }
    broadcastLog(entry) {
        const data = JSON.stringify({
            type: 'log',
            entry,
        });
        for (const client of this.wss.clients) {
            if (client.readyState === ws_1.WebSocket.OPEN) {
                client.send(data);
            }
        }
    }
    start() {
        return new Promise((resolve) => {
            this.server.listen(this.port, () => {
                console.log(`[Dashboard] Running at http://localhost:${this.port}`);
                resolve();
            });
        });
    }
}
exports.DashboardServer = DashboardServer;
//# sourceMappingURL=server.js.map