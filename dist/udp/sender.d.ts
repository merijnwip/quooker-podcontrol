export declare class UdpSender {
    private socket;
    private broadcastAddress;
    private port;
    private ready;
    constructor(broadcastAddress: string, port: number);
    send(command: string): Promise<void>;
    stop(): void;
}
//# sourceMappingURL=sender.d.ts.map