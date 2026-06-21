import { Player, ContainerSlot, GameMode, ItemComponentTypes } from "@minecraft/server";

/**
 * Service qui fournit des méthodes utilitaires pour gérer les items dans le jeu.
 */
export class ItemService {

    public static useItem(player: Player, slot: ContainerSlot, damageAmount: number = 1): boolean {
        // Vérifie si le joueur est valide, s'il n'est pas en mode créatif et si le slot contient un item
        if (! player.isValid || player.getGameMode() === GameMode.Creative || ! slot.hasItem()) {
            return false;
        }

        // Récupère l'item dans le slot et vérifie s'il a un composant de durabilité
        const itemStack = slot.getItem();
        if (! itemStack) {
            return false;
        }

        // Récupère le composant de durabilité de l'item
        const itemDurabilityComponent = itemStack.getComponent(ItemComponentTypes.Durability);

        // Vérifie si le composant de durabilité existe et si l'item n'est pas incassable, cas 1
        if (itemDurabilityComponent && ! itemDurabilityComponent.unbreakable) {
            // Récupère le composant enchantable de l'item pour vérifier le niveau d'enchantement "Unbreaking"
            const itemEnchantableComponent = itemStack.getComponent(ItemComponentTypes.Enchantable);
            const unbreakingLevel = itemEnchantableComponent?.getEnchantment("minecraft:unbreaking")?.level ?? 0;
            const damageChance = itemDurabilityComponent.getDamageChance(unbreakingLevel);

            // Calcule le nombre de dégâts à appliquer en fonction du niveau d'enchantement "Unbreaking"
            let finalDamage = 0;
            for (let i = 0; i < damageAmount; i++) {
                // Aléatoirement décide si l'item subit des dégâts en fonction de la chance de dégâts calculée
                if (Math.random() < damageChance) {
                    finalDamage++;
                }
            }

            // Joue le son de l'item utilisé
            this.playItemSound(player, itemStack.typeId);

            // Applique les dégâts à l'item et vérifie si l'item est cassé
            if (finalDamage > 0) {
                itemDurabilityComponent.damage += finalDamage;

                if (itemDurabilityComponent.damage >= itemDurabilityComponent.maxDurability) {
                    slot.setItem(undefined);
                    player.playSound("random.break");
                } else {
                    slot.setItem(itemStack);
                }
            }

            return true;
        }

        this.playItemSound(player, itemStack.typeId);

        if (itemStack.amount > 1) {
            itemStack.amount -= 1;
            slot.setItem(itemStack);
        } else {
            slot.setItem(undefined);
        }

        return true;
    }

    private static playItemSound(player: Player, itemTypeId: string): void {
        switch (itemTypeId) {
            case "minecraft:flint_and_steel":
                player.playSound("fire.ignite");
                break;
            case "minecraft:fire_charge":
                player.playSound("item.firecharge.use");
                break;
            default:
                player.playSound("random.click");
                break;
        }
    }
}