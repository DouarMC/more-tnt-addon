import { system } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";
export class DiamondExplosiveBehavior extends MoreExplosiveBehavior {
    execute(eventData) {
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
