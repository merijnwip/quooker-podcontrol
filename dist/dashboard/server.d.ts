import { PodManager } from '../state/PodManager';
export interface LogEntry {
    timestamp: string;
    direction: 'in' | 'out';
    message: string;
}
export declare class DashboardServer {
    private app;
    private server;
    private wss;
    private podManager;
    private port;
    private udpLog;
    private maxLogEntries;
    constructor(podManager: PodManager, port: number);
    addLogEntry(direction: 'in' | 'out', message: string): void;
    private broadcastState;
    private broadcastLog;
    start(): Promise<void>;
}
//# sourceMappingURL=server.d.ts.map