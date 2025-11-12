<template>
  <div class="xterminal-container">
    <div class="terminal-header">
      <span class="terminal-title">{{ title }}</span>
      <button @click="$emit('close')" class="terminal-close-btn">✕</button>
    </div>
    <div ref="terminalRef" class="terminal-content"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'

interface Props {
  visible?: boolean
  title?: string
  prompt?: string
}

interface Emits {
  (e: 'execute', command: string): void
  (e: 'close'): void
}

const props = withDefaults(defineProps<Props>(), {
  visible: true,
  title: '命令终端',
  prompt: '> '
})

const emit = defineEmits<Emits>()

const terminalRef = ref<HTMLElement | null>(null)
let terminal: Terminal | null = null
let fitAddon: FitAddon | null = null
let currentLine = ''
let cursorPosition = 0
let commandHistory: string[] = []
let historyIndex = -1
let completionCandidates: string[] = []
let completionIndex = -1

// 可用命令列表（用于自动补全）
const availableCommands = [
  'help',
  'create',
  'add',
  'delete',
  'remove',
  'connect',
  'link',
  'select',
  'set',
  'clear',
  'list',
  'focus',
  'export'
]

// 节点类型（用于自动补全）
const nodeTypes = ['unknown', 'component', 'interface', 'tie', 'boa', 'data-extension', 'code-extension', 'transient-extension', 'cache-extension']

// 边类型（用于自动补全）
const edgeTypes = ['inheritance', 'extension', 'implementation']

// 初始化终端
function initTerminal() {
  if (!terminalRef.value) return

  terminal = new Terminal({
    cursorBlink: true,
    cursorStyle: 'block',
    fontFamily: 'Consolas, Monaco, "Courier New", monospace',
    fontSize: 13,
    lineHeight: 1.4,
    theme: {
      background: '#1e1e1e',
      foreground: '#d4d4d4',
      cursor: '#ffffff',
      cursorAccent: '#000000',
      selectionBackground: '#264f78',
      black: '#000000',
      red: '#cd3131',
      green: '#0dbc79',
      yellow: '#e5e510',
      blue: '#2472c8',
      magenta: '#bc3fbc',
      cyan: '#11a8cd',
      white: '#e5e5e5',
      brightBlack: '#666666',
      brightRed: '#f14c4c',
      brightGreen: '#23d18b',
      brightYellow: '#f5f543',
      brightBlue: '#3b8eea',
      brightMagenta: '#d670d6',
      brightCyan: '#29b8db',
      brightWhite: '#e5e5e5'
    },
    allowProposedApi: true
  })

  fitAddon = new FitAddon()
  terminal.loadAddon(fitAddon)

  terminal.open(terminalRef.value)
  fitAddon.fit()

  // 监听窗口大小变化
  const resizeObserver = new ResizeObserver(() => {
    fitAddon?.fit()
  })
  resizeObserver.observe(terminalRef.value)

  // 显示欢迎信息
  writeWelcome()

  // 显示提示符
  writePrompt()

  // 处理输入
  terminal.onData(handleInput)

  // 清理函数
  onUnmounted(() => {
    resizeObserver.disconnect()
  })
}

// 写入欢迎信息
function writeWelcome() {
  if (!terminal) return
  
  terminal.writeln('\x1b[1;36m╔════════════════════════════════════════════════════════════╗\x1b[0m')
  terminal.writeln('\x1b[1;36m║\x1b[0m          \x1b[1;33m图形命令终端 (Graph Command Terminal)\x1b[0m          \x1b[1;36m║\x1b[0m')
  terminal.writeln('\x1b[1;36m╚════════════════════════════════════════════════════════════╝\x1b[0m')
  terminal.writeln('')
  terminal.writeln('\x1b[32m提示:\x1b[0m')
  terminal.writeln('  • 输入 \x1b[1;33mhelp\x1b[0m 查看所有可用命令')
  terminal.writeln('  • 使用 \x1b[1;33mTab\x1b[0m 键自动补全命令')
  terminal.writeln('  • 使用 \x1b[1;33m↑/↓\x1b[0m 键浏览历史命令')
  terminal.writeln('  • 使用 \x1b[1;33mCtrl+C\x1b[0m 清空当前输入')
  terminal.writeln('  • 使用 \x1b[1;33mCtrl+L\x1b[0m 清屏')
  terminal.writeln('')
}

// 写入提示符
function writePrompt() {
  if (!terminal) return
  terminal.write(`\x1b[1;32m${props.prompt}\x1b[0m`)
}

// 处理输入
function handleInput(data: string) {
  if (!terminal) return

  const code = data.charCodeAt(0)

  // Enter 键
  if (code === 13) {
    terminal.write('\r\n')
    if (currentLine.trim()) {
      executeCommand(currentLine.trim())
      // 添加到历史
      if (commandHistory[commandHistory.length - 1] !== currentLine.trim()) {
        commandHistory.push(currentLine.trim())
      }
      historyIndex = commandHistory.length
    }
    currentLine = ''
    cursorPosition = 0
    completionCandidates = []
    completionIndex = -1
    writePrompt()
    return
  }

  // Backspace 键
  if (code === 127) {
    if (cursorPosition > 0) {
      currentLine = currentLine.slice(0, cursorPosition - 1) + currentLine.slice(cursorPosition)
      cursorPosition--
      // 重绘当前行
      redrawLine()
    }
    return
  }

  // Tab 键 - 自动补全
  if (code === 9) {
    handleTabCompletion()
    return
  }

  // Ctrl+C - 清空当前行
  if (code === 3) {
    terminal.write('^C\r\n')
    currentLine = ''
    cursorPosition = 0
    completionCandidates = []
    completionIndex = -1
    writePrompt()
    return
  }

  // Ctrl+L - 清屏
  if (code === 12) {
    terminal.clear()
    writePrompt()
    return
  }

  // 方向键和特殊键
  if (data.startsWith('\x1b[')) {
    const key = data.slice(2)
    
    // 上箭头 - 历史记录向上
    if (key === 'A') {
      if (historyIndex > 0) {
        historyIndex--
        currentLine = commandHistory[historyIndex] || ''
        cursorPosition = currentLine.length
        redrawLine()
      }
      return
    }
    
    // 下箭头 - 历史记录向下
    if (key === 'B') {
      if (historyIndex < commandHistory.length) {
        historyIndex++
        currentLine = historyIndex < commandHistory.length ? commandHistory[historyIndex] : ''
        cursorPosition = currentLine.length
        redrawLine()
      }
      return
    }
    
    // 左箭头
    if (key === 'D') {
      if (cursorPosition > 0) {
        cursorPosition--
        terminal.write('\x1b[D')
      }
      return
    }
    
    // 右箭头
    if (key === 'C') {
      if (cursorPosition < currentLine.length) {
        cursorPosition++
        terminal.write('\x1b[C')
      }
      return
    }
    
    // Home 键
    if (key === 'H' || key === '1~') {
      const steps = cursorPosition
      cursorPosition = 0
      if (steps > 0) {
        terminal.write(`\x1b[${steps}D`)
      }
      return
    }
    
    // End 键
    if (key === 'F' || key === '4~') {
      const steps = currentLine.length - cursorPosition
      cursorPosition = currentLine.length
      if (steps > 0) {
        terminal.write(`\x1b[${steps}C`)
      }
      return
    }
    
    // Delete 键
    if (key === '3~') {
      if (cursorPosition < currentLine.length) {
        currentLine = currentLine.slice(0, cursorPosition) + currentLine.slice(cursorPosition + 1)
        redrawLine()
      }
      return
    }
    
    return
  }

  // 普通字符输入
  if (code >= 32 && code < 127) {
    currentLine = currentLine.slice(0, cursorPosition) + data + currentLine.slice(cursorPosition)
    cursorPosition++
    
    // 重置补全状态
    completionCandidates = []
    completionIndex = -1
    
    // 如果在行尾，直接写入
    if (cursorPosition === currentLine.length) {
      terminal.write(data)
    } else {
      // 否则重绘整行
      redrawLine()
    }
  }
}

// 重绘当前行
function redrawLine() {
  if (!terminal) return
  
  // 清除当前行
  terminal.write('\r\x1b[K')
  writePrompt()
  terminal.write(currentLine)
  
  // 移动光标到正确位置
  const diff = currentLine.length - cursorPosition
  if (diff > 0) {
    terminal.write(`\x1b[${diff}D`)
  }
}

// 处理 Tab 补全
function handleTabCompletion() {
  if (!terminal) return
  
  const parts = currentLine.trim().split(/\s+/)
  
  // 如果是第一次按 Tab，生成候选列表
  if (completionCandidates.length === 0) {
    if (parts.length === 0 || (parts.length === 1 && !currentLine.endsWith(' '))) {
      // 补全命令
      const prefix = parts[0] || ''
      completionCandidates = availableCommands.filter(cmd => cmd.startsWith(prefix))
    } else if (parts.length >= 2) {
      const cmd = parts[0].toLowerCase()
      const lastArg = parts[parts.length - 1]
      
      // 根据命令补全参数
      if ((cmd === 'create' || cmd === 'add') && parts.length === 2) {
        // 补全节点类型
        completionCandidates = nodeTypes.filter(type => type.startsWith(lastArg))
      } else if ((cmd === 'connect' || cmd === 'link') && parts.length === 3) {
        // 补全边类型
        completionCandidates = edgeTypes.filter(type => type.startsWith(lastArg))
      } else if (cmd === 'set' && parts.length === 2 && lastArg !== 'type') {
        // 补全 set 命令的属性
        completionCandidates = ['type'].filter(prop => prop.startsWith(lastArg))
      } else if (cmd === 'set' && parts.length === 4) {
        // 补全节点类型
        completionCandidates = nodeTypes.filter(type => type.startsWith(lastArg))
      } else if (cmd === 'list' && parts.length === 2) {
        // 补全 list 参数
        completionCandidates = ['nodes', 'edges'].filter(opt => opt.startsWith(lastArg))
      }
    }
    
    completionIndex = -1
  }
  
  // 如果有候选项
  if (completionCandidates.length > 0) {
    // 循环选择候选项
    completionIndex = (completionIndex + 1) % completionCandidates.length
    const completion = completionCandidates[completionIndex]
    
    // 替换最后一个单词
    const words = currentLine.split(/\s+/)
    if (currentLine.endsWith(' ')) {
      words.push(completion)
    } else {
      words[words.length - 1] = completion
    }
    currentLine = words.join(' ')
    cursorPosition = currentLine.length
    
    redrawLine()
    
    // 如果只有一个候选项，显示提示
    if (completionCandidates.length === 1) {
      terminal.write('\x07') // 响铃
    }
  } else {
    // 没有候选项，响铃
    terminal.write('\x07')
  }
}

// 执行命令
function executeCommand(command: string) {
  emit('execute', command)
}

// 写入输出
function writeOutput(text: string, type: 'success' | 'error' | 'info' = 'info') {
  if (!terminal) return
  
  const lines = text.split('\n')
  lines.forEach(line => {
    if (type === 'success') {
      terminal!.writeln(`\x1b[32m${line}\x1b[0m`)
    } else if (type === 'error') {
      terminal!.writeln(`\x1b[31m${line}\x1b[0m`)
    } else {
      terminal!.writeln(line)
    }
  })
}

// 清空终端
function clear() {
  if (!terminal) return
  terminal.clear()
  writeWelcome()
  writePrompt()
}

// 聚焦终端
function focus() {
  if (!terminal) return
  terminal.focus()
}

// 生命周期
onMounted(() => {
  initTerminal()
})

onUnmounted(() => {
  terminal?.dispose()
})

// 监听可见性变化
watch(() => props.visible, (visible) => {
  if (visible && terminal) {
    setTimeout(() => {
      fitAddon?.fit()
      terminal?.focus()
    }, 100)
  }
})

// 暴露方法
defineExpose({
  writeOutput,
  clear,
  focus
})
</script>

<style lang="scss" scoped>
.xterminal-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #1e1e1e;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.terminal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #252526;
  border-bottom: 1px solid #333;
}

.terminal-title {
  color: #e0e0e0;
  font-size: 12px;
  font-weight: 500;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
}

.terminal-close-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 18px;
  cursor: pointer;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  transition: all 0.2s;
  
  &:hover {
    background: #333;
    color: #fff;
  }
}

.terminal-content {
  flex: 1;
  padding: 8px;
  overflow: hidden;
  
  :deep(.xterm) {
    height: 100%;
    
    .xterm-viewport {
      overflow-y: auto !important;
    }
  }
}
</style>
