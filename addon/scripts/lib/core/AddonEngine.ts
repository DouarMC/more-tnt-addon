import { world } from "@minecraft/server";
import { RegistryManager } from "./RegistryManager";
import { BaseSystem } from "./BaseSystem";

/**
 * Type représentant un constructeur de système, utilisé pour l'enregistrement et la récupération des systèmes dans AddonEngine.
 */
export type SystemConstructor<T extends BaseSystem = BaseSystem> = new (...args: any[]) => T;

/**
 * AddonEngine est le moteur central de l'addon.
 * Il orchestre l'initialisation des registres natifs, le chargement/déchargement des systèmes et leur accès global via .get().
 */
export abstract class AddonEngine {
    /**
     * Stocke les instances de systèmes actives, indexées par leur référence de classe.
     */
    private static registeredSystems = new Map<Function, BaseSystem>();

    /**
     * Charge et active un système de gameplay.
     * @param systemInstance L'instance d'une classe BaseSystem.
     */
    public static loadSystem(systemInstance: BaseSystem): void {
        const systemClass = systemInstance.constructor;
        if (this.registeredSystems.has(systemClass)) {
            console.warn(`§e[AddonEngine] Le système ${systemClass.name} est déjà chargé.`);
            return;
        }
        this.registeredSystems.set(systemClass, systemInstance);
        systemInstance.enable();
    }

    /**
     * Désactive et décharge un système actif (utile pour les phases de mini-jeux ou zones de map).
     * @param systemClass La classe du système à désactiver.
     */
    public static unloadSystem<T extends BaseSystem>(systemClass: SystemConstructor<T>): void {
        const instance = this.registeredSystems.get(systemClass);
        if (! instance) {
            return;
        }
        instance.shutdown();
        this.registeredSystems.delete(systemClass);
    }

    /**
     * Démarre le moteur de l'addon : enregistre les composants natifs puis lance les systèmes au chargement du monde.
     */
    public static boot(): void {
        this.registerRegistries();
        RegistryManager.init();

        world.afterEvents.worldLoad.subscribe(() => {
            console.warn("§a[AddonEngine] Monde chargé, initialisation des systèmes...");
            this.registerSystems();
        });
    }

    /**
     * Permet d'obtenir une instance d'un système enregistré à partir de sa classe.
     */
    public static get<T extends BaseSystem>(systemClass: SystemConstructor<T>): T {
        const instance = this.registeredSystems.get(systemClass);
        if (! instance) {
            throw new Error(`[AddonEngine] Le système ${systemClass.name} n'est pas enregistré !`);
        }
        return instance as T;
    }

    /**
     * Vérifie si un système est actuellement chargé et actif.
     */
    public static has<T extends BaseSystem>(systemClass: SystemConstructor<T>): boolean {
        return this.registeredSystems.has(systemClass);
    }

    /**
     * Tente de récupérer un système actif, ou retourne undefined s'il n'est pas chargé.
     */
    public static tryGet<T extends BaseSystem>(systemClass: SystemConstructor<T>): T | undefined {
        return this.registeredSystems.get(systemClass) as T | undefined;
    }    

    /**
     * À surcharger dans main.ts pour déclarer les registres Minecraft (commandes, custom components...).
     */
    protected static registerRegistries(): void {}

    /**
     * À surcharger dans main.ts pour charger les systèmes de gameplay de l'addon.
     */
    protected static registerSystems(): void {}
}