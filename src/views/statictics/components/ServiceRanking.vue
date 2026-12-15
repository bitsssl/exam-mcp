<template>
  <div class="service-ranking">
    <div class="ranking-card">
      <div class="card-header">
        <div class="header-title">
          <el-icon class="header-icon">
            <Monitor />
          </el-icon>
          服务调用排名
        </div>
        <el-button type="primary" size="small" @click="$emit('refresh')" class="refresh-button">
          <el-icon>
            <Refresh />
          </el-icon>
        </el-button>
      </div>

      <div class="table-container">
        <el-table
          :data="serviceRankings"
          stripe
          style="width: 100%"
          v-loading="loading"
          class="ranking-table"
          :header-cell-style="{ background: '#f8fafc', color: '#4a5568', fontWeight: '600' }"
        >
          <el-table-column label="排名" width="60" align="center">
            <template #default="scope">
              <div class="ranking-badge" :class="getRankingClass(scope.$index)">
                {{ (currentPage - 1) * pageSize + scope.$index + 1 }}
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="service_name" label="服务名称" min-width="120">
            <template #default="scope">
              <div class="service-info">
                <el-text truncated class="service-name">{{ scope.row.service_name }}</el-text>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="module_name" label="所属模块" width="120">
            <template #default="scope">
              <el-tag size="small" type="primary" effect="light" class="module-tag">
                {{ scope.row.module_name }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="call_count" label="调用次数" width="100" align="center">
            <template #default="scope">
              <el-tag size="small" type="warning" effect="light" class="count-tag">
                {{ scope.row.call_count }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="成功率" width="100" align="center">
            <template #default="scope">
              <div class="success-rate">
                <el-progress
                  :percentage="calculateServiceSuccessRate(scope.row)"
                  :status="getServiceSuccessRateStatus(scope.row)"
                  :stroke-width="6"
                  :show-text="false"
                />
                <span class="rate-text">{{ calculateServiceSuccessRate(scope.row) }}%</span>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div class="pagination-section">
        <el-config-provider :locale="zhCn">
          <el-pagination
            size="small"
            :current-page="currentPage"
            :page-size="pageSize"
            :page-sizes="[5, 10, 15, 20]"
            :background="true"
            layout="total, sizes, prev, pager, next, jumper"
            :total="totalItems"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
        </el-config-provider>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { Monitor, Refresh } from '@element-plus/icons-vue'
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import { getRankingClass } from '@/utils/table'

  // 定义Props
  defineProps({
    serviceRankings: {
      type: Array,
      default: () => []
    },
    loading: {
      type: Boolean,
      default: false
    },
    currentPage: {
      type: Number,
      default: 1
    },
    pageSize: {
      type: Number,
      default: 5
    },
    totalItems: {
      type: Number,
      default: 0
    }
  })

  // 定义事件
  const emit = defineEmits(['refresh', 'size-change', 'page-change'])

  // 计算服务调用成功率
  const calculateServiceSuccessRate = (service) => {
    if (service.call_count === 0) return 0
    return Math.round((service.success_count / service.call_count) * 100)
  }

  // 获取服务成功率状态
  const getServiceSuccessRateStatus = (service) => {
    const rate = calculateServiceSuccessRate(service)
    if (rate >= 90) return 'success'
    if (rate >= 70) return 'warning'
    return 'exception'
  }

  // 分页处理
  const handleSizeChange = (size) => {
    emit('size-change', size)
  }

  const handlePageChange = (page) => {
    emit('page-change', page)
  }
</script>

<style scoped>
  .service-ranking {
    height: 100%;
  }

  .ranking-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background: rgb(255 255 255 / 95%);
    backdrop-filter: blur(10px);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 20px;
    box-shadow: 0 8px 32px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  .ranking-card:hover {
    box-shadow: 0 12px 40px rgb(0 0 0 / 12%);
    transform: translateY(-4px);
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24px 24px 16px;
    background: linear-gradient(135deg, rgb(33 150 243 / 5%) 0%, rgb(25 118 210 / 5%) 100%);
    border-bottom: 1px solid rgb(21 101 192 / 10%);
  }

  .header-title {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 18px;
    font-weight: 700;
    color: #1565c0;
  }

  .header-icon {
    font-size: 20px;
    color: #2196f3;
  }

  .refresh-button {
    background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
    border: none;
    border-radius: 8px;
    transition: all 0.2s ease;
  }

  .refresh-button:hover {
    background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
    transform: scale(1.05);
  }

  .table-container {
    flex: 1;
    max-height: 400px;
    overflow-y: auto;
  }

  .ranking-table {
    border-radius: 0;
  }

  .ranking-table :deep(.el-table__row:hover) {
    background-color: rgb(33 150 243 / 5%) !important;
  }

  .ranking-table :deep(.el-table__row--striped) {
    background-color: rgb(248 250 252 / 80%);
  }

  .service-info {
    display: flex;
    align-items: center;
  }

  .service-name {
    font-weight: 600;
    color: #1565c0;
  }

  .module-tag {
    font-weight: 500;
    color: #2e7d32;
    background: linear-gradient(135deg, #e8f5e8 0%, #c8e6c9 100%);
    border: 1px solid rgb(46 125 50 / 20%);
    border-radius: 12px;
  }

  .count-tag {
    font-weight: 600;
    color: #1565c0;
    background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
    border: 1px solid rgb(21 101 192 / 20%);
    border-radius: 12px;
  }

  .success-rate {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
  }

  .rate-text {
    font-size: 12px;
    font-weight: 600;
    color: #1565c0;
  }

  /* 响应式设计 */
  @media (width <= 768px) {
    .card-header {
      flex-direction: column;
      gap: 12px;
      align-items: stretch;
      padding: 16px;
    }
  }
</style>
