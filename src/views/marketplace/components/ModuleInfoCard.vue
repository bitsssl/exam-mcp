<template>
  <el-card class="module-info-card" shadow="never">
    <div class="flex items-start">
      <div class="flex-1">
        <div class="flex justify-between">
          <div class="flex">
            <el-avatar :icon="getModuleIcon(moduleInfo)" :size="32" class="mr-6"></el-avatar>
            <h2 class="text-xl font-bold mb-2">{{ moduleInfo.name }}</h2>
          </div>
          <div>
            <el-button type="primary" @click="$emit('edit')" class="mr-2" v-if="hasEditPermission"
              >编辑</el-button
            >
            <el-button type="danger" @click="$emit('delete')" class="mr-2" v-if="hasEditPermission"
              >删除</el-button
            >
            <el-button @click="$emit('back')" class="return-btn">返回广场</el-button>
          </div>
        </div>

        <el-descriptions :column="2" border size="small" class="module-info-descriptions">
          <el-descriptions-item
            label="描述"
            :span="2"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.description }}
          </el-descriptions-item>

          <el-descriptions-item
            label="标签"
            :span="2"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            <div class="flex flex-wrap">
              <el-tag v-for="tag in tags" :key="tag" size="small" class="mr-1 tag-item">{{
                tag
              }}</el-tag>
              <el-tag
                size="small"
                :type="moduleInfo.is_hosted ? 'success' : 'primary'"
                class="tag-item"
              >
                {{ moduleInfo.is_hosted ? '托管' : '本地' }}
              </el-tag>
              <el-tag size="small" type="info" class="tag-item">
                {{ moduleInfo.tools_count }} 个工具
              </el-tag>
            </div>
          </el-descriptions-item>

          <el-descriptions-item
            v-if="moduleInfo.author"
            label="作者"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.author }}
          </el-descriptions-item>
          <el-descriptions-item
            v-if="moduleInfo.version"
            label="版本"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.version }}
          </el-descriptions-item>
          <el-descriptions-item
            v-if="moduleInfo.creator_name"
            label="创建者"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.creator_name }}
          </el-descriptions-item>
          <el-descriptions-item
            label="状态"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            <el-tag size="small" :type="moduleInfo.is_public ? 'success' : 'danger'">
              {{ moduleInfo.is_public ? '公开' : '私有' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item
            label="创建时间"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.created_at }}
          </el-descriptions-item>
          <el-descriptions-item
            label="更新时间"
            label-class-name="info-label"
            content-class-name="info-content"
          >
            {{ moduleInfo.updated_at }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import type { McpModuleInfo } from '../../../types/marketplace'

  const props = defineProps<{
    moduleInfo: McpModuleInfo
    hasEditPermission: boolean
  }>()

  // emits 由模板触发（edit/delete/back），保留注册；脚本内无绑定引用
  defineEmits<{
    (e: 'edit'): void
    (e: 'delete'): void
    (e: 'back'): void
  }>()

  // 将标签处理为数组
  const tags = computed(() => {
    if (!props.moduleInfo.tags) return []
    if (typeof props.moduleInfo.tags === 'string') {
      return props.moduleInfo.tags.split(',').filter((t: string) => t.trim())
    }
    return props.moduleInfo.tags
  })

  // 根据模块类型获取图标
  function getModuleIcon(module: McpModuleInfo) {
    // 根据模块类型或名称返回不同的图标
    if (!module?.name) return 'Tools'

    if (module.name.toLowerCase().includes('tavily')) {
      return 'Search'
    } else if (module.name.toLowerCase().includes('fetch')) {
      return 'Link'
    } else if (module.name.toLowerCase().includes('github')) {
      return 'Platform'
    } else {
      return 'Tools'
    }
  }
</script>

<script lang="ts">
  export default {
    name: 'ModuleInfoCard'
  }
</script>

<style scoped>
  .module-info-card {
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #fff 0%, #f8fcff 100%);
    backdrop-filter: blur(10px);
    border: 1px solid rgb(235 235 235 / 60%);
    border-radius: 20px;
    box-shadow: 0 12px 40px rgb(0 0 0 / 8%) !important;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .module-info-card::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 4px;
    content: '';
    background: linear-gradient(90deg, #3b82f6, #8b5cf6, #06b6d4);
    border-radius: 20px 20px 0 0;
  }

  /* .module-info-card:hover {
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.12) !important;
  transform: translateY(-6px);
} */

  .module-info-descriptions {
    margin-top: 16px;
    overflow: hidden;
    border: 1px solid rgb(235 235 235 / 60%);
    border-radius: 12px;
  }

  :deep(.el-descriptions__header) {
    padding: 16px 20px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    border-bottom: 1px solid rgb(235 235 235 / 60%);
  }

  :deep(.el-descriptions__body) {
    background: rgb(255 255 255 / 80%);
  }

  :deep(.info-label) {
    padding: 12px 16px !important;
    font-weight: 600 !important;
    color: #475569 !important;
    background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%) !important;
    border-right: 1px solid rgb(235 235 235 / 60%) !important;
  }

  :deep(.info-content) {
    padding: 12px 16px !important;
    color: #64748b !important;
    background: rgb(255 255 255 / 80%) !important;
  }

  :deep(.el-descriptions__cell) {
    border-bottom: 1px solid rgb(235 235 235 / 40%) !important;
  }

  .return-btn {
    padding: 10px 20px;
    font-weight: 500;
    color: #6b7280;
    background: #fff;
    border: 2px solid #e5e7eb;
    border-radius: 12px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .return-btn:hover {
    background: #f9fafb;
    border-color: #d1d5db;
    box-shadow: 0 6px 20px rgb(0 0 0 / 10%);
    transform: translateY(-2px);
  }

  :deep(.el-button--primary) {
    padding: 10px 20px;
    font-weight: 600;
    background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    border: none;
    border-radius: 12px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  :deep(.el-button--primary:hover) {
    background: linear-gradient(135deg, #2563eb, #1e40af);
    box-shadow: 0 6px 20px rgb(59 130 246 / 40%);
    transform: translateY(-2px);
  }

  :deep(.el-button--danger) {
    padding: 10px 20px;
    font-weight: 600;
    background: linear-gradient(135deg, #ef4444, #dc2626);
    border: none;
    border-radius: 12px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  :deep(.el-button--danger:hover) {
    background: linear-gradient(135deg, #dc2626, #b91c1c);
    box-shadow: 0 6px 20px rgb(239 68 68 / 40%);
    transform: translateY(-2px);
  }

  .tag-item {
    height: 26px;
    padding: 0 12px;
    margin-right: 8px;
    margin-bottom: 8px;
    font-weight: 500;
    line-height: 24px;
    border: 1px solid transparent;
    border-radius: 20px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .tag-item:hover {
    box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
    transform: translateY(-2px);
  }

  :deep(.el-tag--success) {
    color: white;
    background: linear-gradient(135deg, #10b981, #059669);
    border-color: transparent;
  }

  :deep(.el-tag--primary) {
    color: white;
    background: linear-gradient(135deg, #3b82f6, #1d4ed8);
    border-color: transparent;
  }

  :deep(.el-tag--info) {
    color: white;
    background: linear-gradient(135deg, #6b7280, #4b5563);
    border-color: transparent;
  }

  :deep(.el-tag--danger) {
    color: white;
    background: linear-gradient(135deg, #ef4444, #dc2626);
    border-color: transparent;
  }

  :deep(.el-tag--warning) {
    color: white;
    background: linear-gradient(135deg, #f59e0b, #d97706);
    border-color: transparent;
  }

  :deep(.el-avatar) {
    color: #64748b;
    background: linear-gradient(135deg, #f1f5f9, #e2e8f0);
    border: 2px solid rgb(235 235 235 / 60%);
    transition: all 0.3s ease;
  }

  h2 {
    margin: 0;
    font-weight: 700;
    line-height: 1.4;
    color: #1e293b;
  }

  /* 响应式设计 */
  @media (width <= 768px) {
    .module-info-card {
      border-radius: 16px;
    }

    :deep(.info-label),
    :deep(.info-content) {
      padding: 10px 12px !important;
    }

    .tag-item {
      height: 24px;
      padding: 0 10px;
      font-size: 12px;
      line-height: 22px;
    }

    h2 {
      font-size: 18px;
    }
  }
</style>
