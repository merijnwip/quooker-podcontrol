import { EventEmitter } from 'events';
export interface UdpMessage {
    data: string;
    remoteAddress: string;
    remotePort: number;
    timestamp: Date;
}
export declare class UdpListener extends EventEmitter {
    private socket;
    private port;
    constructor(port: number);
    start(): Promise<void>;
    stop(): void;
}
//# sourceMappingURL=listener.d.ts.map