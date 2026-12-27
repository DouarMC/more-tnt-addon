import { ExplosionBeforeEvent, Entity } from "@minecraft/server";

/**
 * Classe abstraite représentant le comportement d'un explosif personnalisé.
 * Chaque type d'explosif doit hériter de cette classe et implémenter la méthode execute() pour définir son comportement lors de l'explosion.
 * Note : les instances de comportement sont partagées (stateless) entre les entités d'un même type.
 */
export abstract class MoreExplosiveBehavior {
    /**
     * Indique si ce comportement nécessite d'exécuter onTick() à chaque tick tant que l'entité existe.
     * À passer à true uniquement pour les explosifs avec un effet continu (ex: Trou Noir).
     */
    public readonly needsTick: boolean = false;

    /**
     * Ensemble des blocs qui peuvent être remplacés par l'effet de l'explosif.
     */
    protected readonly replaceableBlocksByMoreExplosiveEffect: ReadonlySet<string> = new Set([
        "minecraft:grass_block",
        "minecraft:dirt",
        "minecraft:sand",
        "minecraft:gravel",
        "minecraft:stone"
    ]);

    /**
     * Code exécuté à chaque tick de la mèche (à override si needsTick vaut true).
     * @param tntEntity L'entité explosive en cours de tick.
     */
    public onTick(tntEntity: Entity): void {
        // Par défaut, rien (la plupart des TNT se contentent de clignoter via le moteur vanilla)
    }

    /**
     * Méthode abstraite à implémenter pour définir le comportement de l'explosif au moment où il explose.
     * @param eventData Les données de l'événement d'explosion.
     */
    public abstract execute(eventData: ExplosionBeforeEvent): void;
}
