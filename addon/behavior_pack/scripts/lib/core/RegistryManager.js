import { system } from "@minecraft/server";
/**
 * RegistryManager est une classe qui gère l'enregistrement de divers composants personnalisés et commandes dans le jeu Minecraft. Elle maintient des listes de composants et commandes à enregistrer, et fournit une méthode init() pour effectuer l'enregistrement au moment opportun, en utilisant les événements du système Minecraft.
 */
export class RegistryManager {
    /**
     * Initialise tous les custom components et commandes enregistrés en les injectant dans les registres Minecraft au moment opportun
     */
    static init() {
        system.beforeEvents.startup.subscribe(eventData => {
            // Enregistrement des Enums (pour les arguments des commandes)
            this.customCommandEnums.forEach(e => eventData.customCommandRegistry.registerEnum(e.id, e.values));
            // Enregistrement de la logique des Commandes
            this.customCommands.forEach(c => eventData.customCommandRegistry.registerCommand(c.command, c.handler));
            // Enregistrement des Composants de Blocs (on_interact, etc.)
            this.customBlockComponents.forEach(b => eventData.blockComponentRegistry.registerCustomComponent(b.componentId, b.customComponent));
            // Enregistrement des Composants d'Items (on_use, etc.)
            this.customItemComponents.forEach(i => eventData.itemComponentRegistry.registerCustomComponent(i.componentId, i.customComponent));
            // Enregistrement des Dimensions Personnalisées
            this.customDimensions.forEach(d => eventData.dimensionRegistry.registerCustomDimension(d.id));
            // Enregistrement des World Clocks
            this.worldClocks.forEach(wc => eventData.worldClockRegistry.registerClock(wc.name, wc.worldClockRegistrationOptions));
            console.warn(`[Registry] Logic Engine initialisé.`);
        });
    }
    // Méthodes d'enregistrement avec noms explicites
    static registerCommand(command) {
        this.customCommands.push(command);
    }
    static registerBlockComponent(component) {
        this.customBlockComponents.push(component);
    }
    static registerItemComponent(component) {
        this.customItemComponents.push(component);
    }
    static registerCommandEnum(commandEnum) {
        this.customCommandEnums.push(commandEnum);
    }
    static registerDimension(dimension) {
        this.customDimensions.push(dimension);
    }
    static registerWorldClock(worldClock) {
        this.worldClocks.push(worldClock);
    }
}
RegistryManager.customCommands = [];
RegistryManager.customBlockComponents = [];
RegistryManager.customItemComponents = [];
RegistryManager.customCommandEnums = [];
RegistryManager.customDimensions = [];
RegistryManager.worldClocks = [];
