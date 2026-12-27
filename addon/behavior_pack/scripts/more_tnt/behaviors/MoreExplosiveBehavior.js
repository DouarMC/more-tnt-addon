/**
 * Classe abstraite représentant le comportement d'un explosif personnalisé.
 * Chaque type d'explosif doit hériter de cette classe et implémenter la méthode execute() pour définir son comportement lors de l'explosion.
 * Note : les instances de comportement sont partagées (stateless) entre les entités d'un même type.
 */
export class MoreExplosiveBehavior {
    constructor() {
        /**
         * Indique si ce comportement nécessite d'exécuter onTick() à chaque tick tant que l'entité existe.
         * À passer à true uniquement pour les explosifs avec un effet continu (ex: Trou Noir).
         */
        this.needsTick = false;
        /**
         * Ensemble des blocs qui peuvent être remplacés par l'effet de l'explosif.
         */
        this.replaceableBlocksByMoreExplosiveEffect = new Set([
            "minecraft:grass_block",
            "minecraft:dirt",
            "minecraft:sand",
            "minecraft:gravel",
            "minecraft:stone"
        ]);
    }
    /**
     * Code exécuté à chaque tick de la mèche (à override si needsTick vaut true).
     * @param tntEntity L'entité explosive en cours de tick.
     */
    onTick(tntEntity) {
        // Par défaut, rien (la plupart des TNT se contentent de clignoter via le moteur vanilla)
    }
}
