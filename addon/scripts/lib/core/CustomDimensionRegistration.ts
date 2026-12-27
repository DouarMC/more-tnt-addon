
/**
 * Classe abstraite représentant l'enregistrement d'une dimension personnalisée.
 * Elle contient l'ID de la dimension personnalisée à enregistrer.
 * Les classes dérivées de CustomDimensionRegistration peuvent être utilisées pour enregistrer des dimensions personnalisées spécifiques dans le jeu.
 */
export abstract class CustomDimensionRegistration {
    /**
     * L'ID de la dimension personnalisée à enregistrer.
     */
    readonly id: string;

    public constructor(id: string) {
        this.id = id;
    }
}