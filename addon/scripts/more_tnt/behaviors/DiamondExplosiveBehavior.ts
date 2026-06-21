import { system, ExplosionBeforeEvent } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

export class DiamondExplosiveBehavior extends MoreExplosiveBehavior {
    public execute(eventData: ExplosionBeforeEvent): void {
        const impactedBlocks = eventData.getImpactedBlocks();
        const impactedReplaceableBlocks = impactedBlocks.filter(block => this.replaceableBlocksByMoreExplosiveEffect.includes(block.typeId));

        eventData.setImpactedBlocks([]);
        system.run(() => {
            for (const block of impactedReplaceableBlocks) {
                block.setType("minecraft:diamond_block");
            }
        });
    }
}