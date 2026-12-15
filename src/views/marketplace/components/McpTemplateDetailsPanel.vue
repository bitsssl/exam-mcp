<template>
  <div>
    <div v-if="moduleInfo.markdown_docs" class="markdown-content mb-6">
      <VueMarkdownRender :source="moduleInfo.markdown_docs" class="markdown-body" />
    </div>

    <el-empty v-else description="没有找到详细文档" />
  </div>
</template>

<script setup lang="ts">
  import { defineProps } from 'vue'
  import VueMarkdownRender from 'vue-markdown-render'
  import type { McpModuleInfo } from '../../../types/marketplace'

  defineProps<{
    moduleInfo: McpModuleInfo
  }>()
</script>

<script lang="ts">
  export default {
    name: 'ServiceDetailsPanel'
  }
</script>

<style scoped>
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
