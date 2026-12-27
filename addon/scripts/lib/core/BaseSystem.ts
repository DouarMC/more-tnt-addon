import { system } from "@minecraft/server";

/**
 * Représente n'importe quel signal d'événement Minecraft (world.afterEvents, world.beforeEvents, system.afterEvents, etc.)
 * avec ou sans options d'abonnement.
 */
export interface EventSignal<T, O = never> {
    subscribe(callback: (eventData: T) => void): (eventData: T) => void;
    subscribe(callback: (eventData: T) => void, options?: O): (eventData: T) => void;
    unsubscribe(callback: (eventData: T) => void): void;
}

/**
 * BaseSystem est la classe abstraite mère de tous les systèmes logiques de l'addon. Elle gère le cycle de vie (démarrage/arrêt) et nettoie automatiquement les événements et tâches planifiées lors de l'arrêt.
 */
export abstract class BaseSystem {
    /**
     * Indique si le système est actuellement actif.
     */
    protected _isActive: boolean = false;

    /**
     * Liste des fonctions de nettoyage (unsubscribe, clearRun, clearJob) à exécuter lors du shutdown.
     */
    private cleanupTasks: Array<() => void> = [];

    /**
     * Indique si le système est actif.
     */
    public get isActive(): boolean {
        return this._isActive;
    }

    /**
     * Active le système et déclenche sa logique de démarrage (onStart).
     */
    public enable(): void {
        if (this._isActive) {
            return;
        }
        this._isActive = true;
        this.onStart();
    }

    /**
     * Désactive le système, coupe automatiquement tous ses listeners/timers et appelle onStop().
     */
    public shutdown(): void {
        if (! this._isActive) {
            return;
        }

        for (const cleanup of this.cleanupTasks) {
            cleanup();
        }
        this.cleanupTasks = [];

        this._isActive = false;
        this.onStop();
    }

    /**
     * Méthode appelée automatiquement lors de l'activation du système.
     */
    protected abstract onStart(): void;

    /**
     * Méthode optionnelle appelée automatiquement lors de la désactivation du système.
     */
    protected onStop(): void {}

    /**
     * S'abonne à un événement Minecraft sans options tout en l'enregistrant pour un nettoyage automatique au shutdown().
     */
    protected subscribe<T>(
        signal: EventSignal<T>,
        callback: (eventData: T) => void
    ): (eventData: T) => void;
    /**
     * S'abonne à un événement Minecraft acceptant des options tout en l'enregistrant pour un nettoyage automatique au shutdown().
     * Bloque au typage l'envoi d'options sur les signaux qui n'en acceptent pas (options évalué à never).
     */
    protected subscribe<
        S extends {
            subscribe: (callback: never) => unknown;
            unsubscribe: (callback: never) => void;
        }
    >(
        signal: S,
        callback: Parameters<S["subscribe"]>[0],
        options: Exclude<Parameters<S["subscribe"]>[1], undefined>
    ): ReturnType<S["subscribe"]>;
    protected subscribe<T, O = never>(
        signal: EventSignal<T, O>,
        callback: (eventData: T) => void,
        options?: O
    ): (eventData: T) => void {
        const handler = options !== undefined
            ? signal.subscribe(callback, options)
            : signal.subscribe(callback);
        this.cleanupTasks.push(() => signal.unsubscribe(handler));
        return handler;
    }

    /**
     * Lance un system.runInterval enregistré pour un nettoyage automatique au shutdown().
     */
    protected runInterval(callback: () => void, tickInterval?: number): number {
        const runId = system.runInterval(callback, tickInterval);
        this.cleanupTasks.push(() => system.clearRun(runId));
        return runId;
    }

    /**
     * Lance un system.runTimeout enregistré pour un nettoyage automatique au shutdown().
     * Retire automatiquement sa tâche de nettoyage si le timeout a déjà expiré avant le shutdown().
     */
    protected runTimeout(callback: () => void, tickDelay?: number): number {
        let isCompleted = false;
        let cleanupTask: (() => void) | undefined;

        const runId = system.runTimeout(() => {
            isCompleted = true;
            if (cleanupTask) {
                const index = this.cleanupTasks.indexOf(cleanupTask);
                if (index !== -1) {
                    this.cleanupTasks.splice(index, 1);
                }
            }
            callback();
        }, tickDelay);

        cleanupTask = (): void => {
            if (! isCompleted) {
                isCompleted = true;
                system.clearRun(runId);
            }
        };

        this.cleanupTasks.push(cleanupTask);
        return runId;
    }

    /**
     * Lance un system.runJob enregistré pour un nettoyage automatique au shutdown().
     */
    protected runJob(generator: Generator<void, void, void>): number {
        const jobId = system.runJob(generator);
        this.cleanupTasks.push(() => system.clearJob(jobId));
        return jobId;
    }
}