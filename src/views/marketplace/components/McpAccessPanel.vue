<template>
  <div class="mcp-access-panel">
    <!-- 接入信息 -->
    <el-card shadow="never" class="access-card">
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <el-icon class="mr-2">
              <Connection />
            </el-icon>
            <span class="font-semibold">MCP 接入信息</span>
          </div>
          <el-select
            v-if="services.length"
            v-model="selectedUuid"
            size="small"
            style="width: 260px"
            placeholder="选择服务实例"
          >
            <el-option
              v-for="svc in services"
              :key="svc.service_uuid"
              :label="`${svc.name || svc.service_name || '服务'}（${statusText(svc.status)}）`"
              :value="svc.service_uuid"
            />
          </el-select>
        </div>
      </template>

      <el-empty
        v-if="!services.length"
        description="该模板尚未发布服务实例，请先在上方「服务发布」中发布"
        :image-size="70"
      />

      <template v-else-if="currentService">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="服务名称">
            {{ currentService.name || currentService.service_name || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="运行状态">
            <el-tag :type="currentService.status === 'running' ? 'success' : 'info'">
              {{ statusText(currentService.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="传输协议">
            <el-tag type="primary">{{ transportText }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="鉴权">
            <el-tag :type="currentService.auth_required ? 'warning' : 'info'">
              {{ currentService.auth_required ? '需要密钥' : '无需鉴权' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="服务端点" :span="2">
            <div class="flex items-center">
              <el-input :model-value="currentService.sse_url || '未注册端点'" readonly />
              <el-button
                class="ml-2"
                type="primary"
                :icon="DocumentCopy"
                :disabled="!currentService.sse_url"
                @click="copyEndpoint"
              >
                复制
              </el-button>
            </div>
          </el-descriptions-item>
        </el-descriptions>

        <div class="mt-3 flex items-center gap-2">
          <el-button type="success" :icon="CopyDocument" @click="copyMcpJson">
            复制 mcp.json 配置
          </el-button>
          <el-button :icon="DocumentCopy" :disabled="!tools.length" @click="copyToolsSchema">
            复制 tools/list JSON
          </el-button>
          <span class="hint-text">粘贴到 Claude Desktop / Cursor 的 MCP 配置即可接入</span>
        </div>

        <el-alert
          v-if="currentService.auth_required"
          type="warning"
          :closable="false"
          show-icon
          class="mt-3"
          title="该服务启用了密钥鉴权，接入时需在请求头携带服务密钥"
        />
      </template>
    </el-card>

    <!-- 工具清单（MCP tools/list 语义） -->
    <el-card shadow="never" class="access-card mt-4">
      <template #header>
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <el-icon class="mr-2">
              <Tools />
            </el-icon>
            <span class="font-semibold">工具清单（inputSchema）</span>
            <el-tag size="small" class="ml-2">{{ tools.length }}</el-tag>
          </div>
          <el-input
            v-model="keyword"
            placeholder="搜索工具"
            clearable
            size="small"
            style="width: 180px"
            :prefix-icon="Search"
          />
        </div>
      </template>

      <el-empty v-if="!filteredTools.length" description="该模板暂无可用工具" :image-size="70" />

      <el-table
        v-else
        :data="filteredTools"
        style="width: 100%"
        class="tools-table"
        :header-cell-style="{
          backgroundColor: '#f5f7fa',
          color: '#303133',
          fontWeight: 'bold',
          fontSize: '15px'
        }"
      >
        <el-table-column prop="name" label="工具名" min-width="140" />
        <el-table-column prop="function_name" label="函数名" min-width="160">
          <template #default="scope">
            <el-text type="primary">{{ scope.row.function_name }}</el-text>
          </template>
        </el-table-column>
        <el-table-column label="参数（类型）" min-width="220">
          <template #default="scope">
            <template v-if="scope.row.parameters && scope.row.parameters.length">
              <el-tag
                v-for="p in scope.row.parameters"
                :key="p.name"
                size="small"
                class="mr-1 mb-1"
                :type="p.required ? 'warning' : 'info'"
                effect="plain"
              >
                {{ p.name
                }}<span class="text-xs">（{{ p.type }}{{ p.required ? '，必填' : '' }}）</span>
              </el-tag>
            </template>
            <el-text v-else type="info" size="small">无参数</el-text>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" min-width="260">
          <template #default="scope">
            <el-text class="tool-desc">{{ scope.row.description }}</el-text>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { Connection, Tools, DocumentCopy, CopyDocument, Search } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import type { McpServiceInfo, McpToolInfo } from '../../../types/marketplace'

  const props = defineProps<{
    services: McpServiceInfo[]
    tools: McpToolInfo[]
    moduleName?: string
  }>()

  const keyword = ref('')
  const selectedUuid = ref('')

  // 默认优先选运行中的服务
  const currentService = computed<McpServiceInfo | undefined>(() => {
    if (selectedUuid.value) {
      const hit = props.services.find((s) => s.service_uuid === selectedUuid.value)
      if (hit) return hit
    }
    return props.services.find((s) => s.status === 'running') || props.services[0]
  })

  const transportText = computed(() =>
    currentService.value?.protocol_type === 2 ? 'StreamableHttp' : 'SSE'
  )

  const filteredTools = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (!kw) return props.tools
    return props.tools.filter(
      (t) =>
        (t.name || '').toLowerCase().includes(kw) ||
        (t.function_name || '').toLowerCase().includes(kw) ||
        (t.description || '').toLowerCase().includes(kw)
    )
  })

  function statusText(status: string) {
    const map: Record<string, string> = {
      running: '运行中',
      stopped: '已停止',
      error: '异常',
      starting: '启动中',
      stopping: '停止中'
    }
    return map[status] || status || '未知'
  }

  async function copyText(text: string, tip: string) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textArea = document.createElement('textarea')
      textArea.value = text
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
    }
    ElMessage.success(tip)
  }

  function copyEndpoint() {
    if (!currentService.value?.sse_url) return
    copyText(currentService.value.sse_url, '服务端点已复制')
  }

  // 兼容主流客户端的 mcpServers 配置格式
  function copyMcpJson() {
    const svc = currentService.value
    if (!svc?.sse_url) return
    const key = (props.moduleName || `mcp-${svc.module_id}`)
      .replace(/[^\w\u4e00-\u9fa5-]/g, '-')
      .slice(0, 40)
    const config = {
      mcpServers: {
        [key]: {
          type: transportText.value === 'StreamableHttp' ? 'streamable-http' : 'sse',
          url: svc.sse_url
        }
      }
    }
    copyText(JSON.stringify(config, null, 2), 'mcp.json 配置已复制')
  }

  // 按 MCP tools/list 语义导出：name / description / inputSchema
  function copyToolsSchema() {
    const list = props.tools.map((t) => {
      const properties: Record<string, any> = {}
      const required: string[] = []
      ;(t.parameters || []).forEach((p) => {
        properties[p.name] = { type: mapJsonType(p.type), description: p.name }
        if (p.required) required.push(p.name)
      })
      const inputSchema: Record<string, any> = { type: 'object', properties }
      if (required.length) inputSchema.required = required
      return {
        name: t.function_name || t.name,
        description: t.description || '',
        inputSchema
      }
    })
    copyText(
      JSON.stringify({ tools: list }, null, 2),
      `已复制 ${list.length} 个工具的 tools/list JSON`
    )
  }

  function mapJsonType(t?: string) {
    const v = (t || '').toLowerCase()
    if (v.includes('int')) return 'integer'
    if (v.includes('float') || v.includes('double') || v.includes('number')) return 'number'
    if (v.includes('bool')) return 'boolean'
    if (v.includes('list') || v.includes('array')) return 'array'
    if (v.includes('dict') || v.includes('object')) return 'object'
    return 'string'
  }
</script>

<style scoped>
  .mcp-access-panel {
    width: 100%;
  }

  .access-card {
    border-radius: 8px;
  }

  /* 接入信息与工具清单文字放大，便于阅读 */
  .mcp-access-panel :deep(.el-descriptions__label),
  .mcp-access-panel :deep(.el-descriptions__content) {
    font-size: 14px;
    line-height: 1.7;
  }

  .mcp-access-panel :deep(.tools-table) {
    font-size: 15px;
  }

  .mcp-access-panel :deep(.tools-table .cell) {
    line-height: 1.7;
  }

  .mcp-access-panel :deep(.tools-table .el-table__cell) {
    padding: 12px 0;
  }

  .mcp-access-panel :deep(.el-card__header) {
    font-size: 15px;
  }

  .hint-text {
    font-size: 13px;
    color: #606266;
  }

  .tool-desc {
    font-size: 15px;
    line-height: 1.7;
    white-space: pre-line;
  }
</style>
