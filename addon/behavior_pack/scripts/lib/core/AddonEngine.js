import { world } from "@minecraft/server";
import { RegistryManager } from "./RegistryManager";
/**
 * AddonEngine est le moteur central de l'addon.
 * Il orchestre l'initialisation des registres natifs, le chargement/déchargement des systèmes et leur accès global via .get().
 */
export class AddonEngine {
    /**
     * Charge et active un système de gameplay.
     * @param systemInstance L'instance d'une classe BaseSystem.
     */
    static loadSystem(systemInstance) {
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
    static unloadSystem(systemClass) {
        const instance = this.registeredSystems.get(systemClass);
        if (!instance) {
            return;
        }
        instance.shutdown();
        this.registeredSystems.delete(systemClass);
    }
    /**
     * Démarre le moteur de l'addon : enregistre les composants natifs puis lance les systèmes au chargement du monde.
     */
    static boot() {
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
    static get(systemClass) {
        const instance = this.registeredSystems.get(systemClass);
        if (!instance) {
            throw new Error(`[AddonEngine] Le système ${systemClass.name} n'est pas enregistré !`);
        }
        return instance;
    }
    /**
     * Vérifie si un système est actuellement chargé et actif.
     */
    static has(systemClass) {
        return this.registeredSystems.has(systemClass);
    }
    /**
     * Tente de récupérer un système actif, ou retourne undefined s'il n'est pas chargé.
     */
    static tryGet(systemClass) {
        return this.registeredSystems.get(systemClass);
    }
    /**
     * À surcharger dans main.ts pour déclarer les registres Minecraft (commandes, custom components...).
     */
    static registerRegistries() { }
    /**
     * À surcharger dans main.ts pour charger les systèmes de gameplay de l'addon.
     */
    static registerSystems() { }
}
/**
 * Stocke les instances de systèmes actives, indexées par leur référence de classe.
 */
AddonEngine.registeredSystems = new Map();
