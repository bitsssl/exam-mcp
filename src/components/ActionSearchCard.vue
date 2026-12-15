<template>
  <el-card shadow="never" class="mb-2 action-search-card">
    <div class="action-search-container">
      <!-- 左侧搜索表单 -->
      <div class="search-form">
        <slot name="search">
          <!-- 默认搜索表单插槽 -->
        </slot>
      </div>

      <!-- 右侧操作按钮 -->
      <div class="action-buttons">
        <slot name="actions">
          <!-- 默认操作按钮插槽 -->
        </slot>
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
  // 组件逻辑
</script>

<style scoped>
  .action-search-container {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: center;
    justify-content: space-between;
  }

  .search-form {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .action-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  /* 由 flex gap 统一控制间距，去掉 Element Plus 相邻按钮的默认外边距 */
  .action-buttons :deep(.el-button + .el-button) {
    margin-left: 0;
  }
</style>
