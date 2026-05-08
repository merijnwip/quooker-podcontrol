import { EventEmitter } from 'events';
import { PodConfig } from '../config';
import { UdpSender } from '../udp/sender';
export type PodState = 'idle' | 'occupied';
export type LedColor = 'red' | 'blue' | 'off';
export interface PodStatus {
    id: number;
    name: string;
    state: PodState;
    ledColor: LedColor;
    lastActivity: Date | null;
}
export declare class PodManager extends EventEmitter {
    private pods;
    private podConfigs;
    private inactivityTimers;
    private touchInactivityTimeout;
    private sender;
    private triggerSender;
    private sensorToPod;
    private touchToPod;
    private isStandby;
    private lastTriggerSent;
    private presenceTriggerCooldown;
    private podTriggerMessages;
    private podIdleTriggerMessages;
    constructor(podConfigs: PodConfig[], sender: UdpSender, triggerSender: UdpSender, touchInactivityTimeout: number, presenceTriggerCooldown: number);
    setStandby(value: boolean): void;
    getIsStandby(): boolean;
    getAllStatuses(): PodStatus[];
    getPodStatus(podId: number): PodStatus | undefined;
    isAllIdle(): boolean;
    /** Handle an incoming UDP message. Returns true if it was recognized. */
    handleMessage(data: string): Promise<boolean>;
    private handleDoorTrigger;
    private handleTouchActivity;
    private resetInactivityTimer;
    private handleInactivityTimeout;
    resetToStandby(): Promise<void>;
    private delay;
    private maybeSendPresenceTrigger;
    private sendIdleTrigger;
}
//# sourceMappingURL=PodManager.d.ts.map