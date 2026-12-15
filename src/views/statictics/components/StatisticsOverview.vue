<template>
  <div class="statistics-overview">
    <div class="overview-card">
      <div class="card-header">
        <div class="header-title">
          <el-icon class="header-icon">
            <DataBoard />
          </el-icon>
          服务概览统计
        </div>
        <el-button type="primary" size="small" @click="$emit('refresh')" class="refresh-button">
          <el-icon>
            <Refresh />
          </el-icon>
          刷新
        </el-button>
      </div>

      <div class="stats-grid">
        <!-- 服务状态统计 -->
        <div class="stats-section">
          <h4 class="section-title">
            <el-icon><Monitor /></el-icon>
            服务状态
          </h4>
          <div class="stats-row">
            <div class="stats-card total">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><Promotion /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.total_services }}</div>
                  <div class="card-label">服务总数</div>
                </div>
              </div>
            </div>

            <div class="stats-card running">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><VideoPlay /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.running_services }}</div>
                  <div class="card-label">运行中</div>
                </div>
              </div>
            </div>

            <div class="stats-card stopped">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><VideoPause /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.stopped_services }}</div>
                  <div class="card-label">已停止</div>
                </div>
              </div>
            </div>

            <div class="stats-card error">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><Warning /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.error_services }}</div>
                  <div class="card-label">异常</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 模板统计 -->
        <div class="stats-section">
          <h4 class="section-title">
            <el-icon><Document /></el-icon>
            模板统计
          </h4>
          <div class="stats-row">
            <div class="stats-card template-groups">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><Folder /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.total_template_groups }}</div>
                  <div class="card-label">模板组总数</div>
                  <div class="card-today">
                    今日新增: +{{ serviceStats.today_new_template_groups }}
                  </div>
                </div>
              </div>
            </div>

            <div class="stats-card templates">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><DocumentCopy /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ serviceStats.total_templates }}</div>
                  <div class="card-label">模板总数</div>
                  <div class="card-today"> 今日新增: +{{ serviceStats.today_new_templates }} </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 调用统计 -->
        <div class="stats-section">
          <h4 class="section-title">
            <el-icon><DataAnalysis /></el-icon>
            调用统计
          </h4>
          <div class="stats-row">
            <div class="stats-card service-calls">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><Connection /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ formatNumber(serviceStats.total_service_calls) }}</div>
                  <div class="card-label">服务调用总数</div>
                  <div class="card-today">
                    今日新增: +{{ formatNumber(serviceStats.today_new_service_calls) }}
                  </div>
                </div>
              </div>
            </div>

            <div class="stats-card tools-calls">
              <div class="card-content">
                <div class="card-icon">
                  <el-icon><Tools /></el-icon>
                </div>
                <div class="card-info">
                  <div class="card-value">{{ formatNumber(serviceStats.total_tools_calls) }}</div>
                  <div class="card-label">工具调用总数</div>
                  <div class="card-today">
                    今日新增: +{{ formatNumber(serviceStats.today_new_tools_calls) }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import {
    DataBoard,
    Refresh,
    Monitor,
    Promotion,
    VideoPlay,
    VideoPause,
    Warning,
    Document,
    Folder,
    DocumentCopy,
    DataAnalysis,
    Connection,
    Tools
  } from '@element-plus/icons-vue'

  // 接收统计数据
  defineProps({
    serviceStats: {
      type: Object,
      default: () => ({
        total_services: 0,
        running_services: 0,
        stopped_services: 0,
        error_services: 0,
        total_template_groups: 0,
        today_new_template_groups: 0,
        total_templates: 0,
        today_new_templates: 0,
        total_service_calls: 0,
        today_new_service_calls: 0,
        total_tools_calls: 0,
        today_new_tools_calls: 0
      })
    }
  })

  // 定义事件
  defineEmits(['refresh'])

  // 格式化数字（大数字使用K、M等单位）
  const formatNumber = (num) => {
    if (!num) return '0'
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M'
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K'
    }
    return num.toString()
  }
</script>

<style scoped>
  .statistics-overview {
    margin-bottom: 32px;
  }

  .overview-card {
    overflow: hidden;
    background: rgb(255 255 255 / 95%);
    backdrop-filter: blur(10px);
    border: 1px solid rgb(255 255 255 / 20%);
    border-radius: 20px;
    box-shadow: 0 8px 32px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  .overview-card:hover {
    box-shadow: 0 12px 40px rgb(0 0 0 / 12%);
    transform: translateY(-2px);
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

  .stats-grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 24px;
  }

  .stats-section {
    padding: 20px;
    background: rgb(248 250 252 / 50%);
    border: 1px solid rgb(21 101 192 / 8%);
    border-radius: 16px;
  }

  .section-title {
    display: flex;
    gap: 8px;
    align-items: center;
    margin: 0 0 16px;
    font-size: 16px;
    font-weight: 600;
    color: #1565c0;
  }

  .stats-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
  }

  .stats-card {
    position: relative;
    padding: 12px 18px;
    overflow: hidden;
    color: var(--el-text-color-primary);
    background: var(--el-fill-color-blank);
    border: 1px solid var(--el-border-color-lighter);
    border-left: 4px solid var(--el-color-primary);
    border-radius: 8px;
    box-shadow: 0 4px 20px rgb(0 0 0 / 10%);
    transition: all 0.3s ease;
  }

  .stats-card:hover {
    box-shadow: 0 8px 25px rgb(0 0 0 / 15%);
    transform: translateY(-2px);
  }

  .card-content {
    position: relative;
    z-index: 2;
    display: flex !important;
    flex-direction: row !important;
    gap: 12px;
    align-items: center;
  }

  .card-icon {
    display: flex;
    flex: 0 0 38px;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    font-size: 20px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 50%;
  }

  .card-info {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 12px;
    align-items: baseline;
    justify-content: space-between;
  }

  .card-value {
    order: 2;
    margin-bottom: 0;
    font-size: 26px;
    font-weight: 700;
    line-height: 1;
  }

  .card-label {
    order: 1;
    font-size: 14px;
    font-weight: 500;
    color: var(--el-text-color-secondary);
  }

  .card-today {
    flex-basis: 100%;
    order: 3;
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  /* 服务状态卡片 */
  .stats-card.total {
    border-left-color: var(--el-color-primary);
  }

  .stats-card.running {
    border-left-color: var(--el-color-success);
  }

  .stats-card.stopped {
    border-left-color: var(--el-color-info);
  }

  .stats-card.error {
    border-left-color: var(--el-color-danger);
  }

  /* 模板卡片 */
  .stats-card.template-groups {
    border-left-color: var(--el-color-primary);
  }

  .stats-card.templates {
    border-left-color: var(--el-color-success);
  }

  /* 调用卡片 */
  .stats-card.service-calls {
    border-left-color: var(--el-color-primary);
  }

  .stats-card.tools-calls {
    border-left-color: var(--el-color-info);
  }

  /* 响应式设计 */
  @media (width <= 768px) {
    .stats-row {
      grid-template-columns: 1fr;
    }

    .card-header {
      flex-direction: column;
      gap: 12px;
      align-items: stretch;
      padding: 16px;
    }

    .stats-grid {
      padding: 16px;
    }
  }
</style>
