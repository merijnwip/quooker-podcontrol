"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("./config");
const listener_1 = require("./udp/listener");
const sender_1 = require("./udp/sender");
const PodManager_1 = require("./state/PodManager");
const StandbyManager_1 = require("./state/StandbyManager");
const server_1 = require("./dashboard/server");
async function main() {
    console.log('=== Quooker Pod Control Server ===');
    console.log(`Started at ${new Date().toISOString()}\n`);
    // Load config
    const config = (0, config_1.loadConfig)();
    console.log(`[Config] Loaded ${config.pods.length} pods`);
    console.log(`[Config] Listen port: ${config.listenPort}, Send port: ${config.sendPort}`);
    console.log(`[Config] Broadcast: ${config.broadcastAddress}, Trigger broadcast: ${config.triggerBroadcastAddress}`);
    console.log(`[Config] Touch inactivity: ${config.touchInactivityTimeout / 1000}s, Standby delay: ${config.standbyDelay / 1000}s, Trigger cooldown: ${config.presenceTriggerCooldown / 1000}s`);
    for (const pod of config.pods) {
        console.log(`[Config] Pod ${pod.id}: "${pod.name}" | sensor: ${pod.sensorTrigger} | touch: ${pod.touchUdpMessages}`);
    }
    console.log('');
    // Create UDP senders
    const sender = new sender_1.UdpSender(config.broadcastAddress, config.sendPort);
    const triggerSender = new sender_1.UdpSender(config.triggerBroadcastAddress, config.sendPort);
    // Create pod manager
    const podManager = new PodManager_1.PodManager(config.pods, sender, triggerSender, config.touchInactivityTimeout, config.presenceTriggerCooldown);
    // Create standby manager
    const standbyManager = new StandbyManager_1.StandbyManager(sender, podManager, config.standbyDelay);
    // Create dashboard
    const dashboard = new server_1.DashboardServer(podManager, config.dashboardPort);
    // Wrap senders to log outgoing messages
    const originalSend = sender.send.bind(sender);
    sender.send = async (command) => {
        await originalSend(command);
        dashboard.addLogEntry('out', command);
    };
    const originalTriggerSend = triggerSender.send.bind(triggerSender);
    triggerSender.send = async (command) => {
        await originalTriggerSend(command);
        dashboard.addLogEntry('out', `[trigger] ${command}`);
    };
    // Create UDP listener
    const listener = new listener_1.UdpListener(config.listenPort);
    listener.on('message', async (msg) => {
        dashboard.addLogEntry('in', msg.data);
        const handled = await podManager.handleMessage(msg.data);
        if (!handled) {
            console.log(`[Main] Unrecognized UDP message: "${msg.data}" from ${msg.remoteAddress}:${msg.remotePort}`);
        }
    });
    // Start everything
    await listener.start();
    await dashboard.start();
    // Wait for other services (splitter, LED controller) to be ready before sending chase
    console.log('[Main] Waiting 5s for other services to be ready...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    // Start in standby mode
    await standbyManager.activateStandby();
    console.log('\n[Main] System ready. Waiting for pod activity...\n');
    // Handle graceful shutdown
    process.on('SIGINT', () => {
        console.log('\n[Main] Shutting down...');
        listener.stop();
        sender.stop();
        triggerSender.stop();
        process.exit(0);
    });
    process.on('SIGTERM', () => {
        console.log('\n[Main] Shutting down...');
        listener.stop();
        sender.stop();
        triggerSender.stop();
        process.exit(0);
    });
}
main().catch((err) => {
    console.error('[Main] Fatal error:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map