<template>
  <div class="flex tool-test-layout">
    <!-- 左侧工具列表 -->
    <div class="mcp-tool-list border-r">
      <div class="mb-4">
        <el-input v-model="searchQuery" placeholder="搜索工具名称" prefix-icon="Search" clearable />
      </div>

      <div class="tools-list">
        <div
          v-for="tool in filteredTools"
          :key="tool.function_name"
          class="tool-card mb-3 cursor-pointer"
          :class="{
            'tool-card-active': currentTool && currentTool.function_name === tool.function_name
          }"
          @click="selectTool(tool)"
        >
          <el-text truncated>
            <span class="tool-name">{{ tool.name }}</span>
          </el-text>
        </div>

        <el-empty v-if="filteredTools.length === 0" description="没有找到工具" />
      </div>
    </div>

    <!-- 中间区域：工具测试 -->
    <div class="tool-test-content">
      <div v-if="currentTool" class="tool-test-area">
        <div class="mb-6">
          <h2 class="text-xl font-bold mb-2 text-primary">{{ currentTool.name }}</h2>
          <p class="text-gray-600 mb-4 whitespace-pre-line">{{ currentTool.description }}</p>

          <!-- 模板配置：放在工具参数上方 -->
          <div v-if="hasConfigParams" class="config-params-inline">
            <el-card shadow="hover" class="config-params-card">
              <template #header>
                <div class="flex justify-between items-center">
                  <div class="flex items-center gap-2">
                    <span class="font-medium text-sm">模板配置</span>
                    <el-tag :type="configParamsValid ? 'success' : 'warning'" size="small">
                      {{ configParamsValid ? '已配置' : '待配置' }}
                    </el-tag>
                  </div>
                  <el-button
                    type="danger"
                    size="small"
                    text
                    @click="clearConfigParams"
                    class="clear-config-btn"
                  >
                    清空
                  </el-button>
                </div>
              </template>

              <el-alert
                type="info"
                :closable="false"
                show-icon
                title="测试环境配置"
                class="mb-3"
                size="small"
              />

              <el-form
                :model="configParams"
                label-position="left"
                label-width="190px"
                class="config-params-form"
              >
                <el-form-item
                  v-for="param in getConfigParams()"
                  :key="param.key"
                  :label="param.title || param.key"
                  :class="{ 'required-param': param.required }"
                >
                  <div class="config-param-field">
                    <el-input
                      v-if="param.type === 'password'"
                      v-model="configParams[param.key]"
                      :placeholder="param.placeholder || `请输入${param.title || param.key}`"
                      type="password"
                      show-password
                      :class="{
                        'required-input':
                          param.required &&
                          (!configParams[param.key] ||
                            String(configParams[param.key]).trim() === '')
                      }"
                    />
                    <el-input-number
                      v-else-if="param.type === 'integer'"
                      v-model="configParams[param.key]"
                      :placeholder="param.placeholder || `请输入${param.title || param.key}`"
                      class="w-full"
                      :class="{
                        'required-input':
                          param.required &&
                          (!configParams[param.key] ||
                            String(configParams[param.key]).trim() === '')
                      }"
                    />
                    <el-input
                      v-else
                      v-model="configParams[param.key]"
                      :placeholder="param.placeholder || `请输入${param.title || param.key}`"
                      :class="{
                        'required-input':
                          param.required &&
                          (!configParams[param.key] ||
                            String(configParams[param.key]).trim() === '')
                      }"
                    />
                  </div>
                </el-form-item>
              </el-form>
            </el-card>
          </div>

          <!-- 参数配置区域 - 优化布局 -->
          <div class="params-layout">
            <!-- 主要区域：工具参数 -->
            <div class="main-params-section">
              <el-card shadow="hover" class="tool-params-card">
                <template #header>
                  <div class="flex justify-between items-center">
                    <span class="font-medium">工具参数</span>
                  </div>
                </template>

                <el-form
                  :model="testParams"
                  label-position="left"
                  label-width="150px"
                  class="tool-params-form"
                >
                  <el-form-item
                    v-for="param in getToolParams()"
                    :key="param.name"
                    :label="param.name"
                    :class="{ 'required-param': param.required }"
                  >
                    <el-input
                      v-model="testParams[param.name]"
                      :placeholder="
                        '请输入 ' + param.name + (param.type ? `（${param.type}）` : '')
                      "
                      :class="{
                        'required-input':
                          param.required &&
                          (!testParams[param.name] || String(testParams[param.name]).trim() === '')
                      }"
                    />
                  </el-form-item>

                  <el-form-item v-if="getToolParams().length === 0">
                    <el-text type="info">此工具无需参数</el-text>
                  </el-form-item>
                </el-form>
              </el-card>

              <!-- 执行按钮区域 -->
              <el-card shadow="hover" class="execution-card mt-4">
                <el-button
                  type="primary"
                  @click="testTool"
                  :loading="testing"
                  :disabled="!canExecuteTest"
                  class="w-full test-button"
                >
                  执行测试
                </el-button>

                <!-- 必填参数提示 -->
                <div v-if="!canExecuteTest && (hasRequiredParams || hasConfigParams)" class="mt-2">
                  <el-alert
                    type="warning"
                    :closable="false"
                    show-icon
                    size="small"
                    class="required-params-alert"
                  >
                    <template #title>
                      <span class="text-sm">
                        请填写所有必填参数
                        <span v-if="hasConfigParams && !configParamsValid">和配置参数</span>
                        后再执行测试
                      </span>
                    </template>
                  </el-alert>
                </div>
              </el-card>
            </div>
          </div>

          <!-- 测试结果 -->
          <el-card v-if="testResult !== null || testError" shadow="hover" class="result-card mt-6">
            <template #header>
              <div class="flex justify-between items-center">
                <span class="font-medium">测试结果</span>
                <el-tag v-if="testResult !== null && !testError" type="success" size="small"
                  >成功</el-tag
                >
                <el-tag v-else-if="testError" type="danger" size="small">失败</el-tag>
              </div>
            </template>

            <el-alert v-if="testError" :title="testError" type="error" show-icon class="mb-3" />
            <div v-else-if="testResult !== null" class="result-content-wrapper">
              <pre class="whitespace-pre-wrap result-content">{{ formatResult(testResult) }}</pre>
            </div>
            <div v-else class="result-content-wrapper">
              <el-text type="info">暂无测试结果</el-text>
            </div>
          </el-card>
        </div>
      </div>

      <el-empty v-else description="请选择要测试的工具" />
    </div>

    <!-- 右侧代码展示区域 -->
    <div class="code-display-section">
      <el-card shadow="hover" class="code-display-card">
        <template #header>
          <div class="flex justify-between items-center">
            <span class="font-medium">
              {{ currentTool ? `${currentTool.name} 函数代码` : '工具代码' }}
            </span>
            <el-tag v-if="currentToolCode" type="info" size="small">只读</el-tag>
          </div>
        </template>

        <div v-if="!currentTool" class="code-empty">
          <el-empty description="请选择工具查看代码" :image-size="60" />
        </div>
        <div v-else-if="currentToolCode" class="code-editor-wrapper">
          <Codemirror
            v-model="currentToolCode"
            :extensions="codeExtensions"
            class="code-editor"
            :readonly="true"
            style="height: 500px"
          />
        </div>
        <div v-else class="code-empty">
          <el-empty description="该工具暂无代码可显示" :image-size="60" />
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, watch } from 'vue'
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
  import type { McpToolInfo, McpToolParameter } from '../../../types/marketplace'

  const props = defineProps<{
    tools: McpToolInfo[]
    moduleId: number
    configSchema?: Record<string, any>
  }>()

  const emit = defineEmits<{
    (
      e: 'test',
      toolName: string,
      params: Record<string, any>,
      configParams: Record<string, any>,
      callback: (result: any, error?: any) => void
    ): void
  }>()

  const searchQuery = ref('')
  const currentTool = ref<McpToolInfo | null>(null)
  const testParams = ref<Record<string, any>>({})
  const configParams = ref<Record<string, any>>({})
  const testResult = ref<any>(null)
  const testError = ref<string | null>(null)
  const testing = ref(false)

  // 计算当前工具的代码
  const currentToolCode = computed(() => {
    return currentTool.value?.source_code || ''
  })

  // CodeMirror 扩展配置（只读模式）
  const codeExtensions = [
    basicSetup,
    python(),
    oneDark,
    keymap.of(defaultKeymap),
    keymap.of([indentWithTab]),
    indentUnit.of('    '),
    keymap.of(searchKeymap),
    keymap.of(historyKeymap),
    history(),
    search(),
    bracketMatching(),
    indentOnInput(),
    foldGutter(),
    lineNumbers(),
    highlightActiveLineGutter(),
    lintGutter(),
    EditorView.theme({
      '.cm-scroller': { overflow: 'auto' },
      '.cm-editor': {
        backgroundColor: 'rgba(30, 30, 30, 0.95)'
      },
      '.cm-content': {
        color: '#d4d4d4'
      }
    })
  ]

  // 过滤工具列表
  const filteredTools = computed(() => {
    if (!searchQuery.value) return props.tools

    const query = searchQuery.value.toLowerCase()
    return props.tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(query) || tool.description.toLowerCase().includes(query)
    )
  })

  // 检查是否所有必填参数都已填写
  const canExecuteTest = computed(() => {
    if (!currentTool.value) return false

    // 检查工具参数
    const requiredParams = getToolParams().filter((param) => param.required)
    const toolParamsValid = requiredParams.every((param) => {
      const value = testParams.value[param.name]
      return value !== undefined && value !== null && String(value).trim() !== ''
    })

    // 检查配置参数
    return toolParamsValid && configParamsValid.value
  })

  // 检查是否有必填参数
  const hasRequiredParams = computed(() => {
    return getToolParams().some((param) => param.required)
  })

  // 检查是否有配置参数
  const hasConfigParams = computed(() => {
    return props.configSchema && Object.keys(props.configSchema).length > 0
  })

  // 获取配置参数列表
  const getConfigParams = () => {
    if (!props.configSchema) return []
    return Object.entries(props.configSchema).map(([key, schema]: [string, any]) => ({
      key,
      ...schema
    }))
  }

  // 检查配置参数是否填写完整
  const configParamsValid = computed(() => {
    if (!hasConfigParams.value) return true

    const requiredConfigParams = getConfigParams().filter((param) => param.required)
    return requiredConfigParams.every((param) => {
      const value = configParams.value[param.key]
      return value !== undefined && value !== null && String(value).trim() !== ''
    })
  })

  // 选择工具
  function selectTool(tool: McpToolInfo) {
    currentTool.value = tool
    testParams.value = {}
    testResult.value = null
    testError.value = null
  }

  // 获取工具参数列表
  function getToolParams(): McpToolParameter[] {
    if (!currentTool.value?.parameters) return []
    return currentTool.value.parameters
  }

  // 测试工具
  async function testTool() {
    if (!currentTool.value) return

    testResult.value = null
    testError.value = null
    testing.value = true

    try {
      const toolName = currentTool.value.function_name

      // 构建调用参数对象
      const params: Record<string, any> = {}
      for (const param of getToolParams()) {
        // 如果有参数值，则添加到请求中
        if (testParams.value[param.name] !== undefined && testParams.value[param.name] !== '') {
          // 尝试将字符串转换为适当的类型
          let value = testParams.value[param.name]
          try {
            // 如果参数是数组类型且提供的是字符串，尝试解析成数组
            if (
              (param.type.includes('List') || param.type.includes('list')) &&
              typeof value === 'string'
            ) {
              // 尝试解析为JSON数组
              if (value.trim().startsWith('[') && value.trim().endsWith(']')) {
                value = JSON.parse(value)
              }
              // 否则按逗号分隔处理
              else {
                value = value.split(',').map((item) => {
                  const trimmed = item.trim()
                  // 尝试将数字字符串转换为数字
                  if (!isNaN(Number(trimmed))) {
                    return Number(trimmed)
                  }
                  return trimmed
                })
              }
            }
            // 如果参数是数字类型且提供的是字符串，尝试解析成数字
            else if (
              (param.type.includes('int') || param.type.includes('float')) &&
              typeof value === 'string'
            ) {
              value = Number(value)
            }
            // 如果参数是字典类型且提供的是字符串，尝试解析成对象
            else if (
              (param.type.includes('Dict') || param.type.includes('dict')) &&
              typeof value === 'string'
            ) {
              if (value.trim().startsWith('{') && value.trim().endsWith('}')) {
                value = JSON.parse(value)
              }
            }
          } catch (e) {
            console.warn(`无法解析参数 ${param.name} 的值`, e)
            // 如果解析失败，使用原始值
          }

          params[param.name] = value
        }
      }

      console.log('发送测试请求:', { toolName, params })
      console.log('配置参数:', configParams.value)

      const callback = (result: any, error?: any) => {
        if (error) {
          console.error('工具测试失败', error)
          testError.value = error.response?.data?.message || error.message || '执行失败'
        } else {
          console.log('接收到测试结果:', result)
          testResult.value = result
          console.log('测试结果已设置:', testResult.value)
        }
        testing.value = false
      }

      emit('test', toolName, params, configParams.value, callback)
    } catch (error: any) {
      console.error('工具测试失败', error)
      testError.value = error.response?.data?.detail || error.message || '执行失败'
      testing.value = false
    }
  }

  // 格式化结果显示
  function formatResult(result: any) {
    if (result === null || result === undefined) {
      return '无结果'
    }
    if (typeof result === 'object') {
      // 如果是标准的接口响应格式 {code, message, data}
      if (Object.hasOwn(result, 'code') && Object.hasOwn(result, 'message')) {
        const formatted = {
          状态码: result.code,
          消息: result.message,
          数据: result.data || '无数据'
        }
        return JSON.stringify(formatted, null, 2)
      }
      return JSON.stringify(result, null, 2)
    }

    return String(result)
  }

  // 如果有tools数据并且没有选中工具，默认选择第一个
  if (props.tools.length > 0 && !currentTool.value) {
    selectTool(props.tools[0])
  }

  // 监听配置参数变化，初始化默认值
  watch(
    () => props.configSchema,
    (newSchema) => {
      if (newSchema) {
        // 不再重置整个configParams，而是只为新增的参数设置默认值
        Object.entries(newSchema).forEach(([key, schema]: [string, any]) => {
          // 只有当参数不存在且有默认值时才设置
          if (!(key in configParams.value) && schema.default !== undefined) {
            configParams.value[key] = schema.default
          }
        })
      }
    },
    { immediate: true }
  )

  // 清空配置参数
  function clearConfigParams() {
    configParams.value = {}
  }
</script>

<script lang="ts">
  export default {
    name: 'ToolTestPanel'
  }
</script>

<style scoped>
  .mcp-tool-list {
    flex: 0 0 300px;
    width: 300px;
    padding-right: 16px;
  }

  .tool-test-content {
    flex: 1 1 auto;
    min-width: 0;
    padding-right: 20px;
    padding-left: 20px;
  }

  .code-display-section {
    flex: 0 0 42%;
    min-width: 460px;
    max-width: 760px;
    padding-left: 20px;
    border-left: 1px solid #e8e8e8;
  }

  .code-display-card {
    height: fit-content;
    overflow: hidden;
    background: linear-gradient(135deg, #fff, #f9fdff);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 16px;
    box-shadow: 0 6px 16px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  .code-display-card :deep(.el-card__body) {
    padding: 0;
  }

  .code-editor-wrapper {
    display: flex;
    flex-direction: column;
    height: 500px;
    overflow: hidden;
    background: rgb(30 30 30 / 95%);
    border-radius: 16px;
    box-shadow: 0 6px 16px rgb(0 0 0 / 10%);
  }

  .code-loading {
    padding: 20px;
  }

  .code-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    padding: 40px 20px;
  }

  :deep(.code-editor) {
    height: 100%;
    overflow: auto;
    font-family: 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 14px;
    border-radius: 8px;
  }

  :deep(.code-editor .cm-editor) {
    height: 100%;
    overflow: hidden;
    border-radius: 8px;
  }

  :deep(.code-editor .cm-scroller) {
    max-height: 100%;
    overflow: auto;
    border-radius: 8px;
  }

  :deep(.code-editor .cm-gutters) {
    background-color: rgb(45 45 45 / 95%);
    border-right: 1px solid rgb(80 80 80 / 30%);
    border-top-left-radius: 8px;
    border-bottom-left-radius: 8px;
  }

  :deep(.code-editor .cm-activeLineGutter) {
    background-color: rgb(70 70 70 / 50%);
  }

  :deep(.code-editor .cm-activeLine) {
    background-color: rgb(60 60 60 / 50%);
  }

  :deep(.code-editor .cm-content) {
    padding: 8px 0;
  }

  :deep(.code-editor .cm-lineNumbers) {
    color: rgb(150 150 150 / 70%);
  }

  :deep(.code-editor .cm-scroller::-webkit-scrollbar) {
    width: 6px;
    height: 6px;
  }

  :deep(.code-editor .cm-scroller::-webkit-scrollbar-thumb) {
    background-color: rgb(255 255 255 / 20%);
    border-radius: 3px;
  }

  :deep(.code-editor .cm-scroller::-webkit-scrollbar-thumb:hover) {
    background-color: rgb(255 255 255 / 30%);
  }

  :deep(.code-editor .cm-scroller::-webkit-scrollbar-track) {
    background-color: rgb(0 0 0 / 20%);
    border-radius: 3px;
  }

  .tool-card {
    position: relative;
    padding: 12px;
    overflow: hidden;
    background: rgb(255 255 255 / 80%);
    border: 1px solid #ebeef5;
    border-radius: 16px;
    box-shadow: 0 2px 12px 0 rgb(0 0 0 / 5%);
    transition: all 0.3s ease;
  }

  .tool-name {
    display: block;
    overflow: hidden;
    font-size: 15px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--el-text-color-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tool-card:hover {
    background: linear-gradient(135deg, rgb(255 255 255 / 90%), rgb(240 249 255 / 90%));
    box-shadow: 0 4px 16px rgb(0 0 0 / 10%);
    transform: translateY(-2px);
  }

  .tool-card::before {
    position: absolute;
    top: 0;
    left: 0;
    width: 4px;
    height: 100%;
    content: '';
    background: linear-gradient(to bottom, #409eff, #79bbff);
    border-radius: 2px;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .tool-card:hover::before,
  .tool-card-active::before {
    opacity: 1;
  }

  .tool-card-active {
    background: linear-gradient(135deg, rgb(240 249 255 / 90%), rgb(230 247 255 / 90%));
    border-color: #b3d8ff;
    box-shadow: 0 4px 16px rgb(0 0 0 / 10%);
    transform: translateY(-2px);
  }

  .tool-params-card {
    overflow: hidden;
    background: linear-gradient(135deg, #fff, #f9fdff);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 16px;
    box-shadow: 0 6px 16px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  /* 工具参数：名称与输入框同一行，不换行 */
  .tool-params-form :deep(.el-form-item__label) {
    display: flex;
    align-items: center;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    word-break: break-all;
  }

  .tool-params-form :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  .tool-params-form :deep(.el-form-item__content) {
    min-width: 0;
  }

  .config-params-card {
    overflow: hidden;
    background: linear-gradient(135deg, #fff8f0, #fffcf5);
    border: 1px solid rgb(255 182 91 / 30%);
    border-radius: 16px;
    box-shadow: 0 6px 16px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  .config-params-card :deep(.el-card__header) {
    background: linear-gradient(135deg, #fff4e6, #fff8f0);
    border-bottom: 1px solid rgb(255 182 91 / 20%);
  }

  .execution-card {
    overflow: hidden;
    background: linear-gradient(135deg, #f8faff, #fff);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 16px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 6%);
    transition: all 0.3s ease;
  }

  .execution-card :deep(.el-card__body) {
    padding: 20px;
  }

  .result-card {
    max-height: 400px;
    overflow-y: auto;
    backdrop-filter: blur(5px);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 16px;
    box-shadow: 0 8px 24px rgb(0 0 0 / 12%);
    transition: all 0.3s ease;
  }

  .result-content {
    max-height: 300px;
    overflow-y: auto;
  }

  .result-content-wrapper {
    padding: 12px;
    background-color: rgb(246 248 250 / 80%);
    border-radius: 12px;
  }

  .tools-list {
    max-height: 600px;
    padding-right: 8px;
    overflow-y: auto;
    scrollbar-width: thin;
  }

  .tools-list::-webkit-scrollbar {
    width: 6px;
  }

  .tools-list::-webkit-scrollbar-track {
    background: rgb(0 0 0 / 2%);
    border-radius: 3px;
  }

  .tools-list::-webkit-scrollbar-thumb {
    background: rgb(0 0 0 / 10%);
    border-radius: 3px;
  }

  .tools-list::-webkit-scrollbar-thumb:hover {
    background-color: rgb(0 0 0 / 20%);
  }

  .tool-test-area {
    padding: 8px;
  }

  :deep(.el-card) {
    overflow: hidden;
    border-radius: 16px;
  }

  :deep(.el-button.test-button) {
    height: 40px;
    font-weight: 500;
    letter-spacing: 1px;
    background: linear-gradient(90deg, #409eff, #79bbff);
    border: none;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgb(64 158 255 / 30%);
    transition: all 0.3s ease;
  }

  :deep(.el-button.test-button:hover) {
    background: linear-gradient(90deg, #409eff, #a0cfff);
    box-shadow: 0 6px 16px rgb(64 158 255 / 40%);
    transform: translateY(-2px);
  }

  :deep(.el-button.test-button.is-disabled) {
    cursor: not-allowed !important;
    background: linear-gradient(90deg, #c0c4cc, #d3d4d6) !important;
    box-shadow: none !important;
    transform: none !important;
  }

  .required-params-alert {
    background: rgb(255 193 7 / 10%);
    border: 1px solid #f0ad4e;
    border-radius: 8px;
  }

  .required-params-alert :deep(.el-alert__icon) {
    color: #f0ad4e;
  }

  .required-params-alert :deep(.el-alert__title) {
    font-weight: 500;
    color: #856404;
  }

  .required-param :deep(.el-form-item__label) {
    position: relative;
  }

  .required-param :deep(.el-form-item__label::before) {
    margin-right: 4px;
    font-weight: bold;
    color: #f56c6c;
    content: '*';
  }

  .required-input :deep(.el-input__wrapper) {
    border: 2px solid #f56c6c !important;
    box-shadow: 0 0 0 2px rgb(245 108 108 / 20%) !important;
  }

  .required-input :deep(.el-input__wrapper:hover) {
    border-color: #f56c6c !important;
    box-shadow: 0 0 0 2px rgb(245 108 108 / 30%) !important;
  }

  :deep(.el-input__inner) {
    border-radius: 10px;
  }

  :deep(.el-form-item__label) {
    font-weight: 500;
  }

  .clear-config-btn {
    height: auto;
    min-height: auto;
    padding: 4px 8px;
    font-size: 12px;
  }

  /* 新的布局样式 */
  .params-layout {
    display: flex;
    gap: 20px;
    align-items: flex-start;
  }

  .main-params-section {
    flex: 2;
    min-width: 0;
  }

  .config-params-inline {
    margin-bottom: 20px;
  }

  /* 模板配置：标签与输入框同行，标签字号加大 */
  .config-params-form :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  .config-params-form :deep(.el-form-item:last-child) {
    margin-bottom: 0;
  }

  .config-params-form :deep(.el-form-item__label) {
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    line-height: 32px;
    color: var(--el-text-color-regular);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .config-param-field {
    width: 100%;
    min-width: 0;
  }

  .config-params-card :deep(.el-card__body) {
    padding: 16px;
  }

  .config-params-card :deep(.el-alert) {
    padding: 8px 12px;
    margin-bottom: 12px;
  }

  .config-params-card :deep(.el-alert__title) {
    font-size: 12px;
  }

  /* 响应式布局 */
  @media (width <= 1400px) {
    .mcp-tool-list {
      flex: 0 0 260px;
      width: 260px;
    }

    .code-display-section {
      flex: 0 0 40%;
      min-width: 420px;
    }
  }

  @media (width <= 1200px) {
    .params-layout {
      flex-direction: column;
      gap: 16px;
    }

    .main-params-section {
      flex: none;
      min-width: auto;
      max-width: none;
    }

    .mcp-tool-list {
      flex: 0 0 220px;
      width: 220px;
    }

    .code-display-section {
      flex: 0 0 38%;
      min-width: 380px;
    }
  }

  @media (width <= 992px) {
    .tool-test-layout {
      flex-direction: column;
    }

    .mcp-tool-list,
    .tool-test-content,
    .code-display-section {
      flex: none;
      width: 100%;
      min-width: 0;
      max-width: none;
      padding: 0;
      margin-bottom: 20px;
      border: none;
    }
  }
</style>
