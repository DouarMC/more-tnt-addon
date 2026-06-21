import { system, ExplosionBeforeEvent } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

export class LightningExplosiveBehavior extends MoreExplosiveBehavior {
    public execute(eventData: ExplosionBeforeEvent): void {
        const impactedBlocks = eventData.getImpactedBlocks();
        const count = Math.min(10, impactedBlocks.length);

        system.run(() => {
            for (let i = 0; i < count; i++) {
                const blockChosen = impactedBlocks[Math.floor(Math.random() * impactedBlocks.length)];
                blockChosen.dimension.spawnEntity("minecraft:lightning_bolt", blockChosen.location);
            }
        });
    }
}