import { system, ExplosionBeforeEvent } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

export class IceExplosiveBehavior extends MoreExplosiveBehavior {
    public execute(eventData: ExplosionBeforeEvent): void {
        const impactedBlocks = eventData.getImpactedBlocks();
        const impactedReplaceableBlocks = impactedBlocks.filter(block => this.replaceableBlocksByMoreExplosiveEffect.includes(block.typeId));

        eventData.setImpactedBlocks([]);
        system.run(() => {
            for (const block of impactedReplaceableBlocks) {
                const randomValue = Math.random();
                if (randomValue < 0.5) {
                    block.setType("minecraft:ice");
                } else if (randomValue < 0.85) {
                    block.setType("minecraft:packed_ice");
                } else {
                    block.setType("minecraft:blue_ice");
                }
            }
        });
    }
}