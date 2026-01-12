<template>
  <div class="session-panel">
    <div class="panel-header">
      <h3>会话管理</h3>
      <button @click="createNewSession" class="btn-new">新建</button>
    </div>

    <div class="session-list">
      <div v-for="session in sessions" :key="session.id" class="session-item"
        :class="{ active: session.id === activeSessionId }" @click="selectSession(session.id)">
        <div class="session-icon">📊</div>
        <div class="session-info">
          <div class="session-name">{{ session.name }}</div>
          <div class="session-meta">
            <span>{{ session.nodeCount }} 节点</span>
            <span>{{ session.edgeCount }} 边</span>
          </div>
          <div class="session-time">{{ formatTime(session.createdAt) }}</div>
        </div>
        <button @click.stop="deleteSession(session.id)" class="btn-delete" title="删除会话">
          x

        </button>
      </div>
    </div>

    <div v-if="sessions.length === 0" class="empty-state">
      <div class="empty-icon">📊</div>
      <div class="empty-text">暂无会话</div>
      <button @click="createNewSession" class="btn-create">创建第一个会话</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSessionStore } from '../../stores/session'
import { pluginManager } from '../../core/plugin'

const sessionStore = useSessionStore()

// 防止快速重复点击的标志
const isSelecting = ref(false)

// 使用 computed 从 store 获取数据
const sessions = computed(() => sessionStore.sessions)
const activeSessionId = computed(() => sessionStore.activeSessionId)

// 创建新会话
function createNewSession() {
  const eventBus = pluginManager.getEventBus()

  console.log('[SessionPanel] Creating new session...')
  console.log('[SessionPanel] Current active session ID:', sessionStore.activeSessionId)

  // 在创建新会话前，先保存当前会话数据
  if (sessionStore.activeSessionId) {
    console.log('[SessionPanel] Emitting session:save-current for:', sessionStore.activeSessionId)
    eventBus.emit('session:save-current', sessionStore.activeSessionId)
  }

  // 创建新会话
  const newSession = sessionStore.createSession()
  console.log('[SessionPanel] New session created:', newSession.id, newSession.name)

  // 触发事件通知其他组件（保持兼容性）
  eventBus.emit('session:created', newSession)
  eventBus.emit('session:selected', newSession)
}

// 选择会话
function selectSession(id: string) {
  console.log('[SessionPanel] selectSession called with id:', id)
  console.log('[SessionPanel] Current activeSessionId:', sessionStore.activeSessionId)

  // 如果正在切换中，忽略新的点击
  if (isSelecting.value) {
    console.log('[SessionPanel] Already selecting, ignoring this call')
    return
  }

  // 如果已经是当前会话，直接返回，不做任何操作
  if (sessionStore.activeSessionId === id) {
    console.log('[SessionPanel] Already in this session, skipping')
    return
  }

  // 设置切换标志
  isSelecting.value = true

  try {
    // 在切换会话前，触发保存当前会话数据的事件
    if (sessionStore.activeSessionId) {
      const eventBus = pluginManager.getEventBus()
      console.log('[SessionPanel] Saving current session:', sessionStore.activeSessionId)
      eventBus.emit('session:save-current', sessionStore.activeSessionId)
    }

    // 切换会话
    sessionStore.setActiveSession(id)

    // 触发事件通知其他组件加载新会话数据
    const session = sessions.value.find(s => s.id === id)
    if (session) {
      const eventBus = pluginManager.getEventBus()
      eventBus.emit('session:selected', session)
    }
  } finally {
    // 延迟重置标志，防止快速连续点击
    setTimeout(() => {
      isSelecting.value = false
    }, 300)
  }
}

// 删除会话
function deleteSession(id: string) {
  const eventBus = pluginManager.getEventBus()

  // 如果删除的是当前会话，先保存数据
  if (sessionStore.activeSessionId === id) {
    eventBus.emit('session:save-current', id)
  }

  sessionStore.deleteSession(id)

  // 触发事件
  eventBus.emit('session:deleted', id)

  // 如果切换到了新的会话，加载数据
  if (sessionStore.activeSessionId) {
    const newSession = sessions.value.find(s => s.id === sessionStore.activeSessionId)
    if (newSession) {
      eventBus.emit('session:selected', newSession)
    }
  }
}

// 格式化时间
function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()

  if (diff < 60000) {
    return '刚刚'
  } else if (diff < 3600000) {
    return `${Math.floor(diff / 60000)} 分钟前`
  } else if (diff < 86400000) {
    return `${Math.floor(diff / 3600000)} 小时前`
  } else {
    return date.toLocaleDateString()
  }
}

onMounted(() => {
  // 如果没有会话，创建默认会话
  if (sessions.value.length === 0) {
    createNewSession()
  }
})

defineExpose({
  createNewSession,
  selectSession
})
</script>

<style lang="scss" scoped>
.session-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f7f9fa;
  color: #202124;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e3e5e7;
}

.panel-header h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.btn-new {
  padding: 6px 12px;
  background: #2196F3;
  border: none;
  border-radius: 4px;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-new:hover {
  background: #1976D2;
}

.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.session-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  margin-bottom: 8px;
  background: #fff;
  border: 1px solid #e3e5e7;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.session-item:hover {
  background: #f0f4f8;
  border-color: #c5cdd5;
}

.session-item.active {
  background: rgba(33, 150, 243, 0.2);
  border-color: #2196F3;
}

.session-icon {
  font-size: 24px;
  line-height: 1;
}

.session-info {
  flex: 1;
  min-width: 0;
}

.session-name {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.session-meta {
  display: flex;
  gap: 12px;
  font-size: 11px;
  color: #5f6368;
  margin-bottom: 4px;
}

.session-time {
  font-size: 11px;
  color: #80868b;
}

.btn-delete {
  width: 24px;
  height: 24px;
  padding: 0;
  background: #f0f4f8;
  border: none;
  border-radius: 4px;
  color: #5f6368;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-delete:hover {
  background: #f44336;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 32px;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.3;
}

.empty-text {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 16px;
}

.btn-create {
  padding: 8px 16px;
  background: #2196F3;
  border: none;
  border-radius: 6px;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-create:hover {
  background: #1976D2;
}
</style>
