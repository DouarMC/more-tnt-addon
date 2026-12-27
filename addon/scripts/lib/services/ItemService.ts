import {
    Container,
    ContainerSlot,
    Entity,
    EntityComponentTypes,
    EquipmentSlot,
    GameMode,
    ItemComponentTypes,
    ItemStack,
    Player
} from "@minecraft/server";

/**
 * Options configurables pour les opérations d'utilisation, de durabilité et de consommation d'items.
 */
export interface ItemUseOptions {
    /**
     * Si true, l'item est tout de même abîmé ou consommé lorsque le joueur est en mode Créatif.
     * @default false
     */
    ignoreCreative?: boolean;

    /**
     * Identifiant optionnel d'un son à jouer au joueur lors de l'utilisation (ex: "fire.ignite").
     */
    sound?: string;

    /**
     * Si true, joue le son "random.break" lorsqu'un item à durabilité se casse.
     * @default true
     */
    playBreakSound?: boolean;
}

/**
 * Service utilitaire réutilisable pour manipuler les items, la durabilité, l'équipement et les inventaires.
 */
export class ItemService {
    /**
     * Récupère un slot d'équipement d'une entité (main principale par défaut).
     * @param entity L'entité ciblée.
     * @param slot Le slot d'équipement à récupérer.
     * @returns Le ContainerSlot correspondant, ou undefined si l'entité n'a pas d'équipement.
     */
    public static getEquipmentSlot(entity: Entity, slot: EquipmentSlot = EquipmentSlot.Mainhand): ContainerSlot | undefined {
        if (! entity.isValid) {
            return undefined;
        }

        const equippableComponent = entity.getComponent(EntityComponentTypes.Equippable);
        if (! equippableComponent) {
            return undefined;
        }

        return equippableComponent.getEquipmentSlot(slot);
    }

    /**
     * Récupère l'ItemStack équipé dans un slot d'équipement d'une entité.
     * @param entity L'entité ciblée.
     * @param slot Le slot d'équipement à inspecter.
     * @returns L'ItemStack présent dans le slot, ou undefined si le slot est vide.
     */
    public static getHeldItem(entity: Entity, slot: EquipmentSlot = EquipmentSlot.Mainhand): ItemStack | undefined {
        const equipmentSlot = this.getEquipmentSlot(entity, slot);
        if (! equipmentSlot || ! equipmentSlot.hasItem()) {
            return undefined;
        }

        return equipmentSlot.getItem();
    }

    /**
     * Vérifie si une entité tient un item correspondant à un ou plusieurs identifiants donnés.
     * @param entity L'entité ciblée.
     * @param itemTypeIds Un identifiant d'item, un tableau ou un Set d'identifiants acceptés.
     * @param slot Le slot d'équipement à vérifier.
     * @returns true si l'entité tient un des items attendus, false sinon.
     */
    public static isHolding(
        entity: Entity,
        itemTypeIds: string | ReadonlySet<string> | readonly string[],
        slot: EquipmentSlot = EquipmentSlot.Mainhand
    ): boolean {
        const equipmentSlot = this.getEquipmentSlot(entity, slot);
        if (! equipmentSlot || ! equipmentSlot.hasItem()) {
            return false;
        }

        const heldTypeId = equipmentSlot.typeId;
        if (typeof itemTypeIds === "string") {
            return heldTypeId === itemTypeIds;
        }

        if (Array.isArray(itemTypeIds)) {
            return itemTypeIds.includes(heldTypeId);
        }

        return (itemTypeIds as ReadonlySet<string>).has(heldTypeId);
    }

    /**
     * Utilise un item dans un slot : applique des dégâts de durabilité si l'item en possède, sinon consomme du stack.
     * @param player Le joueur qui utilise l'item.
     * @param slot Le slot contenant l'item.
     * @param amount La quantité de durabilité à retirer ou d'items à consommer.
     * @param options Options de comportement (Créatif, son, son de casse).
     * @returns true si l'utilisation a réussi, false si le joueur/slot est invalide ou la quantité insuffisante.
     */
    public static useItem(
        player: Player,
        slot: ContainerSlot,
        amount: number = 1,
        options: ItemUseOptions = {}
    ): boolean {
        if (! player.isValid || amount <= 0 || ! slot.hasItem()) {
            return false;
        }

        const itemStack = slot.getItem();
        if (! itemStack) {
            return false;
        }

        // Délègue selon la nature de l'item (outil à durabilité vs consommable empilable)
        if (itemStack.hasComponent(ItemComponentTypes.Durability)) {
            return this.damageItem(player, slot, amount, options);
        }

        return this.consumeItem(player, slot, amount, options);
    }

    /**
     * Applique des dégâts de durabilité à un item en prenant en compte Unbreaking, unbreakable et le mode Créatif.
     * @param player Le joueur propriétaire du slot.
     * @param slot Le slot contenant l'item à abîmer.
     * @param damageAmount Le nombre de points de durabilité à tenter de retirer.
     * @param options Options de comportement (Créatif, son, son de casse).
     * @returns true si l'opération est valide (y compris en Créatif ou sur un item incassable), false sinon.
     */
    public static damageItem(
        player: Player,
        slot: ContainerSlot,
        damageAmount: number = 1,
        options: ItemUseOptions = {}
    ): boolean {
        if (! player.isValid || damageAmount <= 0 || ! slot.hasItem()) {
            return false;
        }

        const itemStack = slot.getItem();
        if (! itemStack) {
            return false;
        }

        const itemDurabilityComponent = itemStack.getComponent(ItemComponentTypes.Durability);
        if (! itemDurabilityComponent) {
            return false;
        }

        // En mode Créatif (sauf override) ou si l'item est incassable, on joue le son sans abîmer l'item
        const isCreative = player.getGameMode() === GameMode.Creative;
        if ((isCreative && ! options.ignoreCreative) || itemDurabilityComponent.unbreakable) {
            this.playOptionalSound(player, options.sound);
            return true;
        }

        // getDamageChance() retourne un pourcentage entre 0 et 100 selon le niveau d'Unbreaking
        const itemEnchantableComponent = itemStack.getComponent(ItemComponentTypes.Enchantable);
        const unbreakingLevel = itemEnchantableComponent?.getEnchantment("minecraft:unbreaking")?.level ?? 0;
        const damageChance = itemDurabilityComponent.getDamageChance(unbreakingLevel);

        let finalDamage = 0;
        for (let i = 0; i < damageAmount; i++) {
            if (Math.random() * 100 < damageChance) {
                finalDamage++;
            }
        }

        this.playOptionalSound(player, options.sound);

        if (finalDamage > 0) {
            itemDurabilityComponent.damage += finalDamage;

            if (itemDurabilityComponent.damage >= itemDurabilityComponent.maxDurability) {
                slot.setItem(undefined);

                if (options.playBreakSound !== false) {
                    player.playSound("random.break");
                }
            } else {
                slot.setItem(itemStack);
            }
        }

        return true;
    }

    /**
     * Consomme une quantité donnée d'items dans un slot en respectant le mode Créatif.
     * @param player Le joueur propriétaire du slot.
     * @param slot Le slot contenant le stack à consommer.
     * @param amount La quantité d'items à retirer du stack.
     * @param options Options de comportement (Créatif, son).
     * @returns true si la consommation a réussi (ou ignorée en Créatif), false si le stack est vide ou insuffisant.
     */
    public static consumeItem(
        player: Player,
        slot: ContainerSlot,
        amount: number = 1,
        options: ItemUseOptions = {}
    ): boolean {
        if (! player.isValid || amount <= 0 || ! slot.hasItem()) {
            return false;
        }

        const itemStack = slot.getItem();
        if (! itemStack) {
            return false;
        }

        const isCreative = player.getGameMode() === GameMode.Creative;
        if (isCreative && ! options.ignoreCreative) {
            this.playOptionalSound(player, options.sound);
            return true;
        }

        if (itemStack.amount < amount) {
            return false;
        }

        this.playOptionalSound(player, options.sound);

        if (itemStack.amount > amount) {
            itemStack.amount -= amount;
            slot.setItem(itemStack);
        } else {
            slot.setItem(undefined);
        }

        return true;
    }

    /**
     * Répare la durabilité d'un item présent dans un slot.
     * @param slot Le slot contenant l'item à réparer.
     * @param repairAmount Le nombre de points de durabilité à restaurer.
     * @returns true si l'item a été réparé, false s'il n'a pas de durabilité ou était déjà neuf.
     */
    public static repairItem(slot: ContainerSlot, repairAmount: number): boolean {
        if (repairAmount <= 0 || ! slot.hasItem()) {
            return false;
        }

        const itemStack = slot.getItem();
        if (! itemStack) {
            return false;
        }

        const itemDurabilityComponent = itemStack.getComponent(ItemComponentTypes.Durability);
        if (! itemDurabilityComponent || itemDurabilityComponent.damage <= 0) {
            return false;
        }

        itemDurabilityComponent.damage = Math.max(0, itemDurabilityComponent.damage - repairAmount);
        slot.setItem(itemStack);
        return true;
    }

    /**
     * Récupère le conteneur d'inventaire d'une entité.
     * @param entity L'entité ciblée.
     * @returns Le Container d'inventaire, ou undefined si l'entité n'en possède pas.
     */
    public static getInventoryContainer(entity: Entity): Container | undefined {
        if (! entity.isValid) {
            return undefined;
        }

        const inventoryComponent = entity.getComponent(EntityComponentTypes.Inventory);
        return inventoryComponent?.container;
    }

    /**
     * Donne un ItemStack à un joueur, avec option de le faire tomber au sol si l'inventaire est plein.
     * @param player Le joueur destinataire.
     * @param itemStack L'ItemStack à donner.
     * @param dropIfFull Si true, l'excédent non placé dans l'inventaire est droppé à la position du joueur.
     * @returns true si tout a été ajouté ou droppé, false si le joueur est invalide ou l'inventaire plein (avec dropIfFull = false).
     */
    public static giveItem(player: Player, itemStack: ItemStack, dropIfFull: boolean = true): boolean {
        const container = this.getInventoryContainer(player);
        if (! container) {
            return false;
        }

        const remainingItem = container.addItem(itemStack);
        if (! remainingItem) {
            return true;
        }

        if (dropIfFull) {
            player.dimension.spawnItem(remainingItem, player.location);
            return true;
        }

        return false;
    }

    /**
     * Compte la quantité totale d'un type d'item dans l'inventaire d'une entité.
     * @param entity L'entité dont on inspecte l'inventaire.
     * @param itemTypeId L'identifiant de l'item à compter.
     * @returns Le nombre total d'exemplaires trouvés.
     */
    public static countItem(entity: Entity, itemTypeId: string): number {
        const container = this.getInventoryContainer(entity);
        if (! container) {
            return 0;
        }

        let totalCount = 0;
        for (let i = 0; i < container.size; i++) {
            const slot = container.getSlot(i);
            if (slot.hasItem() && slot.typeId === itemTypeId) {
                totalCount += slot.amount;
            }
        }

        return totalCount;
    }

    /**
     * Vérifie si une entité possède au moins une certaine quantité d'un item dans son inventaire.
     * @param entity L'entité à vérifier.
     * @param itemTypeId L'identifiant de l'item recherché.
     * @param minAmount La quantité minimale requise.
     * @returns true si l'entité possède au moins minAmount exemplaires, false sinon.
     */
    public static hasItem(entity: Entity, itemTypeId: string, minAmount: number = 1): boolean {
        if (minAmount <= 0) {
            return true;
        }

        return this.countItem(entity, itemTypeId) >= minAmount;
    }

    /**
     * Retire une quantité précise d'un type d'item dans l'inventaire d'un joueur de façon atomique.
     * Ne retire rien si le joueur ne possède pas toute la quantité demandée.
     * @param player Le joueur ciblé.
     * @param itemTypeId L'identifiant de l'item à retirer.
     * @param amount La quantité totale à retirer.
     * @param ignoreCreative Si true, retire aussi les items en mode Créatif.
     * @returns true si la quantité a été retirée (ou ignorée en Créatif), false si le joueur n'avait pas assez d'items.
     */
    public static removeItem(
        player: Player,
        itemTypeId: string,
        amount: number = 1,
        ignoreCreative: boolean = false
    ): boolean {
        if (! player.isValid || amount <= 0) {
            return false;
        }

        const isCreative = player.getGameMode() === GameMode.Creative;
        if (isCreative && ! ignoreCreative) {
            return true;
        }

        const container = this.getInventoryContainer(player);
        if (! container) {
            return false;
        }

        // Vérification préalable pour garantir un retrait atomique
        if (this.countItem(player, itemTypeId) < amount) {
            return false;
        }

        let remainingToRemove = amount;
        for (let i = 0; i < container.size && remainingToRemove > 0; i++) {
            const slot = container.getSlot(i);
            if (! slot.hasItem() || slot.typeId !== itemTypeId) {
                continue;
            }

            const itemStack = slot.getItem();
            if (! itemStack) {
                continue;
            }

            if (itemStack.amount > remainingToRemove) {
                itemStack.amount -= remainingToRemove;
                slot.setItem(itemStack);
                remainingToRemove = 0;
            } else {
                remainingToRemove -= itemStack.amount;
                slot.setItem(undefined);
            }
        }

        return true;
    }

    /**
     * Joue un son au joueur uniquement si un identifiant de son a été fourni.
     * @param player Le joueur qui entendra le son.
     * @param sound L'identifiant du son à jouer.
     */
    private static playOptionalSound(player: Player, sound?: string): void {
        if (sound) {
            player.playSound(sound);
        }
    }
}
