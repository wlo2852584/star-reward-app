/**
 * AppState class for 寶貝升級計劃 (Baby Upgrade) PWA.
 * Manages reactive state, CRUD logic for children/tasks/rewards, awarding and
 * redeeming stars, and wires StorageManager + UIRenderer + ConfettiEffect together.
 */

import { StorageManager } from './storage.js';
import { UIRenderer } from './components.js';
import { ConfettiEffect } from './confetti.js';

export class AppState {
    constructor() {
        this.storageManager = new StorageManager();
        this.uiRenderer = new UIRenderer();
        this.confettiEffect = new ConfettiEffect();
        this.data = { children: [], tasks: [], rewards: [], history: [] };
    }

    init() {
        this.uiRenderer.switchView('dashboard');

        // Realtime subscription: fires on our own writes and on changes made
        // from any other device signed into the same Firestore project.
        this.storageManager.subscribe((data) => {
            this.data = data;
            this.renderAllViews();
        });

        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const targetView = e.currentTarget.dataset.target;
                if (targetView) this.uiRenderer.switchView(targetView);
            });
        });

        this.setupEventListeners();

        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js').catch((error) => {
                    console.warn('ServiceWorker registration failed: ', error);
                });
            });
        }
    }

    getData() { return this.data; }

    save() { this.storageManager.saveData(this.data); }

    renderAllViews() {
        this.uiRenderer.renderDashboard(this);
        this.uiRenderer.renderKids(this);
        this.uiRenderer.renderTasks(this);
        this.uiRenderer.renderRewards(this);
        this.uiRenderer.renderHistory(this);
    }

    // ---------------- Children CRUD ----------------
    addChild(name, photo) {
        const newChild = {
            id: 'child_' + Date.now(),
            name: name.trim(),
            photo: photo || null,
            stars: 0
        };
        this.data.children = this.data.children || [];
        this.data.children.push(newChild);
        this.save();
        this.renderAllViews();
    }

    editChild(id, name, stars, photo) {
        const child = (this.data.children || []).find(c => c.id === id);
        if (!child) return;
        child.name = name.trim();
        child.photo = photo || null;
        if (typeof stars === 'number' && !isNaN(stars)) {
            child.stars = Math.max(0, stars);
        }
        this.save();
        this.renderAllViews();
    }

    /**
     * Manually deduct stars from a child (e.g. as a consequence), independent
     * of reward redemption. Clamped at 0 and logged to history.
     */
    deductStars(childId, amount, reason) {
        const child = (this.data.children || []).find(c => c.id === childId);
        const amt = parseInt(amount, 10);
        if (!child || !amt || amt <= 0) return;

        const actualDeducted = Math.min(child.stars, amt);
        child.stars = Math.max(0, child.stars - amt);

        this.logHistory({
            childId: child.id,
            childName: child.name,
            type: 'manual_deduct',
            title: reason && reason.trim() ? reason.trim() : '手動扣除星星',
            amount: -actualDeducted,
            timestamp: new Date().toISOString()
        });

        this.save();
        this.renderAllViews();
        this.flashStars(childId);
        this.uiRenderer.closeModal();
    }

    deleteChild(childId) {
        this.data.children = (this.data.children || []).filter(c => c.id !== childId);
        this.save();
        this.renderAllViews();
    }

    // ---------------- Tasks CRUD ----------------
    addTask(title, stars) {
        const newTask = { id: 'task_' + Date.now(), title: title.trim(), stars: parseInt(stars, 10) || 5 };
        this.data.tasks = this.data.tasks || [];
        this.data.tasks.push(newTask);
        this.save();
        this.renderAllViews();
    }

    editTask(id, title, stars) {
        const task = (this.data.tasks || []).find(t => t.id === id);
        if (!task) return;
        task.title = title.trim();
        task.stars = parseInt(stars, 10) || task.stars;
        this.save();
        this.renderAllViews();
    }

    deleteTask(taskId) {
        this.data.tasks = (this.data.tasks || []).filter(t => t.id !== taskId);
        this.save();
        this.renderAllViews();
    }

    // ---------------- Rewards CRUD ----------------
    addReward(title, cost) {
        const newReward = { id: 'reward_' + Date.now(), title: title.trim(), cost: parseInt(cost, 10) || 10 };
        this.data.rewards = this.data.rewards || [];
        this.data.rewards.push(newReward);
        this.save();
        this.renderAllViews();
    }

    editReward(id, title, cost) {
        const reward = (this.data.rewards || []).find(r => r.id === id);
        if (!reward) return;
        reward.title = title.trim();
        reward.cost = parseInt(cost, 10) || reward.cost;
        this.save();
        this.renderAllViews();
    }

    deleteReward(rewardId) {
        this.data.rewards = (this.data.rewards || []).filter(r => r.id !== rewardId);
        this.save();
        this.renderAllViews();
    }

    // ---------------- Core star actions ----------------

    /** Prepend a history entry and cap the log so the synced document stays small. */
    logHistory(entry) {
        this.data.history = this.data.history || [];
        this.data.history.unshift({ id: 'hist_' + Date.now(), ...entry });
        if (this.data.history.length > 200) this.data.history.length = 200;
    }

    /** Briefly pulses any rendered star-count element for a child after it changes. */
    flashStars(childId) {
        requestAnimationFrame(() => {
            document.querySelectorAll(`[data-star-value="${childId}"]`).forEach((el) => {
                el.classList.remove('pulse-once');
                void el.offsetWidth;
                el.classList.add('pulse-once');
            });
        });
    }

    awardTask(childId, taskId) {
        const child = (this.data.children || []).find(c => c.id === childId);
        const task = (this.data.tasks || []).find(t => t.id === taskId);
        if (!child || !task) return;

        child.stars += task.stars;
        this.logHistory({
            childId: child.id,
            childName: child.name,
            type: 'task',
            title: task.title,
            amount: task.stars,
            timestamp: new Date().toISOString()
        });

        this.save();
        this.confettiEffect.triggerConfetti();
        this.renderAllViews();
        this.flashStars(childId);
        this.uiRenderer.closeModal();
    }

    redeemReward(childId, rewardId) {
        const child = (this.data.children || []).find(c => c.id === childId);
        const reward = (this.data.rewards || []).find(r => r.id === rewardId);
        if (!child || !reward || child.stars < reward.cost) return;

        child.stars -= reward.cost;
        this.logHistory({
            childId: child.id,
            childName: child.name,
            type: 'reward',
            title: reward.title,
            amount: -reward.cost,
            timestamp: new Date().toISOString()
        });

        this.save();
        this.renderAllViews();
        this.flashStars(childId);
        this.uiRenderer.closeModal();
    }

    // ---------------- Event wiring ----------------
    setupEventListeners() {
        window.addEventListener('open-award-modal', (e) => {
            const childId = e.detail;
            const child = (this.data.children || []).find(c => c.id === childId);
            this.uiRenderer.showAwardModal(childId, this.data.tasks, child ? child.name : '');
        });

        window.addEventListener('open-redeem-modal', (e) => {
            const childId = e.detail;
            const child = (this.data.children || []).find(c => c.id === childId);
            this.uiRenderer.showRedeemModal(childId, this.data.rewards, child ? child.stars : 0);
        });

        window.addEventListener('confirm-award-task', (e) => {
            const { childId, taskId } = e.detail;
            this.awardTask(childId, taskId);
        });

        window.addEventListener('confirm-redeem', (e) => {
            const { childId, rewardId } = e.detail;
            this.redeemReward(childId, rewardId);
        });

        // Children
        window.addEventListener('open-add-child-modal', () => this.uiRenderer.showChildForm(null));
        window.addEventListener('open-edit-child-modal', (e) => {
            const child = (this.data.children || []).find(c => c.id === e.detail);
            if (child) this.uiRenderer.showChildForm(child);
        });
        window.addEventListener('save-new-child', (e) => this.addChild(e.detail.name, e.detail.photo));
        window.addEventListener('save-edit-child', (e) => this.editChild(e.detail.id, e.detail.name, e.detail.stars, e.detail.photo));
        window.addEventListener('delete-child', (e) => {
            if (confirm('確定要刪除這個小孩的檔案嗎？此動作無法復原。')) this.deleteChild(e.detail);
        });

        // Manual star deduction
        window.addEventListener('open-deduct-modal', (e) => {
            const child = (this.data.children || []).find(c => c.id === e.detail);
            if (child) this.uiRenderer.showDeductStarsModal(child.id, child.name, child.stars);
        });
        window.addEventListener('confirm-deduct-stars', (e) => {
            const { childId, amount, reason } = e.detail;
            this.deductStars(childId, amount, reason);
        });

        // Tasks
        window.addEventListener('open-add-task-modal', () => this.uiRenderer.showTaskForm(null));
        window.addEventListener('open-edit-task-modal', (e) => {
            const task = (this.data.tasks || []).find(t => t.id === e.detail);
            if (task) this.uiRenderer.showTaskForm(task);
        });
        window.addEventListener('save-new-task', (e) => this.addTask(e.detail.title, e.detail.stars));
        window.addEventListener('save-edit-task', (e) => this.editTask(e.detail.id, e.detail.title, e.detail.stars));
        window.addEventListener('delete-task', (e) => {
            if (confirm('確定要刪除這個任務嗎？')) this.deleteTask(e.detail);
        });

        // Rewards
        window.addEventListener('open-add-reward-modal', () => this.uiRenderer.showRewardForm(null));
        window.addEventListener('open-edit-reward-modal', (e) => {
            const reward = (this.data.rewards || []).find(r => r.id === e.detail);
            if (reward) this.uiRenderer.showRewardForm(reward);
        });
        window.addEventListener('save-new-reward', (e) => this.addReward(e.detail.title, e.detail.cost));
        window.addEventListener('save-edit-reward', (e) => this.editReward(e.detail.id, e.detail.title, e.detail.cost));
        window.addEventListener('delete-reward', (e) => {
            if (confirm('確定要刪除這個獎勵項目嗎？')) this.deleteReward(e.detail);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const app = new AppState();
    app.init();
    window.appState = app;
});
