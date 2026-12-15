<template>
  <!-- 全屏时挂到 body，避免被父级 transform / overflow 限制 -->
  <Teleport to="body" :disabled="!isFullscreen">
    <div class="code-editor-container" :class="{ 'is-fullscreen': isFullscreen }">
      <div v-if="!code" class="p-4">
        <el-empty description="该模块暂无代码" />
      </div>
      <div v-else class="code-editor-body">
        <div class="code-editor-header">
          <h3 class="editor-title">模块代码</h3>
          <div class="editor-actions">
            <el-alert
              v-if="!hasEditPermission"
              type="warning"
              :closable="false"
              show-icon
              title="您只能查看代码，没有编辑权限"
              class="mr-4"
            />
            <el-button
              v-if="hasEditPermission && !isEditing"
              type="primary"
              size="small"
              @click="isEditing = true"
            >
              修改代码
            </el-button>
            <el-button v-if="isEditing" size="small" @click="cancelEdit"> 取消修改 </el-button>
            <el-button
              v-if="isEditing"
              type="primary"
              size="small"
              @click="$emit('save')"
              :loading="saving"
              :disabled="!hasCodeChanged"
            >
              保存修改
            </el-button>
            <el-button size="small" @click="isFullscreen = !isFullscreen">
              {{ isFullscreen ? '退出全屏' : '全屏查看' }}
            </el-button>
          </div>
        </div>
        <div class="code-editor-wrapper">
          <Codemirror
            v-model="internalCode"
            :extensions="extensions"
            class="code-editor"
            :indent-with-tab="true"
            :tab-size="4"
            @ready="handleEditorCreated"
            style="height: 100%; overflow: auto"
            :readonly="!hasEditPermission || !isEditing"
            basic
          />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
  import { computed, watch, ref } from 'vue'
  import Codemirror from 'vue-codemirror6'
  import { python } from '@codemirror/lang-python'
  import { oneDark } from '@codemirror/theme-one-dark'
  import { keymap } from '@codemirror/view'
  import { defaultKeymap } from '@codemirror/commands'
  import { lintGutter } from '@codemirror/lint'
  import { indentUnit } from '@codemirror/language'
  import { indentWithTab } from '@codemirror/commands'
  import { EditorView } from '@codemirror/view'
  import { basicSetup } from 'codemirror'
  import { lineNumbers, highlightActiveLineGutter } from '@codemirror/view'
  import { searchKeymap, search } from '@codemirror/search'
  import { history, historyKeymap } from '@codemirror/commands'
  import { bracketMatching, indentOnInput, foldGutter } from '@codemirror/language'

  const props = defineProps<{
    modelValue: string
    originalCode: string
    hasEditPermission: boolean
    saving: boolean
    code: boolean
  }>()

  const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void
    (e: 'save'): void
  }>()

  // 编辑态：默认只读，点「修改代码」后进入可编辑
  const isEditing = ref(false)
  // 全屏查看
  const isFullscreen = ref(false)

  // 失去编辑权限时自动退出编辑态
  watch(
    () => props.hasEditPermission,
    (value) => {
      if (!value) isEditing.value = false
    }
  )

  // 取消修改：还原为原始代码并退出编辑态
  function cancelEdit() {
    internalCode.value = props.originalCode || ''
    isEditing.value = false
  }

  // 创建内部的代码内容ref，用于双向绑定
  const internalCode = ref(props.modelValue || '')

  // 监听props.modelValue变化，同步到内部ref
  watch(
    () => props.modelValue,
    (newValue) => {
      const newCode = typeof newValue === 'string' ? newValue : ''
      if (internalCode.value !== newCode) {
        internalCode.value = newCode
      }
    },
    { immediate: true }
  )

  // 监听内部ref变化，触发emit
  watch(internalCode, (newValue) => {
    if (newValue !== props.modelValue) {
      emit('update:modelValue', newValue)
    }
  })

  // 判断代码是否有变化
  const hasCodeChanged = computed(() => {
    // 确保两个值都是字符串类型
    const currentCode = typeof internalCode.value === 'string' ? internalCode.value : ''
    const originalCodeStr = typeof props.originalCode === 'string' ? props.originalCode : ''

    const changed = currentCode !== originalCodeStr

    return changed
  })

  // 监听代码变化状态，用于调试
  watch(
    [hasCodeChanged, () => props.hasEditPermission],
    ([codeChanged, editPermission]) => {
      console.log('📊 保存按钮状态:', {
        hasCodeChanged: codeChanged,
        hasEditPermission: editPermission,
        saveButtonEnabled: codeChanged && editPermission,
        currentCodeLength: internalCode.value?.length || 0,
        originalCodeLength: props.originalCode?.length || 0
      })
    },
    { immediate: true }
  )

  // 监听internalCode变化，确保v-model正常工作
  watch(
    internalCode,
    (newValue, oldValue) => {
      console.log('🔄 InternalCode变化:', {
        newValue: newValue?.substring(0, 50) + (newValue && newValue.length > 50 ? '...' : ''),
        oldValue: oldValue?.substring(0, 50) + (oldValue && oldValue.length > 50 ? '...' : ''),
        newValueLength: newValue?.length || 0,
        oldValueLength: oldValue?.length || 0
      })
    },
    { immediate: true }
  )

  // CodeMirror 扩展配置
  const extensions = [
    // 使用基础设置，提供基本编辑功能
    basicSetup,
    // 添加Python语言支持
    python(),
    // 使用暗色主题
    oneDark,
    // 添加基本键盘映射
    keymap.of(defaultKeymap),
    // 支持Tab键缩进
    keymap.of([indentWithTab]),
    // 设置缩进单位为4个空格
    indentUnit.of('    '),
    // 添加搜索快捷键
    keymap.of(searchKeymap),
    // 添加历史记录快捷键（撤销/重做）
    keymap.of(historyKeymap),
    // 开启历史记录功能
    history(),
    // 开启搜索功能
    search(),
    // 开启代码括号匹配
    bracketMatching(),
    // 开启输入自动缩进
    indentOnInput(),
    // 开启代码折叠
    foldGutter(),
    // 显示行号
    lineNumbers(),
    // 高亮当前行的行号
    highlightActiveLineGutter(),
    // 语法检查器
    lintGutter(),
    // 自定义编辑器视图样式
    EditorView.theme({
      '.cm-scroller': { overflow: 'auto' }
    })
  ]

  // 在代码编辑页面中添加编辑器扩展配置
  function handleEditorCreated(payload: { view: EditorView }) {
    const { view } = payload
    // 可以在这里对编辑器进行其他初始化设置
  }
</script>

<script lang="ts">
  export default {
    name: 'CodeEditorPanel'
  }
</script>

<style scoped>
  .code-editor {
    height: 500px;
    overflow: auto;
    font-family: 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 14px;
    border-radius: 8px;
  }

  :deep(.cm-editor) {
    height: 100%;
    overflow: hidden;
    border-radius: 8px;
  }

  :deep(.cm-scroller) {
    max-height: 100%;
    overflow: auto;
    border-radius: 8px;
  }

  .code-editor-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 16px;
  }

  .code-editor-body {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  /* 全屏查看代码：真正铺满视口 */
  .code-editor-container.is-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 3000;
    box-sizing: border-box;
    width: 100vw;
    height: 100vh;
    padding: 16px 20px 20px;
    overflow: hidden;
    background: #1e1e1e;
  }

  .code-editor-container.is-fullscreen .code-editor-body {
    flex: 1;
    min-height: 0;
  }

  .code-editor-container.is-fullscreen .code-editor-wrapper {
    flex: 1;
    height: auto;
    min-height: 0;
    margin-top: 12px;
  }

  .code-editor-container.is-fullscreen .code-editor {
    height: 100%;
  }

  .code-editor-container.is-fullscreen .editor-title {
    color: #fff;
  }

  .code-editor-wrapper {
    display: flex;
    flex: 1;
    flex-direction: column;
    height: 500px;
    margin-top: 12px;
    overflow: hidden;
    background: rgb(30 30 30 / 95%);
    border-radius: 16px;
    box-shadow: 0 6px 16px rgb(0 0 0 / 10%);
  }

  .code-editor-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .editor-title {
    font-size: 18px;
    font-weight: 500;
  }

  .editor-actions {
    display: flex;
    gap: 8px;
  }

  :deep(.cm-gutters) {
    background-color: rgb(45 45 45 / 95%);
    border-right: 1px solid rgb(80 80 80 / 30%);
    border-top-left-radius: 8px;
    border-bottom-left-radius: 8px;
  }

  :deep(.cm-activeLineGutter) {
    background-color: rgb(70 70 70 / 50%);
  }

  :deep(.cm-activeLine) {
    background-color: rgb(60 60 60 / 50%);
  }

  :deep(.cm-content) {
    padding: 8px 0;
  }

  :deep(.cm-lineNumbers) {
    color: rgb(150 150 150 / 70%);
  }

  :deep(.cm-scroller::-webkit-scrollbar) {
    width: 6px;
    height: 6px;
  }

  :deep(.cm-scroller::-webkit-scrollbar-thumb) {
    background-color: rgb(255 255 255 / 20%);
    border-radius: 3px;
  }

  :deep(.cm-scroller::-webkit-scrollbar-thumb:hover) {
    background-color: rgb(255 255 255 / 30%);
  }

  :deep(.cm-scroller::-webkit-scrollbar-track) {
    background-color: rgb(0 0 0 / 20%);
    border-radius: 3px;
  }
</style>
