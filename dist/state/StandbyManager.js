"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StandbyManager = void 0;
class StandbyManager {
    constructor(sender, podManager, standbyDelay) {
        this.standbyTimer = null;
        this.sender = sender;
        this.podManager = podManager;
        this.standbyDelay = standbyDelay;
        // Listen for all-idle event from PodManager
        this.podManager.on('all-idle', () => {
            this.startStandbyTimer();
        });
        // Listen for standby-exit event (a pod was activated)
        this.podManager.on('standby-exit', () => {
            this.cancelStandbyTimer();
        });
        // Also cancel timer if a pod changes while timer is running
        this.podManager.on('pod-changed', () => {
            if (!this.podManager.isAllIdle()) {
                this.cancelStandbyTimer();
            }
        });
    }
    startStandbyTimer() {
        this.cancelStandbyTimer();
        console.log(`[StandbyManager] Starting ${this.standbyDelay / 1000}s standby timer`);
        this.standbyTimer = setTimeout(async () => {
            console.log(`[StandbyManager] Standby timer fired → activating chase`);
            this.podManager.setStandby(true);
            await this.sender.send('summary-chase-blue');
            this.podManager.emit('standby-entered');
        }, this.standbyDelay);
    }
    cancelStandbyTimer() {
        if (this.standbyTimer) {
            clearTimeout(this.standbyTimer);
            this.standbyTimer = null;
            console.log(`[StandbyManager] Standby timer cancelled`);
        }
    }
    /** Activate standby immediately (e.g. on startup) */
    async activateStandby() {
        console.log(`[StandbyManager] Activating standby (chase mode)`);
        this.podManager.setStandby(true);
        await this.sender.send('summary-chase-blue');
        this.podManager.emit('standby-entered');
    }
}
exports.StandbyManager = StandbyManager;
//# sourceMappingURL=StandbyManager.js.map