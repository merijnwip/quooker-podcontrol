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
exports.UdpListener = void 0;
const dgram = __importStar(require("dgram"));
const events_1 = require("events");
class UdpListener extends events_1.EventEmitter {
    constructor(port) {
        super();
        this.port = port;
        this.socket = dgram.createSocket('udp4');
        this.socket.on('message', (msg, rinfo) => {
            const message = {
                data: msg.toString().trim(),
                remoteAddress: rinfo.address,
                remotePort: rinfo.port,
                timestamp: new Date(),
            };
            this.emit('message', message);
        });
        this.socket.on('error', (err) => {
            console.error(`[UDP Listener] Error: ${err.message}`);
            this.emit('error', err);
        });
    }
    start() {
        return new Promise((resolve, reject) => {
            this.socket.bind(this.port, () => {
                console.log(`[UDP Listener] Listening on port ${this.port}`);
                resolve();
            });
            this.socket.once('error', reject);
        });
    }
    stop() {
        this.socket.close();
        console.log('[UDP Listener] Stopped');
    }
}
exports.UdpListener = UdpListener;
//# sourceMappingURL=listener.js.map