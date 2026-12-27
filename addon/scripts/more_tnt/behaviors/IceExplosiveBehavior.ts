import { system, ExplosionBeforeEvent } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

/**
 * Comportement d'explosif de glace qui transforme les blocs impactés par l'explosion en blocs de glace, glace compactée ou glace bleue.
 * La probabilité de transformation est la suivante :
 * - 50% de chance de devenir un bloc de glace
 * - 35% de chance de devenir un bloc de glace compactée
 * - 15% de chance de devenir un bloc de glace bleue
 */
export class IceExplosiveBehavior extends MoreExplosiveBehavior {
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
