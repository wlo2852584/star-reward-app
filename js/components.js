/**
 * UIRenderer class for 寶貝升級計劃 (Baby Upgrade) PWA.
 * Renders dashboard, kids/tasks/rewards management, history, and modals.
 */

import { themeFor, KID_COLOR_KEYS } from './theme.js';

const AVATAR_OPTIONS = ['👦', '👧', '👶', '🦸‍♂️', '🦸‍♀️', '🐻', '🐱', '🦊', '🐼', '🦁'];

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Resize + compress an uploaded photo client-side so it stays tiny in the synced document. */
function compressImageFile(file, maxDim = 200, quality = 0.75) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                let { width, height } = img;
                if (width > height && width > maxDim) {
                    height = Math.round(height * (maxDim / width));
                    width = maxDim;
                } else if (height >= width && height > maxDim) {
                    width = Math.round(width * (maxDim / height));
                    height = maxDim;
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                canvas.getContext('2d').drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

export class UIRenderer {
    constructor() {
        this.dashboardView = document.getElementById('dashboard-view');
        this.kidsView = document.getElementById('kids-view');
        this.tasksView = document.getElementById('tasks-view');
        this.rewardsView = document.getElementById('rewards-view');
        this.historyView = document.getElementById('history-view');
        this.modalContainer = document.getElementById('modal-container');
    }

    switchView(viewName) {
        const views = [
            { name: 'dashboard', el: this.dashboardView },
            { name: 'kids', el: this.kidsView },
            { name: 'tasks', el: this.tasksView },
            { name: 'rewards', el: this.rewardsView },
            { name: 'history', el: this.historyView }
        ];
        views.forEach(v => {
            if (!v.el) return;
            v.el.classList.toggle('hidden', v.name !== viewName);
        });
        document.querySelectorAll('.nav-item').forEach(item => {
            const active = item.dataset.target === viewName;
            item.classList.toggle('text-[#7FA688]', active);
            item.classList.toggle('text-slate-400', !active);
        });
    }

    // ---------------- Dashboard ----------------
    renderDashboard(state) {
        if (!this.dashboardView) return;
        const data = state.getData();
        const children = data.children || [];
        const tasks = data.tasks || [];
        const rewards = data.rewards || [];

        let html = `
            <div class="space-y-5">
                <div class="rounded-3xl relative overflow-hidden bg-[#EAF3E7] border border-[#D9E9D5]">
                    <svg class="absolute top-3 right-4 w-14 h-14 text-[#CBE0C6]" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round">
                        <circle cx="50" cy="50" r="16"/>
                        <line x1="50" y1="6" x2="50" y2="20"/>
                        <line x1="50" y1="80" x2="50" y2="94"/>
                        <line x1="6" y1="50" x2="20" y2="50"/>
                        <line x1="80" y1="50" x2="94" y2="50"/>
                        <line x1="19" y1="19" x2="29" y2="29"/>
                        <line x1="71" y1="71" x2="81" y2="81"/>
                        <line x1="81" y1="19" x2="71" y2="29"/>
                        <line x1="29" y1="71" x2="19" y2="81"/>
                    </svg>
                    <svg class="absolute top-5 left-4 w-12 h-8 text-white/70" viewBox="0 0 60 34" fill="currentColor">
                        <ellipse cx="18" cy="20" rx="14" ry="10"/>
                        <ellipse cx="34" cy="14" rx="16" ry="12"/>
                        <ellipse cx="46" cy="22" rx="12" ry="9"/>
                    </svg>
                    <svg class="absolute bottom-0 left-0 w-full h-8 text-[#DCEAD7]" viewBox="0 0 400 32" preserveAspectRatio="none" fill="currentColor">
                        <path d="M0,32 L0,18 Q60,2 130,14 T260,10 T400,16 L400,32 Z"/>
                    </svg>
                    <div class="relative p-6 flex items-center justify-between">
                        <div>
                            <h1 class="font-display text-2xl font-semibold text-[#3F5A46]">哈囉！ 🌿</h1>
                            <p class="text-[#5C7F65] text-sm mt-1">完成任務就能拿星星、換獎勵！</p>
                        </div>
                        <div class="bg-white/70 p-3.5 rounded-full text-3xl shadow-sm">🏆</div>
                    </div>
                </div>

                <div>
                    <h2 class="font-display text-lg font-semibold text-[#3A4A3F] mb-3 flex items-center gap-2">
                        👨‍👩‍👧‍👦 小朋友星星存摺
                    </h2>
        `;

        if (children.length === 0) {
            html += this._emptyState('還沒有加入小朋友，點右上角「新增小孩」開始吧！');
        } else {
            html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">`;
            children.forEach(child => {
                const t = themeFor(child.color);
                html += `
                    <div class="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                        <div class="flex items-center gap-4">
                            ${this._avatar(child, 'w-16 h-16', 'text-4xl', t)}
                            <div class="flex-1 min-w-0">
                                <h3 class="font-bold text-slate-800 text-lg truncate">${escapeHtml(child.name)}</h3>
                                <div class="flex items-center gap-1.5 text-amber-500 font-extrabold text-lg mt-0.5">
                                    <span>⭐</span><span>${child.stars}</span>
                                </div>
                            </div>
                        </div>
                        <div class="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                            <button onclick="window.dispatchEvent(new CustomEvent('open-award-modal', { detail: '${child.id}' }))"
                                class="flex-1 ${t.solid} text-white py-2.5 px-3 rounded-full font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm shadow-black/5 transition active:scale-95">
                                ⭐ 星星獎勵
                            </button>
                            <button onclick="window.dispatchEvent(new CustomEvent('open-redeem-modal', { detail: '${child.id}' }))"
                                class="flex-1 bg-white border ${t.border} ${t.text} py-2.5 px-3 rounded-full font-bold text-sm flex items-center justify-center gap-1.5 transition active:scale-95">
                                －⭐ 兌換
                            </button>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `
                </div>
                <div class="flex items-center justify-center gap-8 py-2">
                    <div class="flex flex-col items-center gap-2">
                        <div class="w-16 h-16 rounded-full bg-[#DCEEF3] text-[#3F7E8F] flex items-center justify-center text-2xl shadow-sm">📋</div>
                        <div class="text-center">
                            <p class="text-lg font-extrabold text-slate-800 leading-none">${tasks.length}</p>
                            <p class="text-[11px] text-slate-400 font-semibold mt-1">任務</p>
                        </div>
                    </div>
                    <div class="flex flex-col items-center gap-2">
                        <div class="w-16 h-16 rounded-full bg-[#EAE3F5] text-[#7E67A3] flex items-center justify-center text-2xl shadow-sm">🎁</div>
                        <div class="text-center">
                            <p class="text-lg font-extrabold text-slate-800 leading-none">${rewards.length}</p>
                            <p class="text-[11px] text-slate-400 font-semibold mt-1">獎勵</p>
                        </div>
                    </div>
                    <div class="flex flex-col items-center gap-2">
                        <div class="w-16 h-16 rounded-full bg-[#FBF3C7] text-[#A6862B] flex items-center justify-center text-2xl shadow-sm">👨‍👩‍👧‍👦</div>
                        <div class="text-center">
                            <p class="text-lg font-extrabold text-slate-800 leading-none">${children.length}</p>
                            <p class="text-[11px] text-slate-400 font-semibold mt-1">小孩</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.dashboardView.innerHTML = html;
        this._icons();
    }

    _emptyState(msg) {
        return `<div class="bg-white rounded-2xl p-8 text-center text-slate-400 border border-dashed border-[#D9E9D5]">
            <div class="text-4xl mb-2">🌱</div>
            <p>${msg}</p>
        </div>`;
    }

    _sectionHeader(emoji, title, sub, addEvent, addLabel) {
        return `
            <div class="flex items-center justify-between">
                <div>
                    <h1 class="font-display text-xl font-semibold text-slate-800">${emoji} ${title}</h1>
                    <p class="text-slate-400 text-sm">${sub}</p>
                </div>
                <button onclick="window.dispatchEvent(new CustomEvent('${addEvent}'))"
                    class="bg-[#7FA688] hover:bg-[#6F9678] text-white px-4 py-2.5 rounded-full text-sm font-bold flex items-center gap-1.5 shadow-sm shadow-black/5 transition active:scale-95">
                    ＋ ${addLabel}
                </button>
            </div>
        `;
    }

    /** Renders a child's avatar box: an uploaded photo if present, otherwise the emoji. */
    _avatar(child, boxClass, textClass, t) {
        const frame = `${boxClass} rounded-full shrink-0 ring-4 ${t.ring} ${t.soft}`;
        if (child.photo) {
            return `<div class="${frame} overflow-hidden"><img src="${child.photo}" alt="" class="w-full h-full object-cover"></div>`;
        }
        return `<div class="${frame} flex items-center justify-center ${textClass}">${child.avatar || '👦'}</div>`;
    }

    // ---------------- Kids management ----------------
    renderKids(state) {
        if (!this.kidsView) return;
        const data = state.getData();
        const children = data.children || [];

        let html = `<div class="space-y-5">`;
        html += this._sectionHeader('👨‍👩‍👧‍👦', '管理小孩', '新增、編輯或移除小孩的個人檔案', 'open-add-child-modal', '新增小孩');
        html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">`;

        if (children.length === 0) {
            html += this._emptyState('還沒有小孩檔案，點「新增小孩」建立第一個吧！');
        } else {
            children.forEach(child => {
                const t = themeFor(child.color);
                html += `
                    <div class="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center justify-between">
                        <div class="flex items-center gap-4 min-w-0">
                            ${this._avatar(child, 'w-14 h-14', 'text-3xl', t)}
                            <div class="min-w-0">
                                <h3 class="font-bold text-slate-800 text-lg truncate">${escapeHtml(child.name)}</h3>
                                <div class="flex items-center gap-1 text-amber-500 font-bold text-sm mt-0.5">⭐ ${child.stars} 顆星</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-child-modal", { detail: ${JSON.stringify(child.id)} }))'
                                class="text-slate-400 hover:text-sky-500 p-2.5 rounded-xl hover:bg-sky-50 transition" title="編輯資料／星星數"><i data-lucide="pencil" class="w-5 h-5"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("open-deduct-modal", { detail: ${JSON.stringify(child.id)} }))'
                                class="text-slate-400 hover:text-amber-600 p-2.5 rounded-xl hover:bg-amber-50 transition" title="手動扣星星"><i data-lucide="minus-circle" class="w-5 h-5"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-child", { detail: ${JSON.stringify(child.id)} }))'
                                class="text-slate-400 hover:text-red-500 p-2.5 rounded-xl hover:bg-red-50 transition" title="刪除小孩"><i data-lucide="trash-2" class="w-5 h-5"></i></button>
                        </div>
                    </div>
                `;
            });
        }
        html += `</div></div>`;
        this.kidsView.innerHTML = html;
        this._icons();
    }

    // ---------------- Tasks management ----------------
    renderTasks(state) {
        if (!this.tasksView) return;
        const data = state.getData();
        const tasks = data.tasks || [];

        let html = `<div class="space-y-5">`;
        html += this._sectionHeader('📋', '管理任務', '設定約定事項或每日任務，完成可獲得星星', 'open-add-task-modal', '新增任務');
        html += `<div class="space-y-3">`;

        if (tasks.length === 0) {
            html += this._emptyState('還沒有任務，點「新增任務」新增第一個吧！');
        } else {
            tasks.forEach(task => {
                html += `
                    <div class="bg-white rounded-2xl p-4 border-2 border-slate-100 shadow-sm flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-11 h-11 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center text-xl shrink-0">✅</div>
                            <div class="min-w-0">
                                <h3 class="font-bold text-slate-800 truncate">${escapeHtml(task.title)}</h3>
                                <div class="flex items-center gap-1 text-amber-500 font-bold text-xs mt-0.5">⭐ ${task.stars} 顆星</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-task-modal", { detail: ${JSON.stringify(task.id)} }))'
                                class="text-slate-400 hover:text-sky-500 p-2.5 rounded-xl hover:bg-sky-50 transition"><i data-lucide="pencil" class="w-5 h-5"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-task", { detail: ${JSON.stringify(task.id)} }))'
                                class="text-slate-400 hover:text-red-500 p-2.5 rounded-xl hover:bg-red-50 transition"><i data-lucide="trash-2" class="w-5 h-5"></i></button>
                        </div>
                    </div>
                `;
            });
        }
        html += `</div></div>`;
        this.tasksView.innerHTML = html;
        this._icons();
    }

    // ---------------- Rewards management ----------------
    renderRewards(state) {
        if (!this.rewardsView) return;
        const data = state.getData();
        const rewards = data.rewards || [];

        let html = `<div class="space-y-5">`;
        html += this._sectionHeader('🎁', '獎勵商店', '設定星星可以兌換的獎勵項目', 'open-add-reward-modal', '新增獎勵');
        html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">`;

        if (rewards.length === 0) {
            html += this._emptyState('還沒有獎勵項目，點「新增獎勵」新增第一個吧！');
        } else {
            rewards.forEach(reward => {
                html += `
                    <div class="bg-white rounded-3xl p-5 border-2 border-slate-100 shadow-sm flex items-center justify-between">
                        <div class="flex items-center gap-4 min-w-0">
                            <div class="w-12 h-12 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center text-2xl shrink-0">🎁</div>
                            <div class="min-w-0">
                                <h3 class="font-bold text-slate-800 truncate">${escapeHtml(reward.title)}</h3>
                                <div class="flex items-center gap-1 text-amber-500 font-bold text-sm mt-0.5">⭐ 需要 ${reward.cost} 顆星</div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-reward-modal", { detail: ${JSON.stringify(reward.id)} }))'
                                class="text-slate-400 hover:text-sky-500 p-2.5 rounded-xl hover:bg-sky-50 transition"><i data-lucide="pencil" class="w-5 h-5"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-reward", { detail: ${JSON.stringify(reward.id)} }))'
                                class="text-slate-400 hover:text-red-500 p-2.5 rounded-xl hover:bg-red-50 transition"><i data-lucide="trash-2" class="w-5 h-5"></i></button>
                        </div>
                    </div>
                `;
            });
        }
        html += `</div></div>`;
        this.rewardsView.innerHTML = html;
        this._icons();
    }

    // ---------------- History ----------------
    renderHistory(state) {
        if (!this.historyView) return;
        const data = state.getData();
        const history = data.history || [];

        let html = `
            <div class="space-y-5">
                <div><h1 class="font-display text-xl font-semibold text-slate-800">🕒 活動紀錄</h1><p class="text-slate-400 text-sm">星星獲得與兌換的完整記錄</p></div>
                <div class="space-y-3">
        `;

        if (history.length === 0) {
            html += this._emptyState('目前還沒有任何紀錄。');
        } else {
            const sorted = [...history].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            sorted.forEach(item => {
                const isTask = item.type === 'task';
                const isDeduct = item.type === 'manual_deduct';
                const bg = isTask ? 'bg-emerald-100 text-emerald-600' : isDeduct ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-600';
                const emoji = isTask ? '✅' : isDeduct ? '➖' : '🎁';
                const amountClass = isTask ? 'text-emerald-600' : isDeduct ? 'text-amber-600' : 'text-rose-500';
                const dateStr = new Date(item.timestamp).toLocaleString('zh-TW');
                html += `
                    <div class="bg-white rounded-2xl p-4 border-2 border-slate-100 shadow-sm flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 ${bg} rounded-xl flex items-center justify-center text-lg shrink-0">${emoji}</div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="font-bold text-slate-800">${escapeHtml(item.childName)}</span>
                                    <span class="text-xs text-slate-400">${dateStr}</span>
                                </div>
                                <p class="text-sm text-slate-500 mt-0.5 truncate">${escapeHtml(item.title)}</p>
                            </div>
                        </div>
                        <div class="font-extrabold ${amountClass} text-sm shrink-0 pl-2">
                            ${isTask ? '+' : ''}${item.amount} ⭐
                        </div>
                    </div>
                `;
            });
        }
        html += `</div></div>`;
        this.historyView.innerHTML = html;
        this._icons();
    }

    // ---------------- Modals: award / redeem ----------------
    showAwardModal(childId, tasks, childName) {
        if (!this.modalContainer) return;
        let html = this._modalShell('⭐', `給 ${escapeHtml(childName || '')} 星星獎勵`, 'text-[#5C7F65]');
        if (!tasks || tasks.length === 0) {
            html += `<p class="text-center text-slate-400 py-6">還沒有任務，請先到「任務」分頁新增。</p>`;
        } else {
            tasks.forEach(task => {
                html += `
                    <button onclick='window.dispatchEvent(new CustomEvent("confirm-award-task", { detail: { childId: ${JSON.stringify(childId)}, taskId: ${JSON.stringify(task.id)} } }))'
                        class="w-full bg-slate-50 hover:bg-[#EAF3E7] border-2 border-slate-100 hover:border-[#BFDCC4] p-4 rounded-2xl flex items-center justify-between transition text-left group active:scale-[0.98]">
                        <div>
                            <h4 class="font-bold text-slate-800 group-hover:text-[#3F5A46] transition">${escapeHtml(task.title)}</h4>
                            <p class="text-xs text-amber-500 font-bold mt-0.5">⭐ +${task.stars}</p>
                        </div>
                        <div class="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center text-[#7FA688] group-hover:bg-[#7FA688] group-hover:text-white transition">
                            <i data-lucide="chevron-right" class="w-4 h-4"></i>
                        </div>
                    </button>
                `;
            });
        }
        html += this._modalClose();
        this._showModal(html);
    }

    showRedeemModal(childId, rewards, childStars) {
        if (!this.modalContainer) return;
        let html = this._modalShell('－⭐', '兌換獎勵', 'text-[#C08650]');
        html += `<p class="text-sm text-slate-400 -mt-2 mb-2">目前星星：<span class="font-bold text-amber-500">⭐ ${childStars}</span></p>`;
        if (!rewards || rewards.length === 0) {
            html += `<p class="text-center text-slate-400 py-6">還沒有獎勵項目，請先到「獎勵」分頁新增。</p>`;
        } else {
            rewards.forEach(reward => {
                const canAfford = childStars >= reward.cost;
                html += `
                    <div class="bg-slate-50 border-2 border-slate-100 p-4 rounded-2xl flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <h4 class="font-bold text-slate-800 truncate">${escapeHtml(reward.title)}</h4>
                            <p class="text-xs text-amber-500 font-bold mt-0.5">⭐ 需要 ${reward.cost}</p>
                        </div>
                        <button ${canAfford ? '' : 'disabled'}
                            onclick='window.dispatchEvent(new CustomEvent("confirm-redeem", { detail: { childId: ${JSON.stringify(childId)}, rewardId: ${JSON.stringify(reward.id)} } }))'
                            class="${canAfford ? 'bg-[#E7A97A] hover:bg-[#DB9A68] text-white shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} px-4 py-2.5 rounded-full text-sm font-bold transition shrink-0 active:scale-95">
                            ${canAfford ? '兌換' : '星星不夠'}
                        </button>
                    </div>
                `;
            });
        }
        html += this._modalClose();
        this._showModal(html);
    }

    // ---------------- Modals: add/edit child ----------------
    showChildForm(existing) {
        if (!this.modalContainer) return;
        const isEdit = !!existing;
        const name = isEdit ? existing.name : '';
        const avatar = isEdit ? existing.avatar : AVATAR_OPTIONS[0];
        let pendingPhoto = isEdit && existing.photo ? existing.photo : null;

        let html = this._modalShell(isEdit ? '✏️' : '👶', isEdit ? '編輯小孩資料' : '新增小孩', 'text-[#7FA688]');
        html += `
            <form id="child-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">照片（選填，會取代下面的表情頭像）</label>
                    <div class="flex items-center gap-3">
                        <div id="child-photo-preview" class="w-16 h-16 rounded-full overflow-hidden bg-[#EAF3E7] flex items-center justify-center text-3xl shrink-0">
                            ${pendingPhoto ? `<img src="${pendingPhoto}" class="w-full h-full object-cover">` : avatar}
                        </div>
                        <label class="cursor-pointer bg-[#EAF3E7] hover:bg-[#DCEAD7] text-[#3F5A46] px-4 py-2.5 rounded-full text-sm font-bold transition">
                            選擇照片
                            <input type="file" id="child-photo-input" accept="image/*" capture="environment" class="hidden">
                        </label>
                        <button type="button" id="child-photo-remove" class="text-slate-400 hover:text-red-500 text-sm font-bold px-2 ${pendingPhoto ? '' : 'hidden'}">移除</button>
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">小孩名字</label>
                    <input type="text" id="child-name-input" required placeholder="例如：小明" value="${escapeHtml(name)}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7FA688] focus:border-[#7FA688] text-slate-800 font-medium">
                </div>
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">表情頭像（沒有照片時顯示）</label>
                    <div class="flex flex-wrap gap-2 text-2xl">
                        ${AVATAR_OPTIONS.map(a => `
                            <label class="cursor-pointer p-2 rounded-full border-2 border-slate-200 hover:border-[#BFDCC4] flex items-center justify-center">
                                <input type="radio" name="child-avatar" value="${a}" ${a === avatar ? 'checked' : ''} class="sr-only peer">
                                <span class="peer-checked:scale-125 peer-checked:drop-shadow transition inline-block">${a}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
                ${isEdit ? `
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">星星數（可直接修改）</label>
                    <input type="number" id="child-stars-input" required min="0" step="1" value="${existing.stars}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7FA688] focus:border-[#7FA688] text-slate-800 font-medium">
                    <p class="text-xs text-slate-400 mt-1">直接輸入正確的星星總數即可，不需要透過任務或獎勵計算。</p>
                </div>
                ` : ''}
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3 rounded-full transition">取消</button>
                    <button type="submit" class="flex-1 bg-[#7FA688] hover:bg-[#6F9678] text-white font-bold py-3 rounded-full shadow-sm shadow-black/5 transition">
                        ${isEdit ? '儲存變更' : '新增小孩'}
                    </button>
                </div>
            </form>
        `;
        html += this._modalClose();
        this._showModal(html);

        const photoInput = document.getElementById('child-photo-input');
        const photoPreview = document.getElementById('child-photo-preview');
        const photoRemoveBtn = document.getElementById('child-photo-remove');

        photoInput.addEventListener('change', async () => {
            const file = photoInput.files && photoInput.files[0];
            if (!file) return;
            try {
                pendingPhoto = await compressImageFile(file);
                photoPreview.innerHTML = `<img src="${pendingPhoto}" class="w-full h-full object-cover">`;
                photoRemoveBtn.classList.remove('hidden');
            } catch (error) {
                console.error('Failed to process photo:', error);
            }
        });

        photoRemoveBtn.addEventListener('click', () => {
            pendingPhoto = null;
            photoInput.value = '';
            const currentAvatar = document.querySelector('input[name="child-avatar"]:checked').value;
            photoPreview.innerHTML = currentAvatar;
            photoRemoveBtn.classList.add('hidden');
        });

        document.getElementById('child-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const newName = document.getElementById('child-name-input').value.trim();
            const newAvatar = document.querySelector('input[name="child-avatar"]:checked').value;
            const starsInput = document.getElementById('child-stars-input');
            const newStars = starsInput ? parseInt(starsInput.value, 10) : undefined;
            if (!newName) return;
            if (isEdit) {
                window.dispatchEvent(new CustomEvent('save-edit-child', { detail: { id: existing.id, name: newName, avatar: newAvatar, stars: newStars, photo: pendingPhoto } }));
            } else {
                window.dispatchEvent(new CustomEvent('save-new-child', { detail: { name: newName, avatar: newAvatar, photo: pendingPhoto } }));
            }
            this.closeModal();
        });
    }

    // ---------------- Modals: add/edit task ----------------
    showTaskForm(existing) {
        if (!this.modalContainer) return;
        const isEdit = !!existing;
        let html = this._modalShell(isEdit ? '✏️' : '📋', isEdit ? '編輯任務' : '新增任務', 'text-[#3F7E8F]');
        html += `
            <form id="task-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">任務內容</label>
                    <input type="text" id="task-title-input" required placeholder="例如：整理房間" value="${isEdit ? escapeHtml(existing.title) : ''}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7FB8C9] focus:border-[#7FB8C9] text-slate-800 font-medium">
                </div>
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">獎勵星星數</label>
                    <input type="number" id="task-stars-input" required min="1" max="100" value="${isEdit ? existing.stars : 5}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#7FB8C9] focus:border-[#7FB8C9] text-slate-800 font-medium">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3 rounded-full transition">取消</button>
                    <button type="submit" class="flex-1 bg-[#7FB8C9] hover:bg-[#6BA8BA] text-white font-bold py-3 rounded-full shadow-sm shadow-black/5 transition">
                        ${isEdit ? '儲存變更' : '新增任務'}
                    </button>
                </div>
            </form>
        `;
        html += this._modalClose();
        this._showModal(html);

        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('task-title-input').value.trim();
            const stars = parseInt(document.getElementById('task-stars-input').value, 10);
            if (!title || isNaN(stars)) return;
            if (isEdit) {
                window.dispatchEvent(new CustomEvent('save-edit-task', { detail: { id: existing.id, title, stars } }));
            } else {
                window.dispatchEvent(new CustomEvent('save-new-task', { detail: { title, stars } }));
            }
            this.closeModal();
        });
    }

    // ---------------- Modals: add/edit reward ----------------
    showRewardForm(existing) {
        if (!this.modalContainer) return;
        const isEdit = !!existing;
        let html = this._modalShell(isEdit ? '✏️' : '🎁', isEdit ? '編輯獎勵' : '新增獎勵', 'text-[#7E67A3]');
        html += `
            <form id="reward-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">獎勵內容</label>
                    <input type="text" id="reward-title-input" required placeholder="例如：玩具兌換" value="${isEdit ? escapeHtml(existing.title) : ''}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#A78FCB] focus:border-[#A78FCB] text-slate-800 font-medium">
                </div>
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">需要星星數</label>
                    <input type="number" id="reward-cost-input" required min="1" max="500" value="${isEdit ? existing.cost : 10}"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#A78FCB] focus:border-[#A78FCB] text-slate-800 font-medium">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3 rounded-full transition">取消</button>
                    <button type="submit" class="flex-1 bg-[#A78FCB] hover:bg-[#9880BC] text-white font-bold py-3 rounded-full shadow-sm shadow-black/5 transition">
                        ${isEdit ? '儲存變更' : '新增獎勵'}
                    </button>
                </div>
            </form>
        `;
        html += this._modalClose();
        this._showModal(html);

        document.getElementById('reward-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('reward-title-input').value.trim();
            const cost = parseInt(document.getElementById('reward-cost-input').value, 10);
            if (!title || isNaN(cost)) return;
            if (isEdit) {
                window.dispatchEvent(new CustomEvent('save-edit-reward', { detail: { id: existing.id, title, cost } }));
            } else {
                window.dispatchEvent(new CustomEvent('save-new-reward', { detail: { title, cost } }));
            }
            this.closeModal();
        });
    }

    // ---------------- Modal: manual deduct stars ----------------
    showDeductStarsModal(childId, childName, currentStars) {
        if (!this.modalContainer) return;
        let html = this._modalShell('➖', `手動扣星星：${escapeHtml(childName || '')}`, 'text-[#C08650]');
        html += `
            <p class="text-sm text-slate-400 -mt-2 mb-2">目前星星：<span class="font-bold text-amber-500">⭐ ${currentStars}</span></p>
            <form id="deduct-stars-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">要扣掉幾顆星星？</label>
                    <input type="number" id="deduct-amount-input" required min="1" max="${Math.max(currentStars, 1)}" value="1"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E7A97A] focus:border-[#E7A97A] text-slate-800 font-medium">
                </div>
                <div>
                    <label class="block text-sm font-bold text-slate-600 mb-1.5">原因（選填）</label>
                    <input type="text" id="deduct-reason-input" placeholder="例如：沒有遵守約定"
                        class="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#E7A97A] focus:border-[#E7A97A] text-slate-800 font-medium">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-500 font-bold py-3 rounded-full transition">取消</button>
                    <button type="submit" class="flex-1 bg-[#E7A97A] hover:bg-[#DB9A68] text-white font-bold py-3 rounded-full shadow-sm shadow-black/5 transition">確認扣除</button>
                </div>
            </form>
        `;
        html += this._modalClose();
        this._showModal(html);

        document.getElementById('deduct-stars-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const amount = parseInt(document.getElementById('deduct-amount-input').value, 10);
            const reason = document.getElementById('deduct-reason-input').value.trim();
            if (!amount || amount <= 0) return;
            window.dispatchEvent(new CustomEvent('confirm-deduct-stars', { detail: { childId, amount, reason } }));
        });
    }

    // ---------------- Modal helpers ----------------
    _modalShell(emoji, title, accentClass) {
        return `
            <div class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
                <div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl max-h-[85vh] flex flex-col animate-pop-in">
                    <div class="flex items-center justify-between pb-4 border-b-2 border-slate-100">
                        <h3 class="font-display text-lg font-semibold text-slate-800 flex items-center gap-2">
                            <span class="${accentClass}">${emoji}</span> ${title}
                        </h3>
                        <button onclick="document.getElementById('modal-container').innerHTML = ''" class="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100">
                            <i data-lucide="x" class="w-5 h-5"></i>
                        </button>
                    </div>
                    <div class="overflow-y-auto py-4 space-y-3 flex-1">
        `;
    }

    _modalClose() {
        return `</div></div></div>`;
    }

    _showModal(html) {
        this.modalContainer.innerHTML = html;
        this._icons();
    }

    closeModal() {
        if (this.modalContainer) this.modalContainer.innerHTML = '';
    }

    _icons() {
        if (typeof lucide !== 'undefined') lucide.createIcons();
    }
}
