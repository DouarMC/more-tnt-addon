export class MoreExplosiveBehavior {
    constructor() {
        this.replaceableBlocksByMoreExplosiveEffect = [
            "minecraft:grass_block",
            "minecraft:dirt",
            "minecraft:sand",
            "minecraft:gravel",
            "minecraft:stone"
        ];
    }
    /**
     * Code exécuté à chaque tick de la mèche (à override si besoin, ex: Trou Noir)
     */
    onTick(tntEntity) {
        // Par défaut, rien (la plupart des TNT se contentent de clignoter via le moteur vanilla)
    }
}
