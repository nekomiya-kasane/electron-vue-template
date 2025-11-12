<template>
  <ResizablePanelGroup>
    <!-- 节点列表面板 -->
    <CollapsiblePanel 
      title="节点" 
      :default-collapsed="false"
      class="nodes-list-panel"
    >
      <template #actions>
        <div class="node-count">{{ nodes.length }}</div>
      </template>

      <!-- 搜索过滤 -->
      <div class="search-box">
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="搜索 ID 或标签..."
          class="search-input"
        />
        <button v-if="searchQuery" @click="searchQuery = ''" class="clear-btn">✕</button>
      </div>

      <!-- 节点列表 -->
      <div class="elements-list">
        <div 
          v-for="node in filteredNodes" 
          :key="node.id"
          :class="['element-item', { selected: selectedNode?.id === node.id }]"
          @click="selectNode(node)"
          @dblclick="focusNode(node)"
        >
          <div class="element-icon" :style="{ backgroundColor: node.color }"></div>
          <div class="element-info">
            <div class="element-label">{{ node.label }}</div>
            <div class="element-id">{{ node.id }}</div>
            <div v-if="node.type" class="element-type">{{ node.type }}</div>
          </div>
          <button @click.stop="showHistory(node)" class="history-btn" title="查看历史">
            📜
          </button>
        </div>
        <div v-if="filteredNodes.length === 0" class="empty-state">
          {{ searchQuery ? '未找到匹配的节点' : '暂无节点' }}
        </div>
      </div>
    </CollapsiblePanel>

    <!-- 详情/历史面板 -->
    <CollapsiblePanel 
      :title="historyVisible ? '历史记录' : '节点详情'" 
      :default-collapsed="false"
      class="details-panel"
    >
      <!-- 历史记录 -->
      <div v-if="historyVisible" class="history-content">
        <div class="history-header-info">
          <h4>{{ historyNode?.label || historyNode?.id }}</h4>
          <div class="history-actions">
            <button @click="exportHistory" class="export-btn" title="导出为命令">📋</button>
            <button @click="historyVisible = false" class="close-btn">✕</button>
          </div>
        </div>
        <div class="history-list">
          <div 
            v-for="(record, index) in nodeHistory" 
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
          <div v-if="nodeHistory.length === 0" class="empty-state">
            暂无历史记录
          </div>
        </div>
      </div>

      <!-- 节点详情 -->
      <div v-else-if="selectedNode" class="details-content">
        <div class="detail-row">
          <span class="detail-label">ID:</span>
          <span class="detail-value">{{ selectedNode.id }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">标签:</span>
          <span class="detail-value">{{ selectedNode.label || '无' }}</span>
        </div>
        <div v-if="selectedNode.type" class="detail-row">
          <span class="detail-label">类型:</span>
          <span class="detail-value">{{ selectedNode.type }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">颜色:</span>
          <span class="detail-value">
            <span class="color-preview" :style="{ backgroundColor: selectedNode.color }"></span>
            {{ selectedNode.color }}
          </span>
        </div>
        
        <!-- 节点关系信息 -->
        <!-- 父类 -->
        <div v-if="selectedNode.parent" class="detail-section">
          <div class="section-title">父类</div>
          <div class="relation-item" @dblclick="focusNodeByName(selectedNode.parent)">
            <span class="relation-name">{{ selectedNode.parent }}</span>
          </div>
        </div>
        
        <!-- 子类 -->
        <div v-if="selectedNode.children && selectedNode.children.length > 0" class="detail-section">
          <div class="section-title">子类 ({{ selectedNode.children.length }})</div>
          <div v-for="child in selectedNode.children" :key="child" class="relation-item" @dblclick="focusNodeByName(child)">
            <span class="relation-name">{{ child }}</span>
          </div>
        </div>
        
        <!-- 扩展 -->
        <div v-if="selectedNode.extensions && selectedNode.extensions.length > 0" class="detail-section">
          <div class="section-title">扩展 ({{ selectedNode.extensions.length }})</div>
          <div v-for="ext in selectedNode.extensions" :key="ext.name" class="relation-item" @dblclick="focusNodeByName(ext.name)">
            <span class="relation-name">{{ ext.name }}</span>
            <span class="relation-type">{{ ext.type }}</span>
          </div>
        </div>
        
        <!-- 被扩展 -->
        <div v-if="selectedNode.extendedBy && selectedNode.extendedBy.length > 0" class="detail-section">
          <div class="section-title">被扩展 ({{ selectedNode.extendedBy.length }})</div>
          <div v-for="ext in selectedNode.extendedBy" :key="ext.name" class="relation-item" @dblclick="focusNodeByName(ext.name)">
            <span class="relation-name">{{ ext.name }}</span>
            <span class="relation-type">{{ ext.type }}</span>
          </div>
        </div>
        
        <!-- 实现接口 -->
        <div v-if="selectedNode.implements && selectedNode.implements.length > 0" class="detail-section">
          <div class="section-title">实现接口 ({{ selectedNode.implements.length }})</div>
          <div v-for="iface in selectedNode.implements" :key="iface.name" class="relation-item" @dblclick="focusNodeByName(iface.name)">
            <span class="relation-name">{{ iface.name }}</span>
            <span class="relation-type">{{ iface.type }}</span>
          </div>
        </div>
        
        <!-- 被实现 -->
        <div v-if="selectedNode.implementedBy && selectedNode.implementedBy.length > 0" class="detail-section">
          <div class="section-title">被实现 ({{ selectedNode.implementedBy.length }})</div>
          <div v-for="impl in selectedNode.implementedBy" :key="impl.name" class="relation-item" @dblclick="focusNodeByName(impl.name)">
            <span class="relation-name">{{ impl.name }}</span>
            <span class="relation-type">{{ impl.type }}</span>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-state">
        选择一个节点查看详情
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

interface GraphNode {
  id: string
  label: string
  color: string
  type?: string
  parent?: string
  children?: string[]
  extensions?: Array<{ name: string; type: string }>
  extendedBy?: Array<{ name: string; type: string }>
  implements?: Array<{ name: string; type: string }>
  implementedBy?: Array<{ name: string; type: string }>
}

interface HistoryRecord {
  timestamp: number
  action: string
  changes?: Record<string, any>
}

const searchQuery = ref('')
const selectedNode = ref<GraphNode | null>(null)
const historyVisible = ref(false)
const historyNode = ref<GraphNode | null>(null)

const nodes = ref<GraphNode[]>([])
const nodeHistoryMap = ref<Map<string, HistoryRecord[]>>(new Map())

// 过滤后的节点
const filteredNodes = computed(() => {
  if (!searchQuery.value) return nodes.value
  const query = searchQuery.value.toLowerCase()
  return nodes.value.filter(node => 
    node.id.toLowerCase().includes(query) || 
    node.label.toLowerCase().includes(query)
  )
})

// 当前节点的历史记录
const nodeHistory = computed(() => {
  if (!historyNode.value) return []
  return nodeHistoryMap.value.get(historyNode.value.id) || []
})

// 选择节点（单击）
function selectNode(node: GraphNode) {
  selectedNode.value = node
  historyVisible.value = false
  
  // 请求详细关系信息
  pluginManager.getEventBus().emit('graph:requestNodeDetails', node.id)
}

// 双击聚焦节点
function focusNode(node: GraphNode) {
  pluginManager.getEventBus().emit('graph:focusNode', node.id)
}

// 通过节点名称聚焦
function focusNodeByName(nodeName: string) {
  pluginManager.getEventBus().emit('graph:focusNode', nodeName)
}

// 显示历史记录
function showHistory(node: GraphNode) {
  historyNode.value = node
  historyVisible.value = true
  selectedNode.value = null
}

// 导出历史记录为命令
function exportHistory() {
  if (!historyNode.value) return
  
  const history = nodeHistory.value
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
# 节点: ${historyNode.value.label || historyNode.value.id}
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
pluginManager.getEventBus().on('graph:nodeAdded', (data: any) => {
  nodes.value.push({
    id: data.id,
    label: data.label,
    color: data.color,
    type: data.type || 'unknown'
  })
  
  const history = nodeHistoryMap.value.get(data.id) || []
  history.push({
    timestamp: Date.now(),
    action: '创建节点',
    changes: { label: data.label, color: data.color }
  })
  nodeHistoryMap.value.set(data.id, history)
})

// 监听节点更新事件
pluginManager.getEventBus().on('graph:nodeUpdated', (data: any) => {
  const node = nodes.value.find(n => n.id === data.id)
  if (node) {
    node.color = data.color
    node.label = data.label
    node.type = data.type
    
    const history = nodeHistoryMap.value.get(data.id) || []
    history.push({
      timestamp: Date.now(),
      action: '更新节点',
      changes: { 
        type: data.type,
        color: data.color 
      }
    })
    nodeHistoryMap.value.set(data.id, history)
  }
})

// 监听节点详细信息响应
pluginManager.getEventBus().on('graph:nodeDetailsResponse', (data: any) => {
  if (selectedNode.value && selectedNode.value.id === data.id) {
    selectedNode.value = {
      ...selectedNode.value,
      ...data
    }
  }
})

defineExpose({
  refreshData: () => {
    // 刷新数据的方法
  }
})
</script>

<style lang="scss" scoped>
.nodes-list-panel,
.details-panel {
  display: flex;
  flex-direction: column;
  min-height: 45px;
  height: 100%;
  overflow: hidden;
}

/* 确保面板内容区域正确分配空间 */
.nodes-list-panel :deep(.panel-content),
.details-panel :deep(.panel-content) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.node-count {
  padding: 4px 12px;
  font-size: 11px;
  background: #e3f2fd;
  color: #4a9eff;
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
  border-color: #4a9eff;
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
  background: #e3f2fd;
  border-color: #4a9eff;
}

.element-icon {
  width: 12px;
  height: 12px;
  border-radius: 50%;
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

.element-type {
  font-size: 10px;
  color: #868e96;
  margin-top: 2px;
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
  display: inline-block;
  font-weight: 500;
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

.detail-section {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e3e5e7;
}

.section-title {
  font-size: 12px;
  font-weight: 600;
  color: #202124;
  margin-bottom: 8px;
}

.relation-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px;
  margin-bottom: 4px;
  background: #f8f9fa;
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: background 0.2s;
}

.relation-item:hover {
  background: #e9ecef;
}

.relation-name {
  font-family: monospace;
  color: #4a9eff;
  flex: 1;
}

.relation-type {
  font-size: 10px;
  color: #868e96;
  padding: 2px 6px;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
  margin-left: 8px;
  font-weight: 500;
}
</style>
