import { world, system, Block, ContainerSlot, Dimension, Vector3, EquipmentSlot, EntityComponentTypes, Entity, ItemComponentTypes } from "@minecraft/server";
import { BaseSystem } from "../../lib/core/BaseSystem";
import { MoreExplosiveBehavior } from "../behaviors/MoreExplosiveBehavior";
import { MoreExplosiveBehaviorFactory } from "../factories/MoreExplosiveBehaviorFactory";
import { ItemService } from "../../lib/services/ItemService";
import { ScriptApi } from "../../main";

/**
 * Entrée suivie par la boucle de tick unique pour les explosifs ayant un effet continu (needsTick = true).
 */
interface ActiveTickingExplosive {
    entity: Entity;
    behavior: MoreExplosiveBehavior;
}

/**
 * Système qui gère l'activation, les explosions en chaîne et le cycle de vie des More TNTs et Dynamites.
 */
export class MoreExplosiveSystem extends BaseSystem {
    /**
     * Associe les identifiants d'items capables d'allumer les More TNTs au son d'allumage correspondant.
     */
    private readonly tntActivationSounds: ReadonlyMap<string, string> = new Map([
        ["minecraft:flint_and_steel", "fire.ignite"],
        ["minecraft:fire_charge", "item.firecharge.use"]
    ]);

    /**
     * Liste des dimensions standard à scanner au démarrage pour reprendre le suivi d'explosifs déjà amorcés.
     */
    private readonly dimensionIds: readonly string[] = [
        "minecraft:overworld",
        "minecraft:nether",
        "minecraft:the_end"
    ];

    /**
     * Map des entités explosives actives nécessitant un tick continu, indexées par leur identifiant d'entité.
     */
    private readonly activeTickingExplosives = new Map<string, ActiveTickingExplosive>();

    /**
     * Map des entités More TNT actives pour émettre leur particule de fumée de mèche.
     */
    private readonly activeSmokeTnts = new Map<string, Entity>();

    /**
     * Ensemble des identifiants de dynamites ayant déjà joué leur son de mèche à l'impact.
     */
    private readonly ignitedDynamiteIds = new Set<string>();

    /**
     * Remplace un bloc de TNT existant par son entité amorcée correspondante.
     * @param block Le bloc à remplacer par l'entité TNT.
     * @param fromExplosion Indique si la TNT est déclenchée par une autre explosion (mèche raccourcie).
     */
    public spawnTnt(block: Block, fromExplosion: boolean = false): void {
        if (world.gameRules.tntExplodes === false || ! block.isValid) {
            return;
        }

        const blockTypeId = block.typeId;
        const dimension = block.dimension;
        const location = block.location;

        block.setType("minecraft:air");
        this.spawnTntAt(dimension, location, blockTypeId, fromExplosion);
    }

    /**
     * Fait apparaître une entité TNT amorcée à une position donnée à partir de son identifiant.
     * Utile lorsque le bloc d'origine a déjà été détruit (ex: brûlé par le feu).
     * @param dimension La dimension dans laquelle faire apparaître la TNT.
     * @param location Les coordonnées du bloc d'origine.
     * @param tntTypeId L'identifiant de l'entité TNT à faire apparaître.
     * @param fromExplosion Indique si la TNT est déclenchée par une autre explosion (mèche raccourcie).
     */
    public spawnTntAt(dimension: Dimension, location: Vector3, tntTypeId: string, fromExplosion: boolean = false): void {
        if (world.gameRules.tntExplodes === false) {
            return;
        }

        const locationToSpawn: Vector3 = {
            x: location.x + 0.5,
            y: location.y,
            z: location.z + 0.5
        };

        const tntEntity = fromExplosion
            ? dimension.spawnEntity(tntTypeId, locationToSpawn, { spawnEvent: `${ScriptApi.NAMESPACE}:from_explosion` })
            : dimension.spawnEntity(tntTypeId, locationToSpawn);

        // Reproduit le petit saut aléatoire de la TNT vanilla lors de son allumage
        if (tntEntity.isValid) {
            try {
                const randomAngle = Math.random() * Math.PI * 2;
                tntEntity.applyImpulse({
                    x: Math.cos(randomAngle) * 0.02,
                    y: 0.2,
                    z: Math.sin(randomAngle) * 0.02
                });
            } catch {
                // Sécurité si l'entité explose instantanément dès le spawn (ex: instant_tnt)
            }
        }

        dimension.playSound("random.fuse", locationToSpawn);
    }

    protected override onStart(): void {
        console.warn("[MoreTnt] MoreExplosiveSystem has been started.");
        MoreExplosiveBehaviorFactory.init();

        this.handlePlayerIgnition();
        this.handleProjectileIgnition();
        this.handleDynamiteFuseSound();
        this.handleChainExplosion();
        this.handleEntityLifecycle();
    }

    protected override onStop(): void {
        this.activeTickingExplosives.clear();
        this.activeSmokeTnts.clear();
        this.ignitedDynamiteIds.clear();
    }

    /**
     * Gère le déclenchement des blocs de More TNTs lorsqu'un joueur interagit avec un item d'allumage.
     */
    private handlePlayerIgnition(): void {
        this.subscribe(world.beforeEvents.playerInteractWithBlock, eventData => {
            if (world.gameRules.tntExplodes === false) {
                return;
            }

            const { block, isFirstEvent, player } = eventData;
            if (! isFirstEvent) {
                return;
            }

            if (! block.hasTag(`${ScriptApi.NAMESPACE}:more_tnt`)) {
                return;
            }

            const mainHandSlot = ItemService.getEquipmentSlot(player, EquipmentSlot.Mainhand);
            if (! mainHandSlot || ! mainHandSlot.hasItem()) {
                return;
            }

            const activationSound = this.getIgnitionSound(mainHandSlot);
            if (! activationSound) {
                return;
            }

            eventData.cancel = true;
            system.run(() => {
                if (! player.isValid || ! block.isValid || ! block.hasTag(`${ScriptApi.NAMESPACE}:more_tnt`)) {
                    return;
                }

                ItemService.useItem(player, mainHandSlot, 1, { sound: activationSound });
                this.spawnTnt(block, false);
            });
        });
    }

    /**
     * Gère le déclenchement des blocs de More TNTs lorsqu'un projectile enflammé les touche.
     */
    private handleProjectileIgnition(): void {
        this.subscribe(world.afterEvents.projectileHitBlock, eventData => {
            if (world.gameRules.tntExplodes === false) {
                return;
            }

            const projectileEntity = eventData.projectile;
            if (! projectileEntity.isValid || ! projectileEntity.hasComponent(EntityComponentTypes.OnFire)) {
                return;
            }

            const blockHitInformation = eventData.getBlockHit();
            if (! blockHitInformation.block.isValid || ! blockHitInformation.block.hasTag(`${ScriptApi.NAMESPACE}:more_tnt`)) {
                return;
            }

            this.spawnTnt(blockHitInformation.block, false);

            // Fait traverser le projectile à travers l'emplacement libéré par la TNT
            try {
                const direction = projectileEntity.getViewDirection();
                const currentPosition = projectileEntity.location;

                projectileEntity.teleport({
                    x: currentPosition.x + direction.x * 0.5,
                    y: currentPosition.y + direction.y * 0.5,
                    z: currentPosition.z + direction.z * 0.5
                });

                projectileEntity.applyImpulse({
                    x: direction.x * 1.5,
                    y: direction.y * 1.5,
                    z: direction.z * 1.5
                });
            } catch {
                // Sécurité si le projectile disparaît ou si le chunk est déchargé
            }
        });
    }

    /**
     * Retourne le son d'allumage si le slot contient un item capable d'allumer une TNT (briquet, boule de feu ou item avec Aura de Feu).
     * @param slot Le slot de main à inspecter.
     * @returns L'identifiant du son d'allumage, ou undefined si l'item ne peut pas allumer de TNT.
     */
    private getIgnitionSound(slot: ContainerSlot): string | undefined {
        const directSound = this.tntActivationSounds.get(slot.typeId);
        if (directSound) {
            return directSound;
        }

        // Les items enchantés Aura de Feu allument la TNT comme un briquet (sauf le livre enchanté)
        if (slot.typeId === "minecraft:enchanted_book") {
            return undefined;
        }

        const itemStack = slot.getItem();
        if (! itemStack) {
            return undefined;
        }

        const enchantableComponent = itemStack.getComponent(ItemComponentTypes.Enchantable);
        if (enchantableComponent?.hasEnchantment("minecraft:fire_aspect")) {
            return "fire.ignite";
        }

        return undefined;
    }

    /**
     * Joue le son de mèche une seule fois lorsqu'une dynamite s'amorce à l'impact.
     */
    private handleDynamiteFuseSound(): void {
        this.subscribe(
            world.afterEvents.dataDrivenEntityTrigger,
            eventData => {
                const dynamiteEntity = eventData.entity;
                if (! dynamiteEntity.isValid || this.ignitedDynamiteIds.has(dynamiteEntity.id)) {
                    return;
                }

                this.ignitedDynamiteIds.add(dynamiteEntity.id);

                if (dynamiteEntity.typeId === `${ScriptApi.NAMESPACE}:instant_dynamite`) {
                    return;
                }

                dynamiteEntity.dimension.playSound("random.fuse", dynamiteEntity.location);
            },
            {
                eventTypes: [`${ScriptApi.NAMESPACE}:start_explosion`]
            }
        );

        this.subscribe(world.afterEvents.entityRemove, eventData => {
            this.ignitedDynamiteIds.delete(eventData.removedEntityId);
        });
    }

    /**
     * Gère les explosions en chaîne des More TNTs ainsi que l'exécution des comportements d'explosion personnalisés.
     */
    private handleChainExplosion(): void {
        this.subscribe(world.beforeEvents.explosion, eventData => {
            const explosionSource = eventData.source;
            if (explosionSource === undefined) {
                return;
            }

            if (world.gameRules.tntExplodes === false) {
                const entityTypeFamilyComponent = explosionSource.getComponent(EntityComponentTypes.TypeFamily);
                if (entityTypeFamilyComponent === undefined) {
                    return;
                }

                // Empêche les More TNTs (même via /summon) et dynamites d'exploser, puis les supprime proprement
                const isCustomExplosive = entityTypeFamilyComponent.hasTypeFamily(`${ScriptApi.NAMESPACE}:more_tnt`)
                    || entityTypeFamilyComponent.hasTypeFamily(`${ScriptApi.NAMESPACE}:dynamite`);
                if (isCustomExplosive) {
                    eventData.cancel = true;
                    system.run(() => {
                        if (explosionSource.isValid) {
                            explosionSource.remove();
                        }
                    });
                }

                return;
            }

            const futureImpactedBlocks: Block[] = [];
            const impactedMoreTntBlocks: Block[] = [];
            for (const block of eventData.getImpactedBlocks()) {
                if (! block.isValid) {
                    continue;
                }

                if (block.hasTag(`${ScriptApi.NAMESPACE}:more_tnt`)) {
                    impactedMoreTntBlocks.push(block);
                } else {
                    futureImpactedBlocks.push(block);
                }
            }

            eventData.setImpactedBlocks(futureImpactedBlocks);

            // Déclenche en chaîne toutes les More TNTs touchées par l'explosion
            system.run(() => {
                for (const block of impactedMoreTntBlocks) {
                    if (! block.isValid || ! block.hasTag(`${ScriptApi.NAMESPACE}:more_tnt`)) {
                        continue;
                    }

                    this.spawnTnt(block, true);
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
    }

    /**
     * Gère le suivi et le tick unique des entités explosives nécessitant un effet continu (needsTick = true).
     */
    private handleEntityLifecycle(): void {
        // Reprise des entités déjà présentes dans le monde (ex: rechargement de sauvegarde)
        for (const dimensionId of this.dimensionIds) {
            const dimension = world.getDimension(dimensionId);
            for (const entity of dimension.getEntities({ families: [`${ScriptApi.NAMESPACE}:more_tnt`] })) {
                this.trackExplosiveIfNeeded(entity);
            }
            for (const entity of dimension.getEntities({ families: [`${ScriptApi.NAMESPACE}:dynamite`] })) {
                this.trackExplosiveIfNeeded(entity);
            }
        }

        this.subscribe(world.afterEvents.entitySpawn, eventData => {
            this.trackExplosiveIfNeeded(eventData.entity);
        });

        // Une seule boucle globale pour les behaviors continus (needsTick) et la fumée de mèche des More TNTs
        this.runInterval(() => {
            for (const [entityId, entry] of this.activeTickingExplosives) {
                if (! entry.entity.isValid) {
                    this.activeTickingExplosives.delete(entityId);
                    continue;
                }

                // Les dynamites attendent l'impact (is_ignited = true) avant d'exécuter leur onTick()
                if (entry.entity.getProperty(`${ScriptApi.NAMESPACE}:is_ignited`) === false) {
                    continue;
                }

                entry.behavior.onTick(entry.entity);
            }

            // Émet la particule de fumée de mèche toutes les 4 ticks au sommet des More TNTs actives
            if (system.currentTick % 4 === 0 && this.activeSmokeTnts.size > 0) {
                for (const [entityId, tntEntity] of this.activeSmokeTnts) {
                    if (! tntEntity.isValid) {
                        this.activeSmokeTnts.delete(entityId);
                        continue;
                    }

                    try {
                        tntEntity.dimension.spawnParticle("minecraft:basic_smoke_particle", {
                            x: tntEntity.location.x,
                            y: tntEntity.location.y + 1.0,
                            z: tntEntity.location.z
                        });
                    } catch {
                        // Sécurité si le chunk n'est pas chargé
                    }
                }
            }
        }, 1);
    }

    /**
     * Enregistre une entité dans les boucles de suivi (fumée de mèche pour les More TNTs, onTick si needsTick = true).
     * @param entity L'entité à inspecter.
     */
    private trackExplosiveIfNeeded(entity: Entity): void {
        if (! entity.isValid) {
            return;
        }

        const entityTypeFamilyComponent = entity.getComponent(EntityComponentTypes.TypeFamily);
        if (entityTypeFamilyComponent === undefined) {
            return;
        }

        if (entityTypeFamilyComponent.hasTypeFamily(`${ScriptApi.NAMESPACE}:more_tnt`)) {
            this.activeSmokeTnts.set(entity.id, entity);
        }

        const moreExplosiveBehavior = MoreExplosiveBehaviorFactory.create(entityTypeFamilyComponent.getTypeFamilies());
        if (! moreExplosiveBehavior || ! moreExplosiveBehavior.needsTick) {
            return;
        }

        this.activeTickingExplosives.set(entity.id, {
            entity,
            behavior: moreExplosiveBehavior
        });
    }
}
