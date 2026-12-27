import { ExplosionBeforeEvent, Entity, MolangVariableMap, Dimension, Vector3, Player, GameMode } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

/**
 * Classe représentant le comportement d'un explosif de type "trou noir".
 * Ce comportement attire les entités alentour vers le centre de l'explosif et génère des particules "minecraft:portal_directional" autour.
 */
export class BlackHoleExplosiveBehavior extends MoreExplosiveBehavior {
    public override readonly needsTick: boolean = true;

    /**
     * Rayon d'attraction des entités autour du trou noir (en blocs).
     */
    private static readonly PULL_RADIUS = 12;

    /**
     * Force d'attraction appliquée aux entités (en unités de vitesse par tick).
     */
    private static readonly PULL_FORCE = 0.12;

    /**
     * Nombre de particules "minecraft:portal_directional" générées par tick autour du trou noir.
     */
    private static readonly PARTICLES_PER_TICK = 4;

    /**
     * Méthode appelée à chaque tick pour appliquer l'effet de trou noir.
     * @param tntEntity L'entité TNT qui a été activée.
     */
    public override onTick(tntEntity: Entity): void {
        if (! tntEntity.isValid) {
            return;
        }

        const dimension = tntEntity.dimension;
        const centerLocation = {
            x: tntEntity.location.x,
            y: tntEntity.location.y + 0.5,
            z: tntEntity.location.z
        };

        // Attraction des entités alentour
        const entities = dimension.getEntities({
            location: centerLocation,
            maxDistance: BlackHoleExplosiveBehavior.PULL_RADIUS
        });

        for (const entity of entities) {
            if (entity.id === tntEntity.id || ! entity.isValid) {
                continue;
            }

            if (entity instanceof Player && entity.getGameMode() === GameMode.Spectator) {
                continue;
            }

            const entityLocation = entity.location;
            const dx = centerLocation.x - entityLocation.x;
            const dy = centerLocation.y - entityLocation.y;
            const dz = centerLocation.z - entityLocation.z;
            const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

            if (distance > 0.2) {
                const forceFactor = (1 - (distance / BlackHoleExplosiveBehavior.PULL_RADIUS)) * BlackHoleExplosiveBehavior.PULL_FORCE;
                try {
                    entity.applyImpulse({
                        x: (dx / distance) * forceFactor,
                        y: (dy / distance) * forceFactor + 0.04,
                        z: (dz / distance) * forceFactor
                    });
                } catch {
                    // Sécurité pour les entités sans physique (ex: tableaux, cadres, cristaux)
                }
            }
        }

        // Particules minecraft:portal_directional équilibrées autour
        for (let i = 0; i < BlackHoleExplosiveBehavior.PARTICLES_PER_TICK; i++) {
            this.spawnPortalParticle(dimension, centerLocation);
        }
    }

    /**
     * Méthode qui fait apparaître une particule "minecraft:portal_directional" autour du centre de l'explosif.
     * La particule est générée à une distance aléatoire entre 2.5 et PULL_RADIUS blocs du centre, avec une distribution sphérique uniforme.
     * La particule se déplace ensuite vers le centre de l'explosif.
     * @param dimension La dimension dans laquelle la particule doit être générée.
     * @param center Le centre de l'explosif (position de l'entité TNT).
     */
    private spawnPortalParticle(dimension: Dimension, center: Vector3): void {
        // Distribution sphérique uniforme
        const theta = Math.random() * Math.PI * 2;
        const cosPhi = 2 * Math.random() - 1;
        const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);

        // Distance d'apparition autour de l'explosif (entre 2.5 et PULL_RADIUS blocs)
        const spawnRadius = 2.5 + Math.random() * (BlackHoleExplosiveBehavior.PULL_RADIUS - 2.5);

        // Vecteur du centre VERS l'extérieur (car portal_directional part de +direction et revient vers 0)
        const offsetVector = {
            x: spawnRadius * sinPhi * Math.cos(theta),
            y: spawnRadius * cosPhi,
            z: spawnRadius * sinPhi * Math.sin(theta)
        };

        // On compense le "- variable.alpha" sur l'axe Y (+1.0) pour qu'elle arrive pile au centre à la fin
        const targetLocation = {
            x: center.x,
            y: center.y + 1.0,
            z: center.z
        };

        const molang = new MolangVariableMap();
        molang.setVector3("variable.direction", offsetVector);

        try {
            dimension.spawnParticle("minecraft:portal_directional", targetLocation, molang);
        } catch {
            // Sécurité si le chunk n'est pas chargé
        }
    }

    public execute(eventData: ExplosionBeforeEvent): void {
        // Rien à faire ici
    }
}
