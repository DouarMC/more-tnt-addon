import { BlockCustomComponentRegistration } from "../../lib/core/BlockCustomComponentRegistration";
import { MoreExplosiveSystem } from "../../more_tnt/systems/MoreExplosiveSystem";

/**
 * Représente le composant personnalisé "more_tnt_activation" qui est attaché aux blocs de TNT dans le jeu. Ce composant écoute les mises à jour de redstone et déclenche l'activation de la TNT lorsqu'un signal de redstone est reçu.
 */
export class BlockMoreTntActivationComponent extends BlockCustomComponentRegistration {
    public constructor() {
        super(
            "douarmc_more_tnt:more_tnt_activation",
            {
                onRedstoneUpdate(eventData) {
                    const {block, powerLevel} = eventData;
                    if (powerLevel > 0) {
                        MoreExplosiveSystem.spawnTnt(block);
                    }
                }
            }
        )
    }
}