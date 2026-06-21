import { ExplosionBeforeEvent, Entity } from "@minecraft/server";
import { MoreExplosiveBehavior } from "./MoreExplosiveBehavior";

export class BlackHoleExplosiveBehavior extends MoreExplosiveBehavior {
    private static PULL_RADIUS = 12;
    private static PULL_FORCE = 0.1;

    public override onTick(tntEntity: Entity): void {
        const dimension = tntEntity.dimension;
        const location = tntEntity.location;

        const entities = dimension.getEntities({
            location: location,
            maxDistance: BlackHoleExplosiveBehavior.PULL_RADIUS
        });

        for (const entity of entities) {
            if (entity.id === tntEntity.id || ! entity.isValid) {
                continue;
            }

            const entityLocation = entity.location;
            const directionX = location.x - entityLocation.x;
            const directionY = location.y - entityLocation.y;
            const directionZ = location.z - entityLocation.z;
            const distance = Math.sqrt(directionX * directionX + directionY * directionY + directionZ * directionZ);

            if (distance > 0.1) {
                const forceFactor = (1 - (distance / BlackHoleExplosiveBehavior.PULL_RADIUS)) * BlackHoleExplosiveBehavior.PULL_FORCE;
                entity.applyImpulse({
                    x: (directionX / distance) * forceFactor,
                    y: (directionY / distance) * forceFactor + 0.05,
                    z: (directionZ / distance) * forceFactor
                });
            }
        }
        
        dimension.spawnParticle("minecraft:portal_particle", location);
    }

    public execute(eventData: ExplosionBeforeEvent): void {
        // Rien à faire ici
    }
}