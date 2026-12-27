import { Block } from "@minecraft/server";
import { BlockCustomComponentRegistration } from "../../lib/core/BlockCustomComponentRegistration";
import { ScriptApi } from "../../main";
import { MoreExplosiveSystem } from "../../more_tnt/systems/MoreExplosiveSystem";

/**
 * Représente le composant personnalisé "more_tnt_activation" attaché aux blocs de More TNT.
 * Déclenche l'activation de la TNT lorsqu'elle reçoit un signal de redstone ou qu'elle est au contact du feu ou de la lave.
 */
export class BlockMoreTntActivationComponent extends BlockCustomComponentRegistration {
    /**
     * Ensemble des identifiants de blocs capables d'allumer une TNT adjacente lors d'un random tick.
     */
    private static readonly IGNITING_BLOCK_IDS: ReadonlySet<string> = new Set([
        "minecraft:fire",
        "minecraft:soul_fire",
        "minecraft:lava",
        "minecraft:flowing_lava"
    ]);

    public constructor() {
        super(
            `${ScriptApi.NAMESPACE}:more_tnt_activation`,
            {
                onRedstoneUpdate(eventData) {
                    const { block, powerLevel } = eventData;
                    if (powerLevel > 0) {
                        const moreExplosiveSystem = ScriptApi.get(MoreExplosiveSystem);
                        moreExplosiveSystem.spawnTnt(block);
                    }
                },

                onRandomTick(eventData) {
                    const { block } = eventData;
                    if (! block.isValid || ! BlockMoreTntActivationComponent.isAdjacentToIgnitingBlock(block)) {
                        return;
                    }

                    const moreExplosiveSystem = ScriptApi.get(MoreExplosiveSystem);
                    moreExplosiveSystem.spawnTnt(block);
                }
            }
        );
    }

    /**
     * Vérifie si l'un des 6 blocs adjacents au bloc donné peut l'enflammer (feu ou lave).
     * @param block Le bloc TNT à vérifier.
     * @returns true si un bloc adjacent est du feu ou de la lave, false sinon.
     */
    private static isAdjacentToIgnitingBlock(block: Block): boolean {
        const adjacentBlocks: Array<Block | undefined> = [
            block.above(),
            block.below(),
            block.north(),
            block.south(),
            block.east(),
            block.west()
        ];

        for (const adjacentBlock of adjacentBlocks) {
            if (adjacentBlock && this.IGNITING_BLOCK_IDS.has(adjacentBlock.typeId)) {
                return true;
            }
        }

        return false;
    }
}
