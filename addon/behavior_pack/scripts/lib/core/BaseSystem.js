import { system } from "@minecraft/server";
/**
 * BaseSystem est la classe abstraite mère de tous les systèmes logiques de l'addon. Elle gère le cycle de vie (démarrage/arrêt) et nettoie automatiquement les événements et tâches planifiées lors de l'arrêt.
 */
export class BaseSystem {
    constructor() {
        /**
         * Indique si le système est actuellement actif.
         */
        this._isActive = false;
        /**
         * Liste des fonctions de nettoyage (unsubscribe, clearRun, clearJob) à exécuter lors du shutdown.
         */
        this.cleanupTasks = [];
    }
    /**
     * Indique si le système est actif.
     */
    get isActive() {
        return this._isActive;
    }
    /**
     * Active le système et déclenche sa logique de démarrage (onStart).
     */
    enable() {
        if (this._isActive) {
            return;
        }
        this._isActive = true;
        this.onStart();
    }
    /**
     * Désactive le système, coupe automatiquement tous ses listeners/timers et appelle onStop().
     */
    shutdown() {
        if (!this._isActive) {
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
     * Méthode optionnelle appelée automatiquement lors de la désactivation du système.
     */
    onStop() { }
    subscribe(signal, callback, options) {
        const handler = options !== undefined
            ? signal.subscribe(callback, options)
            : signal.subscribe(callback);
        this.cleanupTasks.push(() => signal.unsubscribe(handler));
        return handler;
    }
    /**
     * Lance un system.runInterval enregistré pour un nettoyage automatique au shutdown().
     */
    runInterval(callback, tickInterval) {
        const runId = system.runInterval(callback, tickInterval);
        this.cleanupTasks.push(() => system.clearRun(runId));
        return runId;
    }
    /**
     * Lance un system.runTimeout enregistré pour un nettoyage automatique au shutdown().
     * Retire automatiquement sa tâche de nettoyage si le timeout a déjà expiré avant le shutdown().
     */
    runTimeout(callback, tickDelay) {
        let isCompleted = false;
        let cleanupTask;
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
        cleanupTask = () => {
            if (!isCompleted) {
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
    runJob(generator) {
        const jobId = system.runJob(generator);
        this.cleanupTasks.push(() => system.clearJob(jobId));
        return jobId;
    }
}
