# 会话管理功能说明

## 概述

现在 src 目录中已经集成了 Pinia Store 来管理会话数据。每个会话都会保存独立的图数据（节点和边），在切换会话时自动保存当前数据并加载新会话的数据。

## 功能特性

✅ **自动保存** - 切换会话时自动保存当前图数据
✅ **自动加载** - 选择会话时自动加载该会话的图数据
✅ **独立存储** - 每个会话有独立的图数据存储
✅ **实时统计** - 显示每个会话的节点数和边数
✅ **无缝切换** - 会话切换时清空当前图并加载新数据

## 使用方法

### 1. 创建新会话

1. 打开左侧边栏的 "会话管理" 面板
2. 点击 "新建" 按钮
3. 新会话会自动创建并激活

### 2. 切换会话

1. 在会话列表中点击任意会话
2. 当前会话的图数据会自动保存
3. 新会话的图数据会自动加载到画布

### 3. 删除会话

1. 点击会话右侧的删除按钮（🗑️）
2. 如果删除的是当前会话，会自动切换到第一个会话

## 技术实现

### Pinia Store 结构

```typescript
// src/stores/session.ts
export interface Session {
  id: string              // 会话唯一标识
  name: string           // 会话名称
  nodeCount: number      // 节点数量
  edgeCount: number      // 边数量
  createdAt: number      // 创建时间
  updatedAt: number      // 更新时间
  graphData: {
    nodes: any[]         // Cytoscape 节点数据
    edges: any[]         // Cytoscape 边数据
  }
}
```

### 数据流程

```
1. 用户点击会话切换
   ↓
2. SessionPanel 触发 'session:save-current' 事件
   ↓
3. GraphView 收到事件，调用 cy.nodes()/cy.edges() 获取当前数据
   ↓
4. 将数据保存到 sessionStore.saveGraphData()
   ↓
5. SessionPanel 切换活动会话，触发 'session:selected' 事件
   ↓
6. GraphView 收到事件，调用 cy.elements().remove() 清空画布
   ↓
7. 从 sessionStore.getGraphData() 加载新会话数据
   ↓
8. 调用 cy.add() 添加节点和边
   ↓
9. 应用布局并更新统计
```

### 关键代码位置

**Session Store** - `src/stores/session.ts`
- `createSession()` - 创建会话
- `saveGraphData()` - 保存图数据
- `getGraphData()` - 获取图数据
- `setActiveSession()` - 切换会话

**Session Panel** - `src/components/panels/SessionPanel.vue`
- 使用 `useSessionStore()` 获取 store
- 切换会话时触发保存和加载事件

**Graph View** - `src/components/views/GraphView.vue`
- 监听 `session:save-current` 事件保存数据
- 监听 `session:selected` 事件加载数据

## 数据保存时机

### 自动保存
- ✅ 切换到其他会话时
- ✅ 删除当前会话后切换时

### 不会保存
- ❌ 仅添加节点/边（实时更新统计，但不触发完整保存）
- ❌ 应用布局时（布局结果会保留在内存中）

### 建议
如果需要手动保存，可以在 GraphView 中添加：

```typescript
// 在 addNode、addEdge、removeNode 等操作后
function saveCurrentSession() {
  const { useSessionStore } = require('../../stores/session')
  const sessionStore = useSessionStore()
  if (sessionStore.activeSessionId && cy) {
    const nodes = cy.nodes().map(node => node.json())
    const edges = cy.edges().map(edge => edge.json())
    sessionStore.saveGraphData(sessionStore.activeSessionId, nodes, edges)
  }
}
```

## 示例场景

### 场景 1：多项目开发

1. 创建 "项目A" 会话
2. 添加项目A的类图节点和关系
3. 创建 "项目B" 会话（项目A数据自动保存）
4. 添加项目B的类图节点和关系
5. 随时切换查看不同项目的图

### 场景 2：调试对比

1. 创建 "运行前" 会话，记录初始状态
2. 运行程序，Socket 接收数据更新图
3. 创建 "运行后" 会话，记录最终状态
4. 切换会话对比前后差异

### 场景 3：多视图分析

1. 创建 "全局视图" 会话，加载所有类
2. 创建 "核心模块" 会话，只显示核心类
3. 创建 "外围模块" 会话，只显示辅助类
4. 快速切换不同层次的视图

## 调试技巧

### 查看 Store 状态

打开浏览器控制台，使用 Vue DevTools：

1. 打开 "Pinia" 标签
2. 选择 "session" store
3. 查看 `sessions` 数组和 `activeSessionId`
4. 可以实时查看每个会话的 `graphData`

### 控制台日志

切换会话时会输出日志：

```javascript
[SessionStore] Created session: 会话 1
[SessionStore] Switched to session: 会话 2
[GraphView] Saved graph data for session: session-1234 { nodes: 10, edges: 15 }
[GraphView] Loading session: 会话 2
[GraphView] Loaded graph data from session: { nodes: 5, edges: 8 }
```

### 手动操作 Store

在浏览器控制台：

```javascript
// 获取 session store（需要先访问 app）
const app = document.querySelector('#app').__vueParentComponent.appContext.app
const pinia = app.config.globalProperties.$pinia
const sessionStore = pinia._s.get('session')

// 查看所有会话
console.log(sessionStore.sessions)

// 查看当前会话
console.log(sessionStore.activeSession)

// 手动保存数据
sessionStore.saveGraphData('session-id', nodes, edges)

// 手动加载数据
const data = sessionStore.getGraphData('session-id')
```

## 性能考虑

### 内存占用

- 每个会话的图数据存储在内存中（Pinia store）
- 大型图（1000+ 节点）可能占用较多内存
- 建议限制会话数量（例如最多10个）

### 优化建议

1. **限制会话数**
   ```typescript
   const MAX_SESSIONS = 10

   function createSession() {
     if (sessionStore.sessions.length >= MAX_SESSIONS) {
       alert('会话数量已达上限')
       return
     }
     sessionStore.createSession()
   }
   ```

2. **会话持久化**（可选）
   ```typescript
   // 保存到 localStorage
   watch(() => sessionStore.sessions, (sessions) => {
     localStorage.setItem('graph-sessions', JSON.stringify(sessions))
   }, { deep: true })

   // 启动时恢复
   onMounted(() => {
     const saved = localStorage.getItem('graph-sessions')
     if (saved) {
       sessionStore.sessions = JSON.parse(saved)
     }
   })
   ```

3. **延迟加载**
   - 大型会话可以只保存节点ID列表
   - 切换时再从服务器重新获取完整数据

## 未来扩展

可以考虑添加：

- ✨ 会话重命名功能
- ✨ 会话导入/导出（JSON格式）
- ✨ 会话快照（保存多个版本）
- ✨ 会话标签和分类
- ✨ 会话搜索功能
- ✨ 撤销/重做历史记录

## 常见问题

### Q: 刷新页面后会话数据丢失？
A: 是的，目前数据只存在内存中。可以参考上面的"会话持久化"方案。

### Q: 可以同时查看多个会话吗？
A: 目前不支持。每次只能激活一个会话。可以扩展为多画布模式。

### Q: 会话数据包含布局信息吗？
A: 是的，`graphData.nodes` 包含每个节点的 `position` 属性。

### Q: 如何清空某个会话的数据？
A: 切换到该会话，点击工具栏的 "清空图" 按钮，数据会在下次切换时保存。

### Q: Socket 接收的数据会自动保存吗？
A: 会的，只要在当前会话中操作，数据就在内存中。切换会话时触发保存。

## 总结

通过 Pinia Store 实现的会话管理功能让你可以：

1. 在多个图之间快速切换
2. 保持每个会话的独立状态
3. 不丢失任何工作内容
4. 提高多任务处理效率

享受多会话带来的便利！🎉
