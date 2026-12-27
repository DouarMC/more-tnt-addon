import { system, ExplosionBeforeEvent } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

/**
 * Comportement d'explosif de diamants qui transforme les blocs impactés par l'explosion en blocs de diamant.
 */
export class DiamondExplosiveBehavior extends MoreExplosiveBehavior {
    public execute(eventData: ExplosionBeforeEvent): void {
        const impactedBlocks = eventData.getImpactedBlocks();
        const impactedReplaceableBlocks = impactedBlocks.filter(
            block => block.isValid && this.replaceableBlocksByMoreExplosiveEffect.has(block.typeId)
        );

        eventData.setImpactedBlocks([]);
        system.run(() => {
            for (const block of impactedReplaceableBlocks) {
                if (! block.isValid) {
                    continue;
                }

                block.setType("minecraft:diamond_block");
            }
        });
    }
}
