export interface PodConfig {
    id: number;
    name: string;
    sensorTrigger: string;
    touchUdpMessages: string;
    presenceTrigger?: string;
    idleTrigger?: string;
}
export interface AppConfig {
    listenPort: number;
    sendPort: number;
    broadcastAddress: string;
    triggerBroadcastAddress: string;
    dashboardPort: number;
    touchInactivityTimeout: number;
    standbyDelay: number;
    presenceTriggerCooldown: number;
    pods: PodConfig[];
}
export declare function loadConfig(): AppConfig;
export declare function getPodTouchMessages(pod: PodConfig): string[];
export declare function saveConfig(config: AppConfig): void;
export declare function getConfigPath(): string;
//# sourceMappingURL=config.d.ts.map