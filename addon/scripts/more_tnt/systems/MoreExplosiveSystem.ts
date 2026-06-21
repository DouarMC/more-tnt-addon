import { world, system, Block, Vector3, EquipmentSlot, EntityComponentTypes } from "@minecraft/server";
import { BaseSystem } from "../../lib/core/BaseSystem";
import { MoreExplosiveBehaviorFactory } from "../factories/MoreExplosiveBehaviorFactory";
import { ItemService } from "../../lib/services/ItemService";

/**
 * Système qui gère le comportement des blocs des More TNTs.
 */
export class MoreExplosiveSystem extends BaseSystem {
    /**
     * Liste des identifiants d'items qui peuvent activer les blocs de More TNTs.
     */
    private static tntActivationItemIds: string[] = [
        "minecraft:flint_and_steel",
        "minecraft:fire_charge"
    ];

    /**
     * Méthode statique qui permet de faire apparaître un bloc de TNT à la position d'un bloc donné.
     * @param block Le bloc à remplacer par la TNT.
     * @param fromExplosion Indique si la TNT est générée à partir d'une explosion (true) ou d'une interaction avec un joueur (false).
     */
    public static spawnTnt(block: Block, fromExplosion = false): void {
        const blockTypeId = block.typeId;
        block.setType("minecraft:air");
        const locationToSpawn: Vector3 = {
            x: block.location.x + 0.5,
            y: block.location.y,
            z: block.location.z + 0.5
        };


        if (fromExplosion) {
            block.dimension.spawnEntity(blockTypeId, locationToSpawn, {spawnEvent: "douarmc_more_tnt:from_explosion"});
        } else {
            block.dimension.spawnEntity(blockTypeId, locationToSpawn);
        }
        block.dimension.playSound("random.fuse", locationToSpawn);
    }

    public onStart(): void {
        console.warn("[MoreTnt] MoreExplosiveSystem has been started.");
        MoreExplosiveBehaviorFactory.init();

        // Gère le déclenchement des blocs de More TNTs lorsqu'un joueur interagit avec eux.
        world.beforeEvents.playerInteractWithBlock.subscribe(eventData => {
            if (world.gameRules.tntExplodes === false) {
                return;
            }

            const {block, isFirstEvent, player} = eventData;
            if (! isFirstEvent) {
                return;
            }
            if (! block.hasTag("douarmc_more_tnt:more_tnt")) {
                return;
            }

            const playerEquippableComponent = player.getComponent(EntityComponentTypes.Equippable);
            if (playerEquippableComponent === undefined) {
                return;
            }

            const mainHandSlot = playerEquippableComponent.getEquipmentSlot(EquipmentSlot.Mainhand);
            if (! mainHandSlot.hasItem()) {
                return;
            }

            if (! MoreExplosiveSystem.tntActivationItemIds.includes(mainHandSlot.typeId)) {
                return;
            }

            eventData.cancel = true;
            system.run(() => {
                ItemService.useItem(player, mainHandSlot, 1);

                MoreExplosiveSystem.spawnTnt(block, false);
            });
        });

        // Gère le déclenchement des blocs de More TNTs lorsqu'un projectile enflammé touche un bloc.
        world.afterEvents.projectileHitBlock.subscribe(eventData => {
            if (world.gameRules.tntExplodes === false) {
                return;
            }

            const projectileEntity = eventData.projectile;
            const blockHitInformation = eventData.getBlockHit();

            if (! projectileEntity.hasComponent(EntityComponentTypes.OnFire)) {
                return;
            }

            if (! blockHitInformation.block.hasTag("douarmc_more_tnt:more_tnt")) {
                return;
            }

            MoreExplosiveSystem.spawnTnt(blockHitInformation.block, false);

            const direction = projectileEntity.getViewDirection();
            const currentPosition = projectileEntity.location;

            projectileEntity.teleport({
                x: currentPosition.x + direction.x * 0.5,
                y: currentPosition.y + direction.y * 0.5,
                z: currentPosition.z + direction.z * 0.5
            });

            // On lui redonne sa vitesse d'origine pour qu'elle continue sa course
            projectileEntity.applyImpulse({ x: direction.x * 1.5, y: direction.y * 1.5, z: direction.z * 1.5 });
        });

        // Gère le déclenchement des blocs de More TNTs lorsqu'une explosion se produit.
        world.beforeEvents.explosion.subscribe(eventData => {
            if (world.gameRules.tntExplodes === false) {
                return;
            }

            const explosionSource = eventData.source;
            if (explosionSource === undefined) {
                return;
            }

            const futureImpactedBlocks: Block[] = [];
            const impactedMoreTntBlocks: Block[] = [];
            for (const block of eventData.getImpactedBlocks()) {
                if (block.hasTag("douarmc_more_tnt:more_tnt")) {
                    impactedMoreTntBlocks.push(block);
                } else {
                    futureImpactedBlocks.push(block);
                }
            }

            eventData.setImpactedBlocks(futureImpactedBlocks);
            // Les TNT impacté par l'explosion sont déclenché
            system.run(() => {
                for (const block of impactedMoreTntBlocks) {
                    if (block.hasTag("douarmc_more_tnt:more_tnt")) {
                        MoreExplosiveSystem.spawnTnt(block, true);
                    }
                }
            });

            const entityTypeFamilyComponent = explosionSource.getComponent(EntityComponentTypes.TypeFamily);
            if (entityTypeFamilyComponent === undefined) {
                return;
            }

            const moreExplosiveBehavior = MoreExplosiveBehaviorFactory.create(entityTypeFamilyComponent.getTypeFamilies());
            if (moreExplosiveBehavior) {
                moreExplosiveBehavior.execute(eventData);
            }
        });

        // Gère le cycle de vie complet de l'entité TNT
        world.afterEvents.entitySpawn.subscribe(eventData => {
            const tntEntity = eventData.entity;
            if (! tntEntity.isValid) {
                return;
            }

            // Récupération de la famille ou de l'ID de l'entité (via son typeId)
            const entityTypeFamilyComponent = tntEntity.getComponent(EntityComponentTypes.TypeFamily);
            if (entityTypeFamilyComponent === undefined) {
                return;
            }

            const moreExplosiveBehavior = MoreExplosiveBehaviorFactory.create(entityTypeFamilyComponent.getTypeFamilies());
            if (! moreExplosiveBehavior) {
                return;
            }

            const explosiveLoopId = system.runInterval(() => {
                // Si l'entité meurt, est supprimée ou explose nativement
                if (! tntEntity.isValid) {
                    system.clearRun(explosiveLoopId);
                    return;
                }

                moreExplosiveBehavior.onTick(tntEntity);
            }, 1);
        });
    }
}