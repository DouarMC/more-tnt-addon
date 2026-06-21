import { ExplosionBeforeEvent, Entity } from "@minecraft/server";

export abstract class MoreExplosiveBehavior {
    protected readonly replaceableBlocksByMoreExplosiveEffect = [
        "minecraft:grass_block",
        "minecraft:dirt",
        "minecraft:sand",
        "minecraft:gravel",
        "minecraft:stone"
    ]

    /**
     * Code exécuté à chaque tick de la mèche (à override si besoin, ex: Trou Noir)
     */
    public onTick(tntEntity: Entity): void {
        // Par défaut, rien (la plupart des TNT se contentent de clignoter via le moteur vanilla)
    }

    abstract execute(eventData : ExplosionBeforeEvent): void;
}