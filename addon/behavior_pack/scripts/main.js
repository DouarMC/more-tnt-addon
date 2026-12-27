import { RegistryManager } from "./lib/core/RegistryManager";
import { BlockMoreTntActivationComponent } from "./registries/blockCustomComponents/BlockMoreTntActivationComponent";
import { MoreExplosiveSystem } from "./more_tnt/systems/MoreExplosiveSystem";
import { AddonEngine } from "./lib/core/AddonEngine";
/**
 * Point d'entrée principal de l'addon.
 * Déclare le namespace, les registres natifs et les systèmes de gameplay à démarrer.
 */
export class ScriptApi extends AddonEngine {
    /**
     * Déclaration des registres Minecraft (custom components, custom commands, enums).
     */
    static registerRegistries() {
        // Ex: RegistryManager.registerBlockComponent(new BlockMoreTntActivationComponent());
        RegistryManager.registerBlockComponent(new BlockMoreTntActivationComponent());
    }
    /**
     * Chargement des systèmes de gameplay actifs dès le démarrage du monde.
     */
    static registerSystems() {
        // Ex: this.loadSystem(new MoreExplosiveSystem());
        this.loadSystem(new MoreExplosiveSystem());
    }
}
/**
 * Le namespace de l'addon, utilisé pour éviter les conflits et préfixer les identifiants.
 */
ScriptApi.NAMESPACE = "douarmc_more_tnt";
ScriptApi.boot();
