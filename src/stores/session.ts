/**
 * Session Store - 会话管理
 * 使用 Pinia 管理会话状态，每个会话存储独立的图数据
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface GraphData {
  nodes: any[]  // Cytoscape node 数据
  edges: any[]  // Cytoscape edge 数据
}

export interface Session {
  id: string
  name: string
  nodeCount: number
  edgeCount: number
  createdAt: number
  updatedAt: number
  graphData: GraphData  // 存储图数据
}

export const useSessionStore = defineStore('session', () => {
  // 状态
  const sessions = ref<Session[]>([])
  const activeSessionId = ref<string | null>(null)

  // 计算属性
  const activeSession = computed(() => {
    if (!activeSessionId.value) return null
    return sessions.value.find(s => s.id === activeSessionId.value) || null
  })

  const sessionCount = computed(() => sessions.value.length)


  /**
   * 创建新会话
   */
  function createSession(name?: string): Session {
    const id = `session-${Date.now()}`
    const newSession: Session = {
      id,
      name: name || `会话 ${sessions.value.length + 1}`,
      nodeCount: 0,
      edgeCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      graphData: {
        nodes: [],
        edges: []
      }
    }

    sessions.value.unshift(newSession)
    activeSessionId.value = id

    console.log('[SessionStore] Created session:', newSession.name)
    return newSession
  }

  /**
   * 切换活动会话
   */
  function setActiveSession(sessionId: string) {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session) {
      console.log('[SessionStore] Switching to session:', session.name, 'from:', activeSessionId.value)
      console.trace('[SessionStore] Call stack:')
      activeSessionId.value = sessionId
      console.log('[SessionStore] Switched to session:', session.name)
    }
  }

  /**
   * 更新会话名称
   */
  function updateSessionName(sessionId: string, name: string) {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session) {
      session.name = name
      session.updatedAt = Date.now()
    }
  }

  /**
 * 保存当前会话的图数据
 */
// 1. 修改这里：增加 viewport 参数 (加个 ?)
function saveGraphData(sessionId: string, nodes: any[], edges: any[], viewport?: any) {
  const session = sessions.value.find(s => s.id === sessionId) as any
  
  if (session) {
    session.graphData = {
      nodes: JSON.parse(JSON.stringify(nodes)), // 深拷贝
      edges: JSON.parse(JSON.stringify(edges)),
      // 2. 修改这里：把 viewport 存进对象里
      // 如果传了 viewport 就存，没传就是 undefined
      viewport: viewport ? JSON.parse(JSON.stringify(viewport)) : undefined
    }

    session.nodeCount = nodes.length
    session.edgeCount = edges.length
    session.updatedAt = Date.now()

    console.log('[SessionStore] Saved graph data for session:', session.name, {
      nodes: nodes.length,
      edges: edges.length,
      viewport: viewport 
    })
  }
}

  /**
   * 获取会话的图数据
   */
  function getGraphData(sessionId: string): GraphData | null {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session) {
      return {
        nodes: JSON.parse(JSON.stringify(session.graphData.nodes)),  // 深拷贝
        edges: JSON.parse(JSON.stringify(session.graphData.edges))
      }
    }
    return null
  }

  /**
   * 删除会话
   */
  function deleteSession(sessionId: string) {
    const index = sessions.value.findIndex(s => s.id === sessionId)
    if (index !== -1) {
      const sessionName = sessions.value[index].name
      sessions.value.splice(index, 1)

      // 如果删除的是活动会话，切换到第一个会话
      if (activeSessionId.value === sessionId) {
        activeSessionId.value = sessions.value[0]?.id || null
      }

      console.log('[SessionStore] Deleted session:', sessionName)
    }
  }

  /**
   * 清空所有会话
   */
  function clearAllSessions() {
    sessions.value = []
    activeSessionId.value = null
    console.log('[SessionStore] Cleared all sessions')
  }

  /**
   * 获取会话统计信息
   */
  function getSessionStats(sessionId: string) {
    const session = sessions.value.find(s => s.id === sessionId)
    if (session) {
      return {
        nodeCount: session.nodeCount,
        edgeCount: session.edgeCount,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      }
    }
    return null
  }

  return {
    // 状态
    sessions,
    activeSessionId,

    // 计算属性
    activeSession,
    sessionCount,

    // Actions
    createSession,
    setActiveSession,
    updateSessionName,
    saveGraphData,
    getGraphData,
    deleteSession,
    clearAllSessions,
    getSessionStats
  }
})