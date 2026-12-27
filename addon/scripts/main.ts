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
     * Le namespace de l'addon, utilisé pour éviter les conflits et préfixer les identifiants.
     */
    public static readonly NAMESPACE = "douarmc_more_tnt";

    /**
     * Déclaration des registres Minecraft (custom components, custom commands, enums).
     */
    protected static override registerRegistries(): void {
        // Ex: RegistryManager.registerBlockComponent(new BlockMoreTntActivationComponent());
        RegistryManager.registerBlockComponent(new BlockMoreTntActivationComponent());
    }

    /**
     * Chargement des systèmes de gameplay actifs dès le démarrage du monde.
     */
    protected static override registerSystems(): void {
        // Ex: this.loadSystem(new MoreExplosiveSystem());
        this.loadSystem(new MoreExplosiveSystem());
    }
}

ScriptApi.boot();