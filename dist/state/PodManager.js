"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PodManager = void 0;
const events_1 = require("events");
const config_1 = require("../config");
class PodManager extends events_1.EventEmitter {
    constructor(podConfigs, sender, triggerSender, touchInactivityTimeout, presenceTriggerCooldown) {
        super();
        this.pods = new Map();
        this.inactivityTimers = new Map();
        this.sensorToPod = new Map();
        this.touchToPod = new Map();
        this.isStandby = true;
        this.lastTriggerSent = new Map();
        this.podTriggerMessages = new Map();
        this.podIdleTriggerMessages = new Map();
        this.podConfigs = podConfigs;
        this.sender = sender;
        this.triggerSender = triggerSender;
        this.touchInactivityTimeout = touchInactivityTimeout;
        this.presenceTriggerCooldown = presenceTriggerCooldown;
        for (const config of podConfigs) {
            this.pods.set(config.id, {
                id: config.id,
                name: config.name,
                state: 'idle',
                ledColor: 'off',
                lastActivity: null,
            });
            this.sensorToPod.set(config.sensorTrigger, config.id);
            if (config.presenceTrigger) {
                this.podTriggerMessages.set(config.id, config.presenceTrigger);
            }
            if (config.idleTrigger) {
                this.podIdleTriggerMessages.set(config.id, config.idleTrigger);
            }
            for (const touchMsg of (0, config_1.getPodTouchMessages)(config)) {
                this.touchToPod.set(touchMsg, config.id);
            }
        }
    }
    setStandby(value) {
        this.isStandby = value;
    }
    getIsStandby() {
        return this.isStandby;
    }
    getAllStatuses() {
        return Array.from(this.pods.values());
    }
    getPodStatus(podId) {
        return this.pods.get(podId);
    }
    isAllIdle() {
        return Array.from(this.pods.values()).every(p => p.state === 'idle');
    }
    /** Handle an incoming UDP message. Returns true if it was recognized. */
    async handleMessage(data) {
        // Check if it's a door sensor trigger
        const sensorPodId = this.sensorToPod.get(data);
        if (sensorPodId !== undefined) {
            await this.handleDoorTrigger(sensorPodId);
            return true;
        }
        // Check if it's a touch screen message
        const touchPodId = this.touchToPod.get(data);
        if (touchPodId !== undefined) {
            this.handleTouchActivity(touchPodId);
            return true;
        }
        return false;
    }
    async handleDoorTrigger(podId) {
        const pod = this.pods.get(podId);
        if (!pod)
            return;
        const wasStandby = this.isStandby;
        const wasIdle = pod.state === 'idle';
        // Set pod to occupied
        pod.state = 'occupied';
        pod.lastActivity = new Date();
        this.resetInactivityTimer(podId);
        console.log(`[PodManager] Pod ${podId} (${pod.name}): Door trigger → OCCUPIED`);
        // Send presence trigger on state transition (idle/standby → occupied)
        if (wasIdle || wasStandby) {
            await this.maybeSendPresenceTrigger(podId);
        }
        if (wasStandby) {
            // Transitioning out of standby
            this.isStandby = false;
            this.emit('standby-exit');
            // Turn off chase
            await this.sender.send('summary-chase-off');
            console.log(`[PodManager] Chase turned off`);
            // Wait 1 second before starting staggered effect
            await this.delay(1000);
            // Staggered ripple: triggered pod first (red), then outward by distance (blue)
            const allPodIds = Array.from(this.pods.keys()).sort((a, b) => a - b);
            // Group pods by distance from triggered pod
            const distanceGroups = new Map();
            for (const id of allPodIds) {
                const dist = Math.abs(id - podId);
                if (!distanceGroups.has(dist)) {
                    distanceGroups.set(dist, []);
                }
                distanceGroups.get(dist).push(id);
            }
            // Sort distances and activate in order
            const distances = Array.from(distanceGroups.keys()).sort((a, b) => a - b);
            for (let i = 0; i < distances.length; i++) {
                const group = distanceGroups.get(distances[i]);
                for (const id of group) {
                    const p = this.pods.get(id);
                    if (p.state === 'occupied') {
                        p.ledColor = 'red';
                        await this.sender.send(`summary${id}-red`);
                    }
                    else {
                        p.ledColor = 'blue';
                        await this.sender.send(`summary${id}-blue`);
                    }
                }
                this.emit('pod-changed', this.pods.get(group[0]));
                // Delay between groups (except after the last one)
                if (i < distances.length - 1) {
                    await this.delay(500);
                }
            }
        }
        else if (wasIdle) {
            // Already active, just set this pod to red
            pod.ledColor = 'red';
            await this.sender.send(`summary${podId}-red`);
        }
        else {
            // Pod was already occupied, just reset the timer (already done above)
        }
        this.emit('pod-changed', pod);
    }
    handleTouchActivity(podId) {
        const pod = this.pods.get(podId);
        if (!pod)
            return;
        // Only track activity if pod is occupied
        if (pod.state !== 'occupied') {
            // If we get touch activity but pod isn't occupied, auto-activate it
            // This handles cases where the door sensor was missed
            console.log(`[PodManager] Pod ${podId} (${pod.name}): Touch activity on idle pod, auto-activating`);
            this.handleDoorTrigger(podId);
            return;
        }
        pod.lastActivity = new Date();
        this.resetInactivityTimer(podId);
        this.emit('pod-activity', pod);
    }
    resetInactivityTimer(podId) {
        const existing = this.inactivityTimers.get(podId);
        if (existing) {
            clearTimeout(existing);
        }
        const timer = setTimeout(() => {
            this.handleInactivityTimeout(podId);
        }, this.touchInactivityTimeout);
        this.inactivityTimers.set(podId, timer);
    }
    async handleInactivityTimeout(podId) {
        const pod = this.pods.get(podId);
        if (!pod || pod.state === 'idle')
            return;
        pod.state = 'idle';
        pod.ledColor = 'blue';
        this.lastTriggerSent.delete(podId);
        console.log(`[PodManager] Pod ${podId} (${pod.name}): Inactivity timeout → IDLE`);
        await this.sender.send(`summary${podId}-blue`);
        await this.sendIdleTrigger(podId);
        this.emit('pod-changed', pod);
        // Check if all pods are now idle
        if (this.isAllIdle()) {
            console.log(`[PodManager] All pods idle, starting standby timer`);
            this.emit('all-idle');
        }
    }
    async resetToStandby() {
        console.log(`[PodManager] Manual reset to standby`);
        // Clear all inactivity timers
        for (const [id, timer] of this.inactivityTimers) {
            clearTimeout(timer);
        }
        this.inactivityTimers.clear();
        this.lastTriggerSent.clear();
        // Reset all pods to idle
        for (const [id, pod] of this.pods) {
            pod.state = 'idle';
            pod.ledColor = 'off';
            pod.lastActivity = null;
        }
        // Enter standby
        this.isStandby = true;
        await this.sender.send('summary-chase-blue');
        this.emit('standby-entered');
    }
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    async maybeSendPresenceTrigger(podId) {
        const triggerMsg = this.podTriggerMessages.get(podId);
        if (!triggerMsg)
            return;
        const now = Date.now();
        const lastSent = this.lastTriggerSent.get(podId) || 0;
        if (now - lastSent >= this.presenceTriggerCooldown) {
            this.lastTriggerSent.set(podId, now);
            await this.triggerSender.send(triggerMsg);
            console.log(`[PodManager] Pod ${podId}: Presence trigger sent: "${triggerMsg}"`);
        }
        else {
            const remaining = Math.ceil((this.presenceTriggerCooldown - (now - lastSent)) / 1000);
            console.log(`[PodManager] Pod ${podId}: Presence trigger suppressed (cooldown: ${remaining}s remaining)`);
        }
    }
    async sendIdleTrigger(podId) {
        const idleMsg = this.podIdleTriggerMessages.get(podId);
        if (!idleMsg)
            return;
        await this.triggerSender.send(idleMsg);
        console.log(`[PodManager] Pod ${podId}: Idle trigger sent: "${idleMsg}"`);
    }
}
exports.PodManager = PodManager;
//# sourceMappingURL=PodManager.js.map