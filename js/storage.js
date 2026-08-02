/**
 * StorageManager class for 星星獎勵屋 PWA.
 * Syncs state to Firestore so every device sees the same data in realtime,
 * with Firestore's built-in offline cache covering no-signal usage.
 */

import { subscribeState, pushState } from './firebase-sync.js';

export const KID_COLORS = ['coral', 'sun', 'sky', 'grass', 'grape', 'bubblegum'];

export class StorageManager {
    /**
     * Subscribe to realtime state. Calls onChange(data) on every update,
     * seeding the cloud document with default data on first run.
     * @returns {Function} unsubscribe function
     */
    subscribe(onChange) {
        return subscribeState((data) => {
            if (data) {
                onChange(data);
            } else {
                const initialData = this.getInitialData();
                this.saveData(initialData);
                onChange(initialData);
            }
        });
    }

    saveData(data) {
        pushState(data).catch((error) => {
            console.error('Failed to sync data to Firestore:', error);
        });
    }

    getInitialData() {
        return {
            children: [
                { id: 'child_1', name: '小明', avatar: '👦', stars: 15, color: 'sky' },
                { id: 'child_2', name: '小華', avatar: '👧', stars: 20, color: 'bubblegum' }
            ],
            tasks: [
                { id: 'task_1', title: '整理房間', stars: 5 },
                { id: 'task_2', title: '完成功課', stars: 10 },
                { id: 'task_3', title: '刷牙洗臉', stars: 2 },
                { id: 'task_4', title: '幫忙收碗筷', stars: 5 }
            ],
            rewards: [
                { id: 'reward_1', title: '多看 30 分鐘電視', cost: 15 },
                { id: 'reward_2', title: '自己決定晚餐菜色', cost: 25 },
                { id: 'reward_3', title: '玩具兌換', cost: 50 },
                { id: 'reward_4', title: '冰淇淋一支', cost: 20 }
            ],
            history: [
                {
                    id: 'hist_1',
                    childId: 'child_1',
                    childName: '小明',
                    type: 'task',
                    title: '整理房間',
                    amount: 5,
                    timestamp: new Date(Date.now() - 86400000).toISOString()
                },
                {
                    id: 'hist_2',
                    childId: 'child_2',
                    childName: '小華',
                    type: 'reward',
                    title: '多看 30 分鐘電視',
                    amount: -15,
                    timestamp: new Date(Date.now() - 43200000).toISOString()
                }
            ]
        };
    }
}
