import { ScriptApi } from "../../main";
import { BlackHoleExplosiveBehavior } from "../behaviors/BlackHoleExplosiveBehavior";
import { DiamondExplosiveBehavior } from "../behaviors/DiamondExplosiveBehavior";
import { IceExplosiveBehavior } from "../behaviors/IceExplosiveBehavior";
import { LightningExplosiveBehavior } from "../behaviors/LightningExplosiveBehavior";
import { MoreExplosiveBehavior } from "../behaviors/MoreExplosiveBehavior";

export class MoreExplosiveBehaviorFactory {
    /**
     * Map qui associe les familles d'entités aux comportements d'explosifs correspondants.
     */
    private static readonly behaviors = new Map<string, MoreExplosiveBehavior>();

    /**
     * Initialise la factory en enregistrant les comportements d'explosifs.
     */
    public static init(): void {
        const namespace = ScriptApi.NAMESPACE;

        this.behaviors.set(`${namespace}:diamond_explosive`, new DiamondExplosiveBehavior());
        this.behaviors.set(`${namespace}:ice_explosive`, new IceExplosiveBehavior());
        this.behaviors.set(`${namespace}:lightning_explosive`, new LightningExplosiveBehavior());
        this.behaviors.set(`${namespace}:black_hole_explosive`, new BlackHoleExplosiveBehavior());
    }

    /**
     * Crée un comportement d'explosif basé sur les familles d'entités fournies.
     * @param entityFamilies Les familles d'entités à partir desquelles créer le comportement.
     * @returns 
     */
    public static create(entityFamilies: string[]): MoreExplosiveBehavior | undefined {
        for (const family of entityFamilies) {
            const behavior = this.behaviors.get(family);
            if (behavior) {
                return behavior;
            }
        }

        return undefined;
    }
}