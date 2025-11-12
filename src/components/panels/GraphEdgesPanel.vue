<template>
  <ResizablePanelGroup>
    <!-- 边列表面板 -->
    <CollapsiblePanel 
      title="边" 
      :default-collapsed="false"
      class="edges-list-panel"
    >
      <template #actions>
        <div class="edge-count">{{ edges.length }}</div>
      </template>

      <!-- 搜索过滤 -->
      <div class="search-box">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="搜索 ID 或节点..."
          class="search-input"
        />
        <button v-if="searchQuery" @click="searchQuery = ''" class="clear-btn">✕</button>
      </div>

      <!-- 边列表 -->
      <div class="elements-list">
        <div 
          v-for="edge in filteredEdges" 
          :key="edge.id"
          :class="['element-item', { selected: selectedEdge?.id === edge.id }]"
          @click="selectEdge(edge)"
          @dblclick="focusEdge(edge)"
        >
          <div class="edge-indicator" :style="{ backgroundColor: edge.color }"></div>
          <div class="element-info">
            <div class="element-label">{{ edge.label || '未命名' }}</div>
            <div class="element-id">{{ edge.source }} → {{ edge.target }}</div>
            <div class="edge-style">
              {{ edge.lineStyle }} · {{ edge.arrowShape }}
            </div>
          </div>
          <button @click.stop="showHistory(edge)" class="history-btn" title="查看历史">
            📜
          </button>
        </div>
        <div v-if="filteredEdges.length === 0" class="empty-state">
          {{ searchQuery ? '未找到匹配的边' : '暂无边' }}
        </div>
      </div>
    </CollapsiblePanel>

    <!-- 详情/历史面板 -->
    <CollapsiblePanel 
      :title="historyVisible ? '历史记录' : '边详情'" 
      :default-collapsed="false"
      class="details-panel"
    >
      <!-- 历史记录 -->
      <div v-if="historyVisible" class="history-content">
        <div class="history-header-info">
          <h4>{{ historyEdge?.label || historyEdge?.id }}</h4>
          <div class="history-actions">
            <button @click="exportHistory" class="export-btn" title="导出为命令">📋</button>
            <button @click="historyVisible = false" class="close-btn">✕</button>
          </div>
        </div>
        <div class="history-list">
          <div 
            v-for="(record, index) in edgeHistory" 
            :key="index"
            class="history-item"
          >
            <div class="history-time">{{ formatTime(record.timestamp) }}</div>
            <div class="history-action">{{ record.action }}</div>
            <div v-if="record.changes" class="history-changes">
              <div v-for="(value, key) in record.changes" :key="key" class="change-item">
                <span class="change-key">{{ key }}:</span>
                <span class="change-value">{{ value }}</span>
              </div>
            </div>
          </div>
          <div v-if="edgeHistory.length === 0" class="empty-state">
            暂无历史记录
          </div>
        </div>
      </div>

      <!-- 边详情 -->
      <div v-else-if="selectedEdge" class="details-content">
        <div class="detail-row">
          <span class="detail-label">ID:</span>
          <span class="detail-value">{{ selectedEdge.id }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">标签:</span>
          <span class="detail-value">{{ selectedEdge.label || '无' }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">源:</span>
          <span class="detail-value">{{ selectedEdge.source }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">目标:</span>
          <span class="detail-value">{{ selectedEdge.target }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">颜色:</span>
          <span class="detail-value">
            <span class="color-preview" :style="{ backgroundColor: selectedEdge.color }"></span>
            {{ selectedEdge.color }}
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-label">线宽:</span>
          <span class="detail-value">{{ selectedEdge.width }}px</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">箭头:</span>
          <span class="detail-value">{{ selectedEdge.arrowShape }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">曲线:</span>
          <span class="detail-value">{{ selectedEdge.curveStyle }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">线条:</span>
          <span class="detail-value">{{ selectedEdge.lineStyle }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">不透明度:</span>
          <span class="detail-value">{{ Math.round(selectedEdge.opacity * 100) }}%</span>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        选择一条边查看详情
      </div>
    </CollapsiblePanel>
  </ResizablePanelGroup>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { pluginManager } from '@/core/plugin'
import CollapsiblePanel from '@/components/common/CollapsiblePanel.vue'
import ResizablePanelGroup from '@/components/common/ResizablePanelGroup.vue'
import { CommandExecutor } from '@/utils/commandExecutor'

interface GraphEdge {
  id: string
  source: string
  target: string
  label?: string
  color: string
  width: number
  arrowShape: string
  curveStyle: string
  lineStyle: string
  opacity: number
}

interface HistoryRecord {
  timestamp: number
  action: string
  changes?: Record<string, any>
}

const searchQuery = ref('')
const selectedEdge = ref<GraphEdge | null>(null)
const historyVisible = ref(false)
const historyEdge = ref<GraphEdge | null>(null)

const edges = ref<GraphEdge[]>([])
const edgeHistoryMap = ref<Map<string, HistoryRecord[]>>(new Map())

// 过滤后的边
const filteredEdges = computed(() => {
  if (!searchQuery.value) return edges.value
  const query = searchQuery.value.toLowerCase()
  return edges.value.filter(edge => 
    edge.id.toLowerCase().includes(query) ||
    edge.source.toLowerCase().includes(query) ||
    edge.target.toLowerCase().includes(query)
  )
})

// 当前边的历史记录
const edgeHistory = computed(() => {
  if (!historyEdge.value) return []
  return edgeHistoryMap.value.get(historyEdge.value.id) || []
})

// 选择边（单击）
function selectEdge(edge: GraphEdge) {
  selectedEdge.value = edge
  historyVisible.value = false
}

// 双击聚焦边
function focusEdge(edge: GraphEdge) {
  pluginManager.getEventBus().emit('graph:focusEdge', edge.id)
}

// 显示历史记录
function showHistory(edge: GraphEdge) {
  historyEdge.value = edge
  historyVisible.value = true
  selectedEdge.value = null
}

// 导出历史记录为命令
function exportHistory() {
  if (!historyEdge.value) return
  
  const history = edgeHistory.value
  if (history.length === 0) {
    alert('暂无历史记录')
    return
  }
  
  // 将历史记录转换为命令
  const commands = history.map(record => {
    return CommandExecutor.historyToCommand(record)
  }).filter(cmd => !cmd.startsWith('#'))  // 过滤掉注释
  
  // 生成脚本内容
  const script = `#!/bin/bash
# 历史记录导出
# 边: ${historyEdge.value.label || historyEdge.value.id}
# 导出时间: ${new Date().toLocaleString('zh-CN')}
# 
# 使用方法：
# 1. 在命令面板中逐行粘贴执行
# 2. 或保存为脚本文件批量执行

${commands.join('\n')}
`
  
  // 复制到剪贴板
  navigator.clipboard.writeText(script).then(() => {
    alert('历史记录已复制到剪贴板！')
  }).catch(err => {
    console.error('复制失败:', err)
    // 降级方案：显示在对话框中
    const textarea = document.createElement('textarea')
    textarea.value = script
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    alert('历史记录已复制到剪贴板！')
  })
}

// 格式化时间
function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 监听图事件，更新数据
pluginManager.getEventBus().on('graph:edgeAdded', (data: any) => {
  edges.value.push({
    id: data.id,
    source: data.source,
    target: data.target,
    label: data.label,
    color: data.color,
    width: data.width,
    arrowShape: data.arrowShape,
    curveStyle: data.curveStyle,
    lineStyle: data.lineStyle,
    opacity: data.opacity
  })
  
  const history = edgeHistoryMap.value.get(data.id) || []
  history.push({
    timestamp: Date.now(),
    action: '创建边',
    changes: {
      source: data.source,
      target: data.target,
      label: data.label
    }
  })
  edgeHistoryMap.value.set(data.id, history)
})

defineExpose({
  refreshData: () => {
    // 刷新数据的方法
  }
})
</script>

<style lang="scss" scoped>
.edges-list-panel,
.details-panel {
  display: flex;
  flex-direction: column;
  min-height: 45px;
  height: 100%;
  overflow: hidden;
}

/* 确保面板内容区域正确分配空间 */
.edges-list-panel :deep(.panel-content),
.details-panel :deep(.panel-content) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.edge-count {
  padding: 4px 12px;
  font-size: 11px;
  background: #fff3e0;
  color: #ff9800;
  border-radius: 6px;
  font-weight: 600;
}

.search-box {
  padding: 8px 12px;
  border-bottom: 1px solid #e3e5e7;
  position: relative;
  flex-shrink: 0;
}

.search-input {
  width: 100%;
  padding: 6px 28px 6px 8px;
  border: 1px solid #e3e5e7;
  border-radius: 4px;
  font-size: 12px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #ff9800;
}

.clear-btn {
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: #5f6368;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #202124;
}

.elements-list {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 8px;
  min-height: 0;
}

.element-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 4px;
  background: #fff;
  border: 1px solid #e3e5e7;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.element-item:hover {
  background: #f8f9fa;
  border-color: #c5cdd5;
}

.element-item.selected {
  background: #fff3e0;
  border-color: #ff9800;
}

.edge-indicator {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  flex-shrink: 0;
}

.element-info {
  flex: 1;
  min-width: 0;
}

.element-label {
  font-size: 13px;
  font-weight: 500;
  color: #202124;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.element-id {
  font-size: 11px;
  color: #5f6368;
  font-family: monospace;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.edge-style {
  font-size: 10px;
  color: #868e96;
  margin-top: 2px;
}

.history-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid #e3e5e7;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.history-btn:hover {
  background: #f0f4f8;
  border-color: #c5cdd5;
}

.empty-state {
  padding: 32px 16px;
  text-align: center;
  color: #868e96;
  font-size: 12px;
}

.history-content,
.details-content {
  flex: 1;
  padding: 12px 16px;
  overflow-y: auto;
  overflow-x: hidden;
  min-height: 0;
}

.history-header-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #e3e5e7;
}

.history-header-info h4 {
  font-size: 14px;
  font-weight: 600;
  color: #202124;
  margin: 0;
}

.history-actions {
  display: flex;
  gap: 8px;
}

.export-btn,
.close-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid #e3e5e7;
  border-radius: 4px;
  font-size: 14px;
  color: #5f6368;
  cursor: pointer;
  transition: all 0.2s;
}

.export-btn:hover,
.close-btn:hover {
  background: #f1f3f4;
  border-color: #dadce0;
}

.close-btn:hover {
  background: #f0f4f8;
  border-color: #c5cdd5;
  color: #202124;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e3e5e7;
}

.history-time {
  font-size: 11px;
  color: #868e96;
  margin-bottom: 4px;
}

.history-action {
  font-size: 12px;
  font-weight: 500;
  color: #202124;
  margin-bottom: 8px;
}

.history-changes {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.change-item {
  font-size: 11px;
  color: #5f6368;
  padding: 4px 8px;
  background: #ffffff;
  border-radius: 4px;
}

.change-key {
  font-weight: 500;
  margin-right: 4px;
}

.change-value {
  font-family: monospace;
}

.detail-row {
  display: flex;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e3e5e7;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-label {
  width: 80px;
  font-size: 12px;
  font-weight: 500;
  color: #5f6368;
  flex-shrink: 0;
}

.detail-value {
  flex: 1;
  font-size: 12px;
  color: #202124;
  font-family: monospace;
  display: flex;
  align-items: center;
  gap: 8px;
}

.color-preview {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid #e3e5e7;
}
</style>
