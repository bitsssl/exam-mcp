<template>
  <div>
    <!-- 主要功能：完整服务描述在顶部信息卡片中展示，这里不重复 -->
    <section v-if="mainFeatures.length" class="intro-card mb-6">
      <div class="intro-header">
        <el-icon class="intro-icon">
          <Reading />
        </el-icon>
        <span class="intro-title">主要功能</span>
        <el-tag v-if="moduleInfo.version" size="small" effect="plain" class="intro-version">
          v{{ moduleInfo.version }}
        </el-tag>
      </div>

      <div class="feature-block">
        <div class="feature-title">主要功能</div>
        <ul class="feature-list">
          <li v-for="(item, index) in visibleFeatures" :key="index" class="feature-item">
            {{ item.desc }}
          </li>
        </ul>
        <el-button
          v-if="mainFeatures.length > featureLimit"
          link
          type="primary"
          class="feature-toggle"
          @click="showAllFeatures = !showAllFeatures"
        >
          {{ showAllFeatures ? '收起' : `展开全部 ${mainFeatures.length} 项功能` }}
        </el-button>
      </div>
    </section>

    <div v-if="moduleInfo.markdown_docs" class="markdown-content mb-6">
      <VueMarkdownRender :source="moduleInfo.markdown_docs" class="markdown-body" />
    </div>

    <el-empty
      v-else-if="!moduleInfo.description && !mainFeatures.length"
      description="没有找到详细文档"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import VueMarkdownRender from 'vue-markdown-render'
  import { Reading } from '@element-plus/icons-vue'
  import type { McpModuleInfo, McpToolInfo } from '../../../types/marketplace'

  const props = withDefaults(
    defineProps<{
      moduleInfo: McpModuleInfo
      tools?: McpToolInfo[]
    }>(),
    {
      tools: () => []
    }
  )

  const featureLimit = 6
  const showAllFeatures = ref(false)

  // 只展示功能点（取工具说明的首句），不罗列函数名
  const mainFeatures = computed(() => {
    const seen = new Set<string>()
    return props.tools.reduce<Array<{ desc: string }>>((list, tool) => {
      const raw = (tool.description || '').replace(/\s+/g, ' ').trim()
      const firstSentence = raw.split(/[。\n]/)[0]?.trim()
      if (!firstSentence || seen.has(firstSentence)) return list
      seen.add(firstSentence)
      list.push({
        desc: firstSentence.length > 90 ? `${firstSentence.slice(0, 90)}…` : firstSentence
      })
      return list
    }, [])
  })

  const visibleFeatures = computed(() =>
    showAllFeatures.value ? mainFeatures.value : mainFeatures.value.slice(0, featureLimit)
  )
</script>

<script lang="ts">
  export default {
    name: 'ServiceDetailsPanel'
  }
</script>

<style scoped>
  .intro-card {
    padding: 20px 24px;
    background: linear-gradient(135deg, #f7fbff 0%, #fff 60%);
    border: 1px solid #e6eefb;
    border-left: 4px solid #3b82f6;
    border-radius: 14px;
    box-shadow: 0 6px 18px rgb(59 130 246 / 8%);
  }

  .intro-header {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 10px;
  }

  .intro-icon {
    font-size: 18px;
    color: #3b82f6;
  }

  .intro-title {
    font-size: 16px;
    font-weight: 600;
    color: #1f2d3d;
  }

  .intro-version {
    margin-left: 4px;
    border-radius: 8px;
  }

  .feature-block {
    padding-top: 16px;
    margin-top: 18px;
    border-top: 1px dashed #dbe7f7;
  }

  .feature-title {
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 600;
    color: #1f2d3d;
  }

  .feature-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0;
    margin: 0;
    list-style: none;
  }

  .feature-item {
    position: relative;
    padding: 8px 14px 8px 26px;
    font-size: 14px;
    line-height: 1.6;
    color: #5b6b7c;
    word-break: break-word;
    background: rgb(255 255 255 / 90%);
    border: 1px solid #e8f0fb;
    border-radius: 8px;
  }

  .feature-item::before {
    position: absolute;
    top: 15px;
    left: 12px;
    width: 6px;
    height: 6px;
    content: '';
    background: #3b82f6;
    border-radius: 50%;
  }

  .feature-toggle {
    margin-top: 10px;
    font-size: 13px;
  }

  .markdown-content {
    padding: 1.5rem;
    background-color: #fff;
    border: 1px solid #eee;
    border-radius: 16px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 4%);
    transition: all 0.3s ease;
  }

  .markdown-content:hover {
    box-shadow: 0 6px 16px rgb(0 0 0 / 8%);
    transform: translateY(-2px);
  }

  .markdown-body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.6;
    color: #333;
  }

  .markdown-body h1,
  .markdown-body h2,
  .markdown-body h3,
  .markdown-body h4 {
    margin-top: 1.5em;
    margin-bottom: 0.75em;
    font-weight: 600;
  }

  .markdown-body h1 {
    padding-bottom: 0.3em;
    font-size: 2em;
    border-bottom: 1px solid #eee;
  }

  .markdown-body h2 {
    padding-bottom: 0.3em;
    font-size: 1.5em;
    border-bottom: 1px solid #eee;
  }

  .markdown-body h3 {
    font-size: 1.25em;
  }

  .markdown-body h4 {
    font-size: 1em;
  }

  .markdown-body p {
    margin-bottom: 1em;
  }

  .markdown-body ul,
  .markdown-body ol {
    padding-left: 2em;
    margin-bottom: 1em;
  }

  .markdown-body li {
    margin-bottom: 0.5em;
  }

  .markdown-body code {
    padding: 0.2em 0.4em;
    font-family: SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 0.9em;
    background-color: #f6f8fa;
    border-radius: 3px;
  }

  .markdown-body pre {
    padding: 1em;
    margin-bottom: 1em;
    overflow: auto;
    background-color: #f6f8fa;
    border-radius: 3px;
  }

  .markdown-body pre code {
    padding: 0;
    background-color: transparent;
  }

  .markdown-body blockquote {
    padding: 0 1em;
    margin-bottom: 1em;
    color: #6a737d;
    border-left: 0.25em solid #dfe2e5;
  }

  .markdown-body img {
    max-width: 100%;
    height: auto;
  }

  .markdown-body table {
    width: 100%;
    margin-bottom: 1em;
    border-collapse: collapse;
  }

  .markdown-body table th,
  .markdown-body table td {
    padding: 6px 13px;
    border: 1px solid #dfe2e5;
  }

  .markdown-body table th {
    font-weight: 600;
    background-color: #f6f8fa;
  }

  .markdown-body hr {
    height: 0.25em;
    padding: 0;
    margin: 24px 0;
    background-color: #e1e4e8;
    border: 0;
  }
</style>
