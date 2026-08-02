/**
 * UIRenderer class for 寶貝升級計劃 (Baby Upgrade) PWA.
 * Design system: one primary color (sage green), two neutrals (white / off-white),
 * one soft accent, Lucide line icons only (no emoji), consistent 16px radius
 * and a single subtle shadow. Renders dashboard, kids/tasks/rewards
 * management, history, and modals.
 */

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getInitial(name) {
    return (name || '?').trim().charAt(0).toUpperCase() || '?';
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

// Shared style tokens (kept in one place so every card/button/input matches).
const CARD = 'bg-white rounded-2xl border border-[#E5E8E3] shadow-soft';
const INPUT = 'w-full px-4 py-3 rounded-2xl border border-[#E5E8E3] focus:outline-none focus:ring-2 focus:ring-[#7BA67A] focus:border-[#7BA67A] text-[#2B322C] text-sm';
const LABEL = 'block text-sm font-medium text-[#767F76] mb-1.5';
const BTN_PRIMARY = 'bg-[#7BA67A] hover:bg-[#6F8E6D] text-white font-medium transition active:scale-[0.98]';
const BTN_SECONDARY = 'bg-white border border-[#7BA67A] text-[#6F8E6D] hover:bg-[#F1F6F0] font-medium transition active:scale-[0.98]';
const BTN_GHOST = 'bg-[#F1F4F0] hover:bg-[#E5E8E3] text-[#767F76] font-medium transition';
const ICON_BTN = 'text-[#A8AFA6] hover:text-[#6F8E6D] hover:bg-[#F1F4F0] p-2.5 rounded-xl transition';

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
            item.classList.toggle('text-[#6F8E6D]', active);
            item.classList.toggle('text-[#A8AFA6]', !active);
        });
    }

    // ---------------- Dashboard ----------------
    renderDashboard(state) {
        if (!this.dashboardView) return;
        const data = state.getData();
        const children = data.children || [];
        const tasks = data.tasks || [];
        const rewards = data.rewards || [];

        const todayKey = new Date().toDateString();
        const todayTaskCount = (data.history || []).filter(h => h.type === 'task' && new Date(h.timestamp).toDateString() === todayKey).length;

        let html = `
            <div class="space-y-6">
                <div class="${CARD} p-6">
                    <h1 class="text-lg font-semibold text-[#2B322C]">歡迎回來</h1>
                    <p class="text-sm text-[#767F76] mt-1">${todayTaskCount > 0 ? `今天已完成 ${todayTaskCount} 個任務` : '今天還沒有任務紀錄'}</p>
                </div>

                <div>
                    <div class="flex items-center justify-between mb-3">
                        <h2 class="text-base font-semibold text-[#2B322C]">小朋友</h2>
                    </div>
        `;

        if (children.length === 0) {
            html += this._emptyState('還沒有加入小朋友，點右上角「新增小孩」開始吧');
        } else {
            html += `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">`;
            children.forEach(child => {
                html += `
                    <div class="${CARD} p-5 flex flex-col gap-4">
                        <div class="flex items-center gap-3">
                            ${this._avatar(child, 'w-12 h-12', 'text-base')}
                            <div class="flex-1 min-w-0">
                                <h3 class="font-medium text-[#2B322C] truncate">${escapeHtml(child.name)}</h3>
                                <div class="flex items-center gap-1 text-sm text-[#767F76] mt-0.5" data-star-value="${child.id}">
                                    <i data-lucide="star" class="w-3.5 h-3.5"></i><span>${child.stars}</span>
                                </div>
                            </div>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="window.dispatchEvent(new CustomEvent('open-award-modal', { detail: '${child.id}' }))"
                                class="flex-1 ${BTN_PRIMARY} py-2.5 px-3 rounded-2xl text-sm flex items-center justify-center gap-1.5">
                                <i data-lucide="star" class="w-4 h-4"></i> 星星獎勵
                            </button>
                            <button onclick="window.dispatchEvent(new CustomEvent('open-redeem-modal', { detail: '${child.id}' }))"
                                class="flex-1 ${BTN_SECONDARY} py-2.5 px-3 rounded-2xl text-sm flex items-center justify-center gap-1.5">
                                <i data-lucide="gift" class="w-4 h-4"></i> 兌換
                            </button>
                        </div>
                    </div>
                `;
            });
            html += `</div>`;
        }

        html += `
                </div>
                <div class="${CARD} p-5 flex items-center justify-around">
                    <div class="flex items-center gap-2 text-[#2B322C]">
                        <i data-lucide="list-checks" class="w-4 h-4 text-[#767F76]"></i>
                        <span class="font-medium">${tasks.length}</span>
                        <span class="text-sm text-[#767F76]">任務</span>
                    </div>
                    <div class="w-px h-5 bg-[#E5E8E3]"></div>
                    <div class="flex items-center gap-2 text-[#2B322C]">
                        <i data-lucide="gift" class="w-4 h-4 text-[#767F76]"></i>
                        <span class="font-medium">${rewards.length}</span>
                        <span class="text-sm text-[#767F76]">獎勵</span>
                    </div>
                    <div class="w-px h-5 bg-[#E5E8E3]"></div>
                    <div class="flex items-center gap-2 text-[#2B322C]">
                        <i data-lucide="users" class="w-4 h-4 text-[#767F76]"></i>
                        <span class="font-medium">${children.length}</span>
                        <span class="text-sm text-[#767F76]">小孩</span>
                    </div>
                </div>
            </div>
        `;

        this.dashboardView.innerHTML = html;
        this._icons();
    }

    _emptyState(msg) {
        return `<div class="${CARD} p-10 text-center text-[#767F76]">
            <i data-lucide="sprout" class="w-6 h-6 mx-auto mb-2 text-[#A8AFA6]"></i>
            <p class="text-sm">${msg}</p>
        </div>`;
    }

    _sectionHeader(iconName, title, sub, addEvent, addLabel) {
        return `
            <div class="flex items-center justify-between">
                <div>
                    <h1 class="text-lg font-semibold text-[#2B322C] flex items-center gap-2">
                        <i data-lucide="${iconName}" class="w-5 h-5 text-[#767F76]"></i> ${title}
                    </h1>
                    <p class="text-sm text-[#767F76] mt-0.5">${sub}</p>
                </div>
                <button onclick="window.dispatchEvent(new CustomEvent('${addEvent}'))"
                    class="${BTN_PRIMARY} px-4 py-2.5 rounded-2xl text-sm flex items-center gap-1.5">
                    <i data-lucide="plus" class="w-4 h-4"></i> ${addLabel}
                </button>
            </div>
        `;
    }

    /** Renders a child's avatar: an uploaded photo if present, otherwise an initial monogram. */
    _avatar(child, boxClass, textClass) {
        const frame = `${boxClass} rounded-full shrink-0 bg-[#DCE8D7] text-[#4A5F49]`;
        if (child.photo) {
            return `<div class="${frame} overflow-hidden"><img src="${child.photo}" alt="" class="w-full h-full object-cover"></div>`;
        }
        return `<div class="${frame} flex items-center justify-center font-semibold ${textClass}">${escapeHtml(getInitial(child.name))}</div>`;
    }

    // ---------------- Kids management ----------------
    renderKids(state) {
        if (!this.kidsView) return;
        const data = state.getData();
        const children = data.children || [];

        let html = `<div class="space-y-6">`;
        html += this._sectionHeader('users', '管理小孩', '新增、編輯或移除小孩的個人檔案', 'open-add-child-modal', '新增小孩');
        html += `<div class="space-y-3">`;

        if (children.length === 0) {
            html += this._emptyState('還沒有小孩檔案，點「新增小孩」建立第一個');
        } else {
            children.forEach(child => {
                html += `
                    <div class="${CARD} p-4 flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            ${this._avatar(child, 'w-11 h-11', 'text-sm')}
                            <div class="min-w-0">
                                <h3 class="font-medium text-[#2B322C] truncate">${escapeHtml(child.name)}</h3>
                                <div class="flex items-center gap-1 text-sm text-[#767F76] mt-0.5" data-star-value="${child.id}">
                                    <i data-lucide="star" class="w-3.5 h-3.5"></i> ${child.stars}
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-child-modal", { detail: ${JSON.stringify(child.id)} }))'
                                class="${ICON_BTN}" title="編輯資料／星星數"><i data-lucide="pencil" class="w-[18px] h-[18px]"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("open-deduct-modal", { detail: ${JSON.stringify(child.id)} }))'
                                class="${ICON_BTN}" title="手動扣星星"><i data-lucide="minus-circle" class="w-[18px] h-[18px]"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-child", { detail: ${JSON.stringify(child.id)} }))'
                                class="text-[#A8AFA6] hover:text-red-500 hover:bg-red-50 p-2.5 rounded-xl transition" title="刪除小孩"><i data-lucide="trash-2" class="w-[18px] h-[18px]"></i></button>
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

        let html = `<div class="space-y-6">`;
        html += this._sectionHeader('list-checks', '管理任務', '設定約定事項或每日任務，完成可獲得星星', 'open-add-task-modal', '新增任務');
        html += `<div class="space-y-3">`;

        if (tasks.length === 0) {
            html += this._emptyState('還沒有任務，點「新增任務」新增第一個');
        } else {
            tasks.forEach(task => {
                html += `
                    <div class="${CARD} p-4 flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-full bg-[#DCE8D7] text-[#4A5F49] flex items-center justify-center shrink-0">
                                <i data-lucide="check" class="w-[18px] h-[18px]"></i>
                            </div>
                            <div class="min-w-0">
                                <h3 class="font-medium text-[#2B322C] truncate">${escapeHtml(task.title)}</h3>
                                <div class="flex items-center gap-1 text-sm text-[#767F76] mt-0.5">
                                    <i data-lucide="star" class="w-3.5 h-3.5"></i> ${task.stars}
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-task-modal", { detail: ${JSON.stringify(task.id)} }))'
                                class="${ICON_BTN}"><i data-lucide="pencil" class="w-[18px] h-[18px]"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-task", { detail: ${JSON.stringify(task.id)} }))'
                                class="text-[#A8AFA6] hover:text-red-500 hover:bg-red-50 p-2.5 rounded-xl transition"><i data-lucide="trash-2" class="w-[18px] h-[18px]"></i></button>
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

        let html = `<div class="space-y-6">`;
        html += this._sectionHeader('gift', '獎勵商店', '設定星星可以兌換的獎勵項目', 'open-add-reward-modal', '新增獎勵');
        html += `<div class="space-y-3">`;

        if (rewards.length === 0) {
            html += this._emptyState('還沒有獎勵項目，點「新增獎勵」新增第一個');
        } else {
            rewards.forEach(reward => {
                html += `
                    <div class="${CARD} p-4 flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-full bg-[#DCE8D7] text-[#4A5F49] flex items-center justify-center shrink-0">
                                <i data-lucide="gift" class="w-[18px] h-[18px]"></i>
                            </div>
                            <div class="min-w-0">
                                <h3 class="font-medium text-[#2B322C] truncate">${escapeHtml(reward.title)}</h3>
                                <div class="flex items-center gap-1 text-sm text-[#767F76] mt-0.5">
                                    <i data-lucide="star" class="w-3.5 h-3.5"></i> 需要 ${reward.cost}
                                </div>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button onclick='window.dispatchEvent(new CustomEvent("open-edit-reward-modal", { detail: ${JSON.stringify(reward.id)} }))'
                                class="${ICON_BTN}"><i data-lucide="pencil" class="w-[18px] h-[18px]"></i></button>
                            <button onclick='window.dispatchEvent(new CustomEvent("delete-reward", { detail: ${JSON.stringify(reward.id)} }))'
                                class="text-[#A8AFA6] hover:text-red-500 hover:bg-red-50 p-2.5 rounded-xl transition"><i data-lucide="trash-2" class="w-[18px] h-[18px]"></i></button>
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
            <div class="space-y-6">
                <div>
                    <h1 class="text-lg font-semibold text-[#2B322C] flex items-center gap-2">
                        <i data-lucide="history" class="w-5 h-5 text-[#767F76]"></i> 活動紀錄
                    </h1>
                    <p class="text-sm text-[#767F76] mt-0.5">星星獲得與兌換的完整記錄</p>
                </div>
                <div class="space-y-3">
        `;

        if (history.length === 0) {
            html += this._emptyState('目前還沒有任何紀錄');
        } else {
            const sorted = [...history].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            sorted.forEach(item => {
                const isTask = item.type === 'task';
                const isDeduct = item.type === 'manual_deduct';
                const iconName = isTask ? 'check' : isDeduct ? 'minus' : 'gift';
                const amountClass = isTask ? 'text-[#6F8E6D]' : 'text-[#767F76]';
                const dateStr = new Date(item.timestamp).toLocaleString('zh-TW');
                html += `
                    <div class="${CARD} p-4 flex items-center justify-between">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-9 h-9 rounded-full bg-[#F1F4F0] text-[#767F76] flex items-center justify-center shrink-0">
                                <i data-lucide="${iconName}" class="w-4 h-4"></i>
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <span class="font-medium text-[#2B322C]">${escapeHtml(item.childName)}</span>
                                    <span class="text-xs text-[#A8AFA6]">${dateStr}</span>
                                </div>
                                <p class="text-sm text-[#767F76] mt-0.5 truncate">${escapeHtml(item.title)}</p>
                            </div>
                        </div>
                        <div class="font-medium ${amountClass} text-sm shrink-0 pl-2 flex items-center gap-1">
                            ${isTask ? '+' : ''}${item.amount} <i data-lucide="star" class="w-3.5 h-3.5"></i>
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
        let html = this._modalShell('star', `給 ${escapeHtml(childName || '')} 星星獎勵`);
        if (!tasks || tasks.length === 0) {
            html += `<p class="text-center text-[#767F76] text-sm py-6">還沒有任務，請先到「任務」分頁新增</p>`;
        } else {
            tasks.forEach(task => {
                html += `
                    <button onclick='window.dispatchEvent(new CustomEvent("confirm-award-task", { detail: { childId: ${JSON.stringify(childId)}, taskId: ${JSON.stringify(task.id)} } }))'
                        class="w-full bg-[#F8F8F4] hover:bg-[#F1F6F0] border border-[#E5E8E3] hover:border-[#7BA67A] p-4 rounded-2xl flex items-center justify-between transition text-left group active:scale-[0.98]">
                        <div>
                            <h4 class="font-medium text-[#2B322C]">${escapeHtml(task.title)}</h4>
                            <p class="text-sm text-[#767F76] mt-0.5 flex items-center gap-1"><i data-lucide="star" class="w-3.5 h-3.5"></i> +${task.stars}</p>
                        </div>
                        <i data-lucide="chevron-right" class="w-4 h-4 text-[#A8AFA6] group-hover:text-[#6F8E6D] transition"></i>
                    </button>
                `;
            });
        }
        html += this._modalClose();
        this._showModal(html);
    }

    showRedeemModal(childId, rewards, childStars) {
        if (!this.modalContainer) return;
        let html = this._modalShell('gift', '兌換獎勵');
        html += `<p class="text-sm text-[#767F76] -mt-2 mb-2 flex items-center gap-1">目前星星：<span class="font-medium text-[#2B322C] flex items-center gap-1">${childStars} <i data-lucide="star" class="w-3.5 h-3.5"></i></span></p>`;
        if (!rewards || rewards.length === 0) {
            html += `<p class="text-center text-[#767F76] text-sm py-6">還沒有獎勵項目，請先到「獎勵」分頁新增</p>`;
        } else {
            rewards.forEach(reward => {
                const canAfford = childStars >= reward.cost;
                html += `
                    <div class="bg-[#F8F8F4] border border-[#E5E8E3] p-4 rounded-2xl flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <h4 class="font-medium text-[#2B322C] truncate">${escapeHtml(reward.title)}</h4>
                            <p class="text-sm text-[#767F76] mt-0.5 flex items-center gap-1"><i data-lucide="star" class="w-3.5 h-3.5"></i> 需要 ${reward.cost}</p>
                        </div>
                        <button ${canAfford ? '' : 'disabled'}
                            onclick='window.dispatchEvent(new CustomEvent("confirm-redeem", { detail: { childId: ${JSON.stringify(childId)}, rewardId: ${JSON.stringify(reward.id)} } }))'
                            class="${canAfford ? BTN_PRIMARY : 'bg-[#E5E8E3] text-[#A8AFA6] cursor-not-allowed'} px-4 py-2.5 rounded-2xl text-sm shrink-0">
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
        let pendingPhoto = isEdit && existing.photo ? existing.photo : null;

        let html = this._modalShell(isEdit ? 'pencil' : 'user-plus', isEdit ? '編輯小孩資料' : '新增小孩');
        html += `
            <form id="child-form" class="space-y-4">
                <div>
                    <label class="${LABEL}">照片（選填）</label>
                    <div class="flex items-center gap-3">
                        <div id="child-photo-preview" class="w-14 h-14 rounded-full overflow-hidden bg-[#DCE8D7] text-[#4A5F49] flex items-center justify-center font-semibold shrink-0">
                            ${pendingPhoto ? `<img src="${pendingPhoto}" class="w-full h-full object-cover">` : escapeHtml(getInitial(name))}
                        </div>
                        <label class="cursor-pointer ${BTN_GHOST} px-4 py-2.5 rounded-2xl text-sm">
                            選擇照片
                            <input type="file" id="child-photo-input" accept="image/*" capture="environment" class="hidden">
                        </label>
                        <button type="button" id="child-photo-remove" class="text-[#A8AFA6] hover:text-red-500 text-sm px-2 ${pendingPhoto ? '' : 'hidden'}">移除</button>
                    </div>
                </div>
                <div>
                    <label class="${LABEL}">小孩名字</label>
                    <input type="text" id="child-name-input" required placeholder="例如：小明" value="${escapeHtml(name)}" class="${INPUT}">
                </div>
                ${isEdit ? `
                <div>
                    <label class="${LABEL}">星星數（可直接修改）</label>
                    <input type="number" id="child-stars-input" required min="0" step="1" value="${existing.stars}" class="${INPUT}">
                    <p class="text-xs text-[#A8AFA6] mt-1">直接輸入正確的星星總數即可，不需要透過任務或獎勵計算</p>
                </div>
                ` : ''}
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 ${BTN_GHOST} py-3 rounded-2xl">取消</button>
                    <button type="submit" class="flex-1 ${BTN_PRIMARY} py-3 rounded-2xl">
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
            photoPreview.innerHTML = escapeHtml(getInitial(document.getElementById('child-name-input').value));
            photoRemoveBtn.classList.add('hidden');
        });

        document.getElementById('child-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const newName = document.getElementById('child-name-input').value.trim();
            const starsInput = document.getElementById('child-stars-input');
            const newStars = starsInput ? parseInt(starsInput.value, 10) : undefined;
            if (!newName) return;
            if (isEdit) {
                window.dispatchEvent(new CustomEvent('save-edit-child', { detail: { id: existing.id, name: newName, stars: newStars, photo: pendingPhoto } }));
            } else {
                window.dispatchEvent(new CustomEvent('save-new-child', { detail: { name: newName, photo: pendingPhoto } }));
            }
            this.closeModal();
        });
    }

    // ---------------- Modals: add/edit task ----------------
    showTaskForm(existing) {
        if (!this.modalContainer) return;
        const isEdit = !!existing;
        let html = this._modalShell(isEdit ? 'pencil' : 'list-checks', isEdit ? '編輯任務' : '新增任務');
        html += `
            <form id="task-form" class="space-y-4">
                <div>
                    <label class="${LABEL}">任務內容</label>
                    <input type="text" id="task-title-input" required placeholder="例如：整理房間" value="${isEdit ? escapeHtml(existing.title) : ''}" class="${INPUT}">
                </div>
                <div>
                    <label class="${LABEL}">獎勵星星數</label>
                    <input type="number" id="task-stars-input" required min="1" max="100" value="${isEdit ? existing.stars : 5}" class="${INPUT}">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 ${BTN_GHOST} py-3 rounded-2xl">取消</button>
                    <button type="submit" class="flex-1 ${BTN_PRIMARY} py-3 rounded-2xl">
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
        let html = this._modalShell(isEdit ? 'pencil' : 'gift', isEdit ? '編輯獎勵' : '新增獎勵');
        html += `
            <form id="reward-form" class="space-y-4">
                <div>
                    <label class="${LABEL}">獎勵內容</label>
                    <input type="text" id="reward-title-input" required placeholder="例如：玩具兌換" value="${isEdit ? escapeHtml(existing.title) : ''}" class="${INPUT}">
                </div>
                <div>
                    <label class="${LABEL}">需要星星數</label>
                    <input type="number" id="reward-cost-input" required min="1" max="500" value="${isEdit ? existing.cost : 10}" class="${INPUT}">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 ${BTN_GHOST} py-3 rounded-2xl">取消</button>
                    <button type="submit" class="flex-1 ${BTN_PRIMARY} py-3 rounded-2xl">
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
        let html = this._modalShell('minus-circle', `手動扣星星：${escapeHtml(childName || '')}`);
        html += `
            <p class="text-sm text-[#767F76] -mt-2 mb-2 flex items-center gap-1">目前星星：<span class="font-medium text-[#2B322C] flex items-center gap-1">${currentStars} <i data-lucide="star" class="w-3.5 h-3.5"></i></span></p>
            <form id="deduct-stars-form" class="space-y-4">
                <div>
                    <label class="${LABEL}">要扣掉幾顆星星？</label>
                    <input type="number" id="deduct-amount-input" required min="1" max="${Math.max(currentStars, 1)}" value="1" class="${INPUT}">
                </div>
                <div>
                    <label class="${LABEL}">原因（選填）</label>
                    <input type="text" id="deduct-reason-input" placeholder="例如：沒有遵守約定" class="${INPUT}">
                </div>
                <div class="flex gap-3 pt-2">
                    <button type="button" onclick="document.getElementById('modal-container').innerHTML = ''"
                        class="flex-1 ${BTN_GHOST} py-3 rounded-2xl">取消</button>
                    <button type="submit" class="flex-1 ${BTN_PRIMARY} py-3 rounded-2xl">確認扣除</button>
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
    _modalShell(iconName, title) {
        return `
            <div class="fixed inset-0 bg-[#2B322C]/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
                <div class="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 shadow-soft max-h-[85vh] flex flex-col animate-pop-in">
                    <div class="flex items-center justify-between pb-4 border-b border-[#E5E8E3]">
                        <h3 class="text-base font-semibold text-[#2B322C] flex items-center gap-2">
                            <i data-lucide="${iconName}" class="w-[18px] h-[18px] text-[#6F8E6D]"></i> ${title}
                        </h3>
                        <button onclick="document.getElementById('modal-container').innerHTML = ''" class="text-[#A8AFA6] hover:text-[#2B322C] p-1.5 rounded-xl hover:bg-[#F1F4F0]">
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
