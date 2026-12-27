import { WorldClockRegistrationOptions } from "@minecraft/server";

/**
 * WorldClockRegistration est une classe abstraite qui représente une inscription de World Clock personnalisée. Elle contient le nom de la Clock et les options de configuration pour l'enregistrement de la Clock. Les classes dérivées de WorldClockRegistration peuvent être utilisées pour enregistrer des World Clocks spécifiques dans le jeu.
 */
export abstract class WorldClockRegistration {
    /**
     * Nom de la Clock à enregistrer
     */
    readonly name: string;

    /**
     * Options de configuration pour l'enregistrement de la Clock
     */
    readonly worldClockRegistrationOptions: WorldClockRegistrationOptions;

    /**
     * Constructeur de la classe WorldClockRegistration. Il prend en paramètre le nom de la Clock et les options de configuration pour l'enregistrement de la Clock, et les assigne aux propriétés correspondantes de la classe.
     * @param name Nom de la Clock à enregistrer
     * @param worldClockRegistrationOptions Options de configuration pour l'enregistrement de la Clock
     */
    public constructor(name: string, worldClockRegistrationOptions: WorldClockRegistrationOptions) {
        this.name = name;
        this.worldClockRegistrationOptions = worldClockRegistrationOptions;
    }
}