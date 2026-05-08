import { UdpSender } from '../udp/sender';
import { PodManager } from './PodManager';
export declare class StandbyManager {
    private standbyTimer;
    private standbyDelay;
    private sender;
    private podManager;
    constructor(sender: UdpSender, podManager: PodManager, standbyDelay: number);
    private startStandbyTimer;
    private cancelStandbyTimer;
    /** Activate standby immediately (e.g. on startup) */
    activateStandby(): Promise<void>;
}
//# sourceMappingURL=StandbyManager.d.ts.map