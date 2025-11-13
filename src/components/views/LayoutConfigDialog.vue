<template>
  <div v-if="visible" class="layout-config-overlay" @click.self="close">
    <div class="layout-config-dialog">
      <div class="dialog-header">
        <h3>布局参数配置</h3>
        <button @click="close" class="close-btn">✕</button>
      </div>
      
      <div class="dialog-content">
        <!-- 布局选择 -->
        <div class="config-section">
          <label class="section-label">布局算法</label>
          <select v-model="localConfig.layoutName" class="layout-select">
            <option value="dagre">Dagre (层次布局)</option>
            <option value="cose">CoSE (力导向)</option>
            <option value="cola">Cola (约束布局)</option>
            <option value="circle">Circle (环形)</option>
            <option value="grid">Grid (网格)</option>
            <option value="concentric">Concentric (同心圆)</option>
            <option value="breadthfirst">Breadth First (广度优先)</option>
          </select>
        </div>

        <!-- 通用参数 -->
        <div class="config-section">
          <label class="section-label">通用参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>动画时长 (ms)</label>
              <input v-model.number="localConfig.animationDuration" type="number" min="0" max="2000" step="100" />
            </div>
            <div class="param-item">
              <label>内边距</label>
              <input v-model.number="localConfig.padding" type="number" min="0" max="200" step="10" />
            </div>
            <div class="param-item checkbox-item">
              <label>
                <input v-model="localConfig.fit" type="checkbox" />
                自动适应视图
              </label>
            </div>
            <div class="param-item checkbox-item">
              <label>
                <input v-model="localConfig.animate" type="checkbox" />
                启用动画
              </label>
            </div>
          </div>
        </div>

        <!-- Dagre 参数 -->
        <div v-if="localConfig.layoutName === 'dagre'" class="config-section">
          <label class="section-label">Dagre 参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>方向</label>
              <select v-model="localConfig.dagre.rankDir">
                <option value="TB">从上到下 (TB)</option>
                <option value="BT">从下到上 (BT)</option>
                <option value="LR">从左到右 (LR)</option>
                <option value="RL">从右到左 (RL)</option>
              </select>
            </div>
            <div class="param-item">
              <label>节点间距</label>
              <input v-model.number="localConfig.dagre.nodeSep" type="number" min="10" max="200" step="10" />
            </div>
            <div class="param-item">
              <label>边间距</label>
              <input v-model.number="localConfig.dagre.edgeSep" type="number" min="5" max="100" step="5" />
            </div>
            <div class="param-item">
              <label>层级间距</label>
              <input v-model.number="localConfig.dagre.rankSep" type="number" min="20" max="300" step="10" />
            </div>
          </div>
        </div>

        <!-- CoSE 参数 -->
        <div v-if="localConfig.layoutName === 'cose'" class="config-section">
          <label class="section-label">CoSE 力导向参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>节点排斥力</label>
              <input v-model.number="localConfig.cose.nodeRepulsion" type="number" min="100000" max="2000000" step="100000" />
            </div>
            <div class="param-item">
              <label>理想边长度</label>
              <input v-model.number="localConfig.cose.idealEdgeLength" type="number" min="50" max="500" step="10" />
            </div>
            <div class="param-item">
              <label>边弹性</label>
              <input v-model.number="localConfig.cose.edgeElasticity" type="number" min="10" max="500" step="10" />
            </div>
            <div class="param-item">
              <label>重力</label>
              <input v-model.number="localConfig.cose.gravity" type="number" min="0" max="200" step="10" />
            </div>
            <div class="param-item">
              <label>迭代次数</label>
              <input v-model.number="localConfig.cose.numIter" type="number" min="100" max="5000" step="100" />
            </div>
            <div class="param-item">
              <label>初始温度</label>
              <input v-model.number="localConfig.cose.initialTemp" type="number" min="50" max="500" step="10" />
            </div>
            <div class="param-item">
              <label>冷却因子</label>
              <input v-model.number="localConfig.cose.coolingFactor" type="number" min="0.8" max="0.99" step="0.01" />
            </div>
            <div class="param-item">
              <label>最小温度</label>
              <input v-model.number="localConfig.cose.minTemp" type="number" min="0.1" max="10" step="0.1" />
            </div>
          </div>
        </div>

        <!-- Cola 参数 -->
        <div v-if="localConfig.layoutName === 'cola'" class="config-section">
          <label class="section-label">Cola 约束布局参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>节点间距</label>
              <input v-model.number="localConfig.cola.nodeSpacing" type="number" min="10" max="200" step="10" />
            </div>
            <div class="param-item">
              <label>边长度</label>
              <input v-model.number="localConfig.cola.edgeLength" type="number" min="50" max="500" step="10" />
            </div>
            <div class="param-item checkbox-item">
              <label>
                <input v-model="localConfig.cola.randomize" type="checkbox" />
                随机初始位置
              </label>
            </div>
          </div>
        </div>

        <!-- Circle 参数 -->
        <div v-if="localConfig.layoutName === 'circle'" class="config-section">
          <label class="section-label">Circle 环形布局参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>半径</label>
              <input v-model.number="localConfig.circle.radius" type="number" min="50" max="1000" step="10" />
            </div>
            <div class="param-item">
              <label>起始角度 (度)</label>
              <input v-model.number="localConfig.circle.startAngle" type="number" min="0" max="360" step="15" />
            </div>
          </div>
        </div>

        <!-- Concentric 参数 -->
        <div v-if="localConfig.layoutName === 'concentric'" class="config-section">
          <label class="section-label">Concentric 同心圆布局参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>层级宽度</label>
              <input v-model.number="localConfig.concentric.levelWidth" type="number" min="1" max="10" step="1" />
            </div>
            <div class="param-item">
              <label>最小节点间距</label>
              <input v-model.number="localConfig.concentric.minNodeSpacing" type="number" min="10" max="200" step="10" />
            </div>
          </div>
        </div>

        <!-- Breadthfirst 参数 -->
        <div v-if="localConfig.layoutName === 'breadthfirst'" class="config-section">
          <label class="section-label">Breadth First 广度优先参数</label>
          <div class="param-group">
            <div class="param-item">
              <label>间距因子</label>
              <input v-model.number="localConfig.breadthfirst.spacingFactor" type="number" min="0.5" max="3" step="0.1" />
            </div>
            <div class="param-item checkbox-item">
              <label>
                <input v-model="localConfig.breadthfirst.directed" type="checkbox" />
                有向图模式
              </label>
            </div>
            <div class="param-item checkbox-item">
              <label>
                <input v-model="localConfig.breadthfirst.grid" type="checkbox" />
                网格对齐
              </label>
            </div>
          </div>
        </div>
      </div>

      <div class="dialog-footer">
        <button @click="resetToDefault" class="btn-secondary">恢复默认</button>
        <div class="footer-actions">
          <button @click="close" class="btn-secondary">取消</button>
          <button @click="apply" class="btn-primary">应用</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

interface LayoutConfig {
  layoutName: string
  animate: boolean
  animationDuration: number
  fit: boolean
  padding: number
  dagre: {
    rankDir: string
    nodeSep: number
    edgeSep: number
    rankSep: number
  }
  cose: {
    nodeRepulsion: number
    idealEdgeLength: number
    edgeElasticity: number
    gravity: number
    numIter: number
    initialTemp: number
    coolingFactor: number
    minTemp: number
  }
  cola: {
    nodeSpacing: number
    edgeLength: number
    randomize: boolean
  }
  circle: {
    radius: number
    startAngle: number
  }
  concentric: {
    levelWidth: number
    minNodeSpacing: number
  }
  breadthfirst: {
    spacingFactor: number
    directed: boolean
    grid: boolean
  }
}

const props = defineProps<{
  visible: boolean
  config: LayoutConfig
}>()

const emit = defineEmits<{
  close: []
  apply: [config: LayoutConfig]
}>()

const localConfig = ref<LayoutConfig>(JSON.parse(JSON.stringify(props.config)))

// 监听配置变化，同步本地配置
watch(() => props.config, (newConfig) => {
  localConfig.value = JSON.parse(JSON.stringify(newConfig))
}, { deep: true })

function close() {
  emit('close')
}

function apply() {
  emit('apply', JSON.parse(JSON.stringify(localConfig.value)))
  close()
}

function resetToDefault() {
  localConfig.value = {
    layoutName: 'cose',
    animate: true,
    animationDuration: 500,
    fit: true,
    padding: 50,
    dagre: {
      rankDir: 'TB',
      nodeSep: 80,
      edgeSep: 20,
      rankSep: 100
    },
    cose: {
      nodeRepulsion: 800000,
      idealEdgeLength: 200,
      edgeElasticity: 100,
      gravity: 50,
      numIter: 1000,
      initialTemp: 200,
      coolingFactor: 0.95,
      minTemp: 1.0
    },
    cola: {
      nodeSpacing: 50,
      edgeLength: 150,
      randomize: false
    },
    circle: {
      radius: 200,
      startAngle: 0
    },
    concentric: {
      levelWidth: 2,
      minNodeSpacing: 50
    },
    breadthfirst: {
      spacingFactor: 1.5,
      directed: true,
      grid: false
    }
  }
}
</script>

<style lang="scss" scoped>
.layout-config-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(2px);
}

.layout-config-dialog {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  width: 600px;
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
}

.dialog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #e3e5e7;
}

.dialog-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #202124;
}

.close-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: 6px;
  font-size: 20px;
  color: #5f6368;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f1f3f4;
  color: #202124;
}

.dialog-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.config-section {
  margin-bottom: 24px;
}

.config-section:last-child {
  margin-bottom: 0;
}

.section-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: #202124;
  margin-bottom: 12px;
}

.layout-select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e3e5e7;
  border-radius: 6px;
  font-size: 13px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.2s;
}

.layout-select:hover {
  border-color: #c5cdd5;
}

.layout-select:focus {
  outline: none;
  border-color: #4a9eff;
}

.param-group {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.param-item label {
  font-size: 12px;
  font-weight: 500;
  color: #5f6368;
}

.param-item input[type="number"],
.param-item select {
  padding: 6px 10px;
  border: 1px solid #e3e5e7;
  border-radius: 4px;
  font-size: 13px;
  transition: border-color 0.2s;
}

.param-item input[type="number"]:hover,
.param-item select:hover {
  border-color: #c5cdd5;
}

.param-item input[type="number"]:focus,
.param-item select:focus {
  outline: none;
  border-color: #4a9eff;
}

.checkbox-item {
  flex-direction: row;
  align-items: center;
}

.checkbox-item label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}

.checkbox-item input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-top: 1px solid #e3e5e7;
  background: #f8f9fa;
  border-radius: 0 0 12px 12px;
}

.footer-actions {
  display: flex;
  gap: 12px;
}

.btn-primary,
.btn-secondary {
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: #4a9eff;
  color: #fff;
}

.btn-primary:hover {
  background: #3a8eef;
}

.btn-secondary {
  background: #fff;
  color: #5f6368;
  border: 1px solid #e3e5e7;
}

.btn-secondary:hover {
  background: #f1f3f4;
  border-color: #c5cdd5;
}
</style>
