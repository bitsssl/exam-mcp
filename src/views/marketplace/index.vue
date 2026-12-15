<template>
  <el-container class="marketplace-container">
    <!-- 左侧科目分类列表，增加宽度 -->
    <el-aside width="340px" class="pr-4">
      <el-card shadow="never" class="mb-4">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <el-icon class="mr-2">
                <Menu />
              </el-icon>
              <span class="text-lg font-semibold">科目分类</span>
            </div>
          </div>
        </template>

        <el-menu
          :default-active="selectedSubjectId"
          @select="handleSubjectSelect"
          class="border-0 category-menu"
        >
          <el-menu-item
            v-for="subject in visibleSubjects"
            :key="String(subject.subject_id)"
            :index="String(subject.subject_id)"
            class="category-item"
          >
            <span class="category-name">{{ subject.subject_name }}</span>
            <el-tag size="small" class="ml-auto">{{ subject.modules_count || 0 }}</el-tag>
          </el-menu-item>
        </el-menu>
      </el-card>
    </el-aside>

    <!-- 右侧内容 -->
    <el-main class="p-4">
      <div class="publish-page-heading">
        <h1>MCP广场</h1>
        <p>浏览平台已有的 MCP 服务模板，按科目查找并查看服务详情。</p>
      </div>
      <!-- 操作和搜索区域 -->
      <ActionSearchCard>
        <template #search>
          <el-input
            v-model="searchForm.name"
            placeholder="搜索模板名称"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            style="width: 200px"
            class="search-input"
          >
            <template #prefix>
              <el-icon>
                <Search />
              </el-icon>
            </template>
          </el-input>

          <el-select
            v-model="searchForm.user_id"
            placeholder="选择创建者"
            clearable
            @clear="handleSearch"
            @change="handleSearch"
            style="width: 180px"
            filterable
            class="creator-select"
          >
            <el-option v-for="user in users" :key="user.id" :label="user.username" :value="user.id">
              <span class="option-text">{{ user.username }}</span>
              <el-tag v-if="user.is_admin" size="small" type="warning" class="ml-2">管理员</el-tag>
            </el-option>
          </el-select>

          <el-select
            v-model="searchForm.year"
            placeholder="选择年份"
            clearable
            @clear="handleSearch"
            @change="handleSearch"
            style="width: 120px"
            class="year-select"
          >
            <el-option v-for="y in yearOptions" :key="y" :label="`${y}年`" :value="y" />
          </el-select>
        </template>

        <template #actions>
          <el-button type="primary" @click="handleSearch" :loading="loading">
            <el-icon>
              <Search />
            </el-icon>
            搜索
          </el-button>

          <el-button @click="handleResetSearch">
            <el-icon>
              <Refresh />
            </el-icon>
            重置
          </el-button>
          <el-button type="primary" @click="showCreateDialog">
            <el-icon>
              <Plus />
            </el-icon>
            新建MCP模板
          </el-button>
        </template>
      </ActionSearchCard>

      <!-- 一行三列的卡片网格 -->
      <div class="module-grid">
        <div v-for="module in modules" :key="module.id" class="module-item">
          <div
            class="module-card"
            :class="{ 'module-running': hasRunningService(module.id) }"
            @click="goToModuleDetail(module.id)"
          >
            <div class="module-card-header">
              <div class="status-section">
                <div class="status-indicator" :class="moduleStatusClass(module.id)">
                  <span class="status-dot"></span>
                  <span class="status-text">{{ moduleStatusText(module.id) }}</span>
                </div>
                <el-tag
                  size="small"
                  effect="light"
                  class="header-tag"
                  :type="module.is_public ? 'success' : 'info'"
                >
                  {{ module.is_public ? '公开' : '私有' }}
                </el-tag>
                <el-tag
                  v-if="module.subject_name"
                  size="small"
                  type="warning"
                  effect="light"
                  class="header-tag"
                >
                  {{ module.subject_name }}
                </el-tag>
              </div>
              <div class="action-section">
                <el-dropdown trigger="click" @click.stop>
                  <el-button circle size="small" class="more-btn" @click.stop>
                    <el-icon>
                      <MoreFilled />
                    </el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item @click.stop="goToModuleDetail(module.id)">
                        <el-icon>
                          <View />
                        </el-icon>
                        查看详情
                      </el-dropdown-item>
                      <el-dropdown-item @click.stop="handleCloneModule(module)">
                        <el-icon>
                          <CopyDocument />
                        </el-icon>
                        复制
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>

            <div class="module-card-content">
              <div class="service-info">
                <div class="service-name-row">
                  <el-avatar
                    v-if="module.icon"
                    :src="module.icon"
                    :size="28"
                    class="module-avatar"
                  />
                  <h3 class="service-name">{{ module.name }}</h3>
                </div>
              </div>

              <div class="service-meta">
                <div class="meta-row">
                  <div class="meta-item">
                    <span class="meta-label">创建者</span>
                    <span class="meta-value">{{ module.username || '未知' }}</span>
                  </div>
                  <div class="meta-item">
                    <span class="meta-label">更新时间</span>
                    <span class="meta-value">{{ formatDate(module.updated_at) }}</span>
                  </div>
                </div>
              </div>

              <div class="instance-section" @click.stop>
                <div class="instance-label"
                  >服务状态（{{ (servicesByModule[module.id] || []).length }}）</div
                >
                <div class="instance-container">
                  <template
                    v-if="servicesByModule[module.id] && servicesByModule[module.id].length"
                  >
                    <el-tooltip
                      v-for="svc in servicesByModule[module.id]"
                      :key="svc.service_uuid"
                      :content="svc.sse_url || '未注册端点地址'"
                      placement="top"
                      :show-after="400"
                    >
                      <span
                        class="instance-chip"
                        :class="
                          svc.status === 'running'
                            ? 'chip-running'
                            : svc.status === 'error'
                              ? 'chip-error'
                              : 'chip-idle'
                        "
                      >
                        <span class="chip-dot"></span>
                        {{ getServiceStatusText(svc.status) }}
                      </span>
                    </el-tooltip>
                  </template>
                  <span v-else class="instance-empty">暂未发布服务实例</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="modules.length === 0 && !loading" class="text-center py-10">
        <el-empty description="暂无MCP模块" />
        <el-button type="primary" @click="loadModules" class="mt-4">刷新</el-button>
      </div>

      <div v-if="loading" class="loading-container">
        <div class="module-grid">
          <div v-for="i in 6" :key="i" class="module-item">
            <el-skeleton class="p-4" :rows="3" animated />
          </div>
        </div>
      </div>

      <!-- 分页组件 -->
      <div v-if="!loading && modules.length > 0" class="pagination-container">
        <el-config-provider :locale="zhCn">
          <el-pagination
            :current-page="currentPage"
            :page-size="pageSize"
            :page-sizes="[12, 24, 36, 48]"
            :background="true"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
            class="pagination"
          />
        </el-config-provider>
      </div>
    </el-main>

    <!-- 创建MCP服务对话框 -->
    <el-dialog
      v-model="createDialogVisible"
      title="创建MCP服务"
      width="72%"
      :destroy-on-close="true"
    >
      <McpServiceForm
        v-model="createForm"
        :subjects="subjects"
        :isSubmitting="submitting"
        ref="createFormRef"
      >
        <template #actions>
          <el-button @click="createDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitCreateForm" :loading="submitting">创建</el-button>
        </template>
      </McpServiceForm>
    </el-dialog>

    <!-- 复制MCP服务对话框 -->
    <el-dialog
      v-model="cloneDialogVisible"
      title="复制MCP服务"
      width="72%"
      :destroy-on-close="true"
    >
      <McpServiceForm
        v-model="cloneForm"
        :subjects="subjects"
        :isSubmitting="submitting"
        ref="cloneFormRef"
      >
        <template #actions>
          <el-button @click="cloneDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitCloneForm" :loading="submitting">复制</el-button>
        </template>
      </McpServiceForm>
    </el-dialog>
  </el-container>
</template>

<script setup lang="ts">
  import { ref, onMounted, onActivated, computed, nextTick } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElNotification, ElMessageBox } from 'element-plus'
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import {
    Menu,
    Plus,
    MoreFilled,
    View,
    CopyDocument,
    Search,
    Refresh
  } from '@element-plus/icons-vue'
  import {
    pageModules,
    listMarketplaceSubjects,
    createModule,
    cloneModule
  } from '../../api/marketplace'
  import { getAllUsers } from '../../api/platform-auth'
  import { listServices } from '../../api/mcp'
  import type {
    McpModuleInfo,
    MarketplaceSubjectItem,
    McpServiceInfo
  } from '../../types/marketplace'
  import { defineAsyncComponent } from 'vue'
  import { Page } from '@/types/page'
  import { useUserStore } from '@/store/modules/user'

  const router = useRouter()
  const userStore = useUserStore()
  const modules = ref<McpModuleInfo[]>([])
  const subjects = ref<MarketplaceSubjectItem[]>([])
  // 模块 id → 已发布服务实例，用于在卡片上聚合展示
  const servicesByModule = ref<Record<number, McpServiceInfo[]>>({})
  const loading = ref(true)
  const selectedSubjectId = ref<string>('')

  const queryPage = ref<Page>({
    paging: {
      page: 1,
      size: 12
    },
    condition: {
      subject_id: null,
      name: null,
      user_id: null,
      year: null
    }
  })

  // 分页相关状态
  const currentPage = ref(1)
  const pageSize = ref(12)
  const total = ref(0)

  // 创建服务相关
  const createDialogVisible = ref(false)
  const submitting = ref(false)
  const createFormRef = ref<any>()
  const createForm = ref<{
    name: string
    description: string
    module_path: string
    author: string
    version: string
    tags: string[]
    subject_id: number | null
    code: string
    is_public: boolean
    markdown_docs?: string
    config_schema?: string
    llm_model?: string
    llm_api_key?: string
  }>({
    name: '',
    description: '',
    module_path: '',
    author: '',
    version: '1.0.0',
    tags: [] as string[],
    subject_id: null,
    code: '',
    is_public: true,
    markdown_docs: '',
    config_schema: '',
    llm_model: 'qwen-plus',
    llm_api_key: ''
  })

  // 复制服务相关
  const cloneDialogVisible = ref(false)
  const cloneFormRef = ref<any>()
  const cloneForm = ref<{
    name: string
    description: string
    version: string
    tags: string[]
    subject_id: number | null
    is_public: boolean
    source_module_id: number | null
    code: string
    llm_model?: string
    llm_api_key?: string
  }>({
    name: '',
    description: '',
    version: '1.0.0',
    tags: [] as string[],
    subject_id: null,
    is_public: true,
    source_module_id: null,
    code: '',
    llm_model: 'qwen-plus',
    llm_api_key: ''
  })

  // 当前用户信息
  const currentUser = ref<{
    user_id: number | null
    username: string
    is_admin: boolean
  }>({
    user_id: null,
    username: '',
    is_admin: false
  })

  // 加载用户信息
  const loadUserInfo = () => {
    const userInfo = userStore.info
    currentUser.value = {
      user_id: Number(userInfo.userId) || null,
      username: userInfo.userName || '',
      is_admin: Boolean(
        userInfo.isAdmin ||
          userInfo.roles?.includes('R_ADMIN') ||
          userInfo.roles?.includes('R_SUPER')
      )
    }
  }

  // 显示创建对话框
  function showCreateDialog() {
    // 检查用户是否登录
    if (!currentUser.value.user_id) {
      ElMessageBox.alert('您需要登录后才能创建MCP服务。', '请先登录', { type: 'warning' })
      return
    }

    // 重置表单数据
    createForm.value = {
      name: '',
      description: '',
      module_path: '',
      author: '',
      version: '1.0.0',
      tags: [] as string[],
      subject_id: null,
      code: '',
      is_public: true,
      markdown_docs: '',
      config_schema: '',
      llm_model: 'qwen-plus',
      llm_api_key: ''
    }
    nextTick(() => {
      createDialogVisible.value = true
    })
  }

  // 提交创建表单
  async function submitCreateForm() {
    submitting.value = true
    try {
      // 处理tags，转换为字符串
      const tagsStr = Array.isArray(createForm.value.tags) ? createForm.value.tags.join(',') : ''

      // 构建模块数据
      const moduleData: Partial<McpModuleInfo> = {
        name: createForm.value.name,
        description: createForm.value.description,
        module_path: createForm.value.module_path,
        author: createForm.value.author,
        version: createForm.value.version,
        tags: tagsStr, // 使用转换后的字符串
        subject_id: createForm.value.subject_id || undefined,
        code: createForm.value.code,
        is_public: createForm.value.is_public,
        is_hosted: true,
        user_id: currentUser.value.user_id || undefined, // 添加创建者ID
        markdown_docs: createForm.value.markdown_docs,
        config_schema: createForm.value.config_schema
          ? JSON.parse(createForm.value.config_schema)
          : undefined
      }

      const response = await createModule(moduleData)

      if (response && response.code === 0) {
        ElNotification({
          title: '成功',
          message: 'MCP服务创建成功',
          type: 'success'
        })
        createDialogVisible.value = false
        // 重新加载模块列表
        loadModules()
      } else {
        ElNotification({
          title: '错误',
          message: response?.message || '创建MCP服务失败',
          type: 'error'
        })
      }
    } catch (error) {
      console.error('创建MCP服务失败:', error)
      ElNotification({
        title: '错误',
        message: '创建MCP服务失败',
        type: 'error'
      })
    } finally {
      submitting.value = false
    }
  }

  // 加载模块列表
  async function loadModules() {
    loading.value = true
    try {
      const response = await pageModules(queryPage.value)
      // 处理API响应格式
      if (response && response.data) {
        modules.value = response.data.items || []
        total.value = response.data.total || 0
        currentPage.value = response.data.page || 1
        pageSize.value = response.data.size || 12
      } else {
        modules.value = []
        total.value = 0
      }
    } catch (error) {
      console.error('加载模块失败', error)
      ElNotification({
        title: '错误',
        message: '加载MCP模块列表失败',
        type: 'error'
      })
    } finally {
      loading.value = false
    }
  }

  // 科目全部列出（暂无模块的科目也显示）；"未分类"仅在确有未绑定模块时显示
  const visibleSubjects = computed(() =>
    subjects.value.filter((s) => s.subject_id !== 'none' || Number(s.modules_count || 0) > 0)
  )

  // 服务实例状态文案
  function getServiceStatusText(status: string) {
    const map: Record<string, string> = {
      running: '运行中',
      stopped: '已停止',
      error: '异常',
      starting: '启动中',
      stopping: '停止中'
    }
    return map[status] || status || '未知'
  }

  // 加载全部服务实例，按 module_id 聚合成 模块 → 服务列表
  async function loadServices() {
    try {
      const response = await listServices()
      const list: McpServiceInfo[] = (response && (response as any).data) || []
      const map: Record<number, McpServiceInfo[]> = {}
      list.forEach((svc) => {
        const mid = Number(svc.module_id)
        if (!mid) return
        if (!map[mid]) map[mid] = []
        map[mid].push(svc)
      })
      servicesByModule.value = map
    } catch (error) {
      console.error('加载服务实例失败', error)
    }
  }

  // 处理分页大小变化
  function handleSizeChange(newSize: number) {
    queryPage.value.paging.size = newSize
    queryPage.value.paging.page = 1
    loadModules()
  }

  // 处理当前页变化
  function handleCurrentChange(newPage: number) {
    queryPage.value.paging.page = newPage
    loadModules()
  }

  // 加载科目分类列表
  async function loadSubjects() {
    try {
      const response = await listMarketplaceSubjects()
      // 处理API响应格式
      if (response && response.data) {
        subjects.value = response.data
      } else {
        subjects.value = []
      }
    } catch (error) {
      console.error('加载科目列表失败', error)
      ElNotification({
        title: '错误',
        message: '加载科目分类列表失败',
        type: 'error'
      })
    }
  }

  // 默认选中侧边栏第一个条目（无科目时不过滤，展示全部模块兜底）
  function selectDefaultSubject() {
    const first = visibleSubjects.value[0]
    if (!first) {
      selectedSubjectId.value = ''
      queryPage.value.condition.subject_id = null
      return
    }
    selectedSubjectId.value = String(first.subject_id)
    queryPage.value.condition.subject_id = first.subject_id
  }

  // 处理科目选择（"none" = 通用评分服务）
  function handleSubjectSelect(subjectId: string) {
    selectedSubjectId.value = subjectId
    queryPage.value.condition.subject_id = subjectId
    // 重置到第一页，但保持搜索条件
    queryPage.value.paging.page = 1
    loadModules()
  }

  // 模块下是否有运行中的服务实例
  function hasRunningService(moduleId: number) {
    return (servicesByModule.value[moduleId] || []).some((svc) => svc.status === 'running')
  }

  // 模块整体运行状态（用于卡片顶部状态标签）
  function moduleStatusClass(moduleId: number) {
    const list = servicesByModule.value[moduleId] || []
    if (!list.length) return 'status-unknown'
    if (list.some((svc) => svc.status === 'running')) return 'status-running'
    if (list.some((svc) => svc.status === 'error')) return 'status-error'
    return 'status-stopped'
  }

  function moduleStatusText(moduleId: number) {
    const list = servicesByModule.value[moduleId] || []
    if (!list.length) return '未发布'
    if (list.some((svc) => svc.status === 'running')) return '运行中'
    if (list.some((svc) => svc.status === 'error')) return '异常'
    return '已停止'
  }

  // 跳转到模块详情页
  function goToModuleDetail(moduleId: number) {
    router.push(`/marketplace/${moduleId}`)
  }

  // 格式化日期
  function formatDate(dateStr: string | undefined): string {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return date.toLocaleString()
  }

  // 处理复制模块
  function handleCloneModule(module: McpModuleInfo) {
    // 检查用户是否登录
    if (!currentUser.value.user_id) {
      ElMessageBox.alert('您需要登录后才能复制MCP服务。', '请先登录', { type: 'warning' })
      return
    }

    // 阻止事件冒泡，避免触发卡片点击事件
    event?.stopPropagation()

    // 处理标签，确保类型正确
    let tagArray: string[] = []
    if (module.tags) {
      tagArray = typeof module.tags === 'string' ? module.tags.split(',') : module.tags
    }

    // 设置复制表单的初始数据
    cloneForm.value = {
      name: `${module.name}_copy`,
      description: module.description || '',
      version: module.version || '1.0.0',
      tags: tagArray,
      subject_id: module.subject_id || null,
      is_public: module.is_public !== undefined ? module.is_public : true,
      source_module_id: module.id,
      code: module.code || ''
    }

    nextTick(() => {
      cloneDialogVisible.value = true
    })
  }

  // 提交复制表单
  async function submitCloneForm() {
    submitting.value = true
    try {
      if (!cloneForm.value.source_module_id) {
        throw new Error('源服务ID不能为空')
      }

      // 处理tags，转换为字符串
      const tagsStr = Array.isArray(cloneForm.value.tags) ? cloneForm.value.tags.join(',') : ''

      // 构建模块数据
      const moduleData: Partial<McpModuleInfo> = {
        name: cloneForm.value.name,
        description: cloneForm.value.description,
        version: cloneForm.value.version,
        tags: tagsStr,
        subject_id: cloneForm.value.subject_id || undefined,
        is_public: cloneForm.value.is_public,
        user_id: currentUser.value.user_id || undefined // 添加创建者ID
      }

      const response = await cloneModule(cloneForm.value.source_module_id, moduleData)

      if (response && response.code === 0) {
        ElNotification({
          title: '成功',
          message: 'MCP服务复制成功',
          type: 'success'
        })
        cloneDialogVisible.value = false
        // 重新加载模块列表
        loadModules()
      } else {
        ElNotification({
          title: '错误',
          message: response?.message || '复制MCP服务失败',
          type: 'error'
        })
      }
    } catch (error) {
      console.error('复制MCP服务失败:', error)
      ElNotification({
        title: '错误',
        message: '复制MCP服务失败',
        type: 'error'
      })
    } finally {
      submitting.value = false
    }
  }

  // 页面加载时获取科目列表和模块列表
  onMounted(async () => {
    // 加载用户信息
    loadUserInfo()

    try {
      // 先加载科目并默认选中第一个条目，再按该科目加载模块列表
      await loadSubjects()
      selectDefaultSubject()
      await Promise.all([loadModules(), loadUsers(), loadServices()])
    } catch (error) {
      console.error('页面初始化失败:', error)
      // 如果是401错误，说明token已失效，这里不需要额外处理，
      // 因为axios拦截器已经处理了401错误的情况
    }
  })

  // 路由 keepAlive 缓存了本页：从详情页绑定科目返回时重新拉取，
  // 避免侧边栏计数停留在旧值。首次激活紧跟 onMounted，跳过防重复加载。
  let firstActivation = true
  onActivated(() => {
    if (firstActivation) {
      firstActivation = false
      return
    }
    loadSubjects()
    loadModules()
    loadServices()
  })

  const McpServiceForm = defineAsyncComponent(() => import('./components/McpTemplateForm.vue'))
  const ActionSearchCard = defineAsyncComponent(() => import('@/components/ActionSearchCard.vue'))

  // 搜索相关
  const searchForm = ref<{
    name: string
    user_id: number | null
    year: number | null
  }>({
    name: '',
    user_id: null,
    year: null
  })

  // 年份下拉选项（近 4 年）
  const yearOptions = Array.from({ length: 4 }, (_, i) => new Date().getFullYear() - i)

  // 用户数据用于创建者下拉选择
  const users = ref<{ id: number; username: string; is_admin: boolean }[]>([])

  // 加载用户数据
  const loadUsers = async () => {
    try {
      const response = await getAllUsers()
      if (response && response.data) {
        users.value = response.data
      }
    } catch (error: any) {
      // 非管理员可能没有权限查看用户列表，这是正常的
      console.log('获取用户列表失败（可能无权限）', error.message)
    }
  }

  // 处理搜索
  function handleSearch() {
    // 更新查询条件
    queryPage.value.condition.name = searchForm.value.name.trim() || null
    queryPage.value.condition.user_id = searchForm.value.user_id || null
    queryPage.value.condition.year = searchForm.value.year || null
    // 重置到第一页
    queryPage.value.paging.page = 1
    // 执行搜索
    loadModules()
  }

  // 重置搜索
  function handleResetSearch() {
    // 重置搜索表单
    searchForm.value = {
      name: '',
      user_id: null,
      year: null
    }
    // 清空查询条件
    queryPage.value.condition.name = null
    queryPage.value.condition.user_id = null
    queryPage.value.condition.year = null
    // 重置到第一页
    queryPage.value.paging.page = 1
    // 重新加载数据
    loadModules()
  }
</script>

<style scoped>
  .marketplace-container {
    height: calc(100vh - 80px);
    background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
  }

  .el-aside {
    padding-top: 16px;
    background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
    border-radius: 0 16px 16px 0;
    box-shadow: 2px 0 12px rgb(0 0 0 / 5%);
  }

  .el-card {
    position: relative;
    overflow: hidden;
    background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
    border: none;
    border-radius: 16px !important;
    box-shadow: 0 8px 24px rgb(0 0 0 / 8%);
  }

  .el-card::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 4px;
    content: '';
    background: linear-gradient(90deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    border-radius: 16px 16px 0 0;
  }

  /* 移除左侧卡片悬浮效果 */
  .el-aside .el-card:hover {
    box-shadow: 0 8px 24px rgb(0 0 0 / 8%) !important;
    transform: none;
  }

  /* 分类卡片头部样式 */
  :deep(.el-card__header) {
    padding: 20px;
    margin-top: 4px;
    color: white;
    background: linear-gradient(135deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    border-bottom: none;
  }

  :deep(.el-card__header .text-lg) {
    font-weight: 600;
    color: white !important;
    text-shadow: 0 1px 2px rgb(0 0 0 / 10%);
  }

  :deep(.el-card__header .el-icon) {
    color: white !important;
  }

  :deep(.el-card__header .el-button) {
    color: white !important;
    background: rgb(255 255 255 / 20%) !important;
    backdrop-filter: blur(10px);
    border: 1px solid rgb(255 255 255 / 30%) !important;
  }

  :deep(.el-card__header .el-button:hover) {
    background: rgb(255 255 255 / 30%) !important;
    transform: translateY(-1px);
  }

  .category-menu {
    max-height: calc(100vh - 150px);
    padding: 8px;
    overflow-y: auto;
    background: transparent;
    border-radius: 12px;
  }

  .category-item {
    display: flex;
    align-items: center;
    margin-bottom: 6px;
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .el-menu-item {
    margin: 4px 0;
    font-weight: 500;
    color: #4a5568;
    background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgb(0 0 0 / 5%);
    transition: all 0.3s ease;
  }

  .el-menu-item:hover {
    color: white;
    background: linear-gradient(135deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    box-shadow: 0 4px 12px rgb(79 142 247 / 30%);
    transform: translateX(4px);
  }

  .el-menu-item.is-active {
    color: white !important;
    background: linear-gradient(135deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%) !important;
    box-shadow: 0 4px 12px rgb(79 142 247 / 30%);
  }

  .el-menu-item.is-active .el-tag {
    color: white !important;
    background: rgb(255 255 255 / 20%) !important;
    border: 1px solid rgb(255 255 255 / 30%);
  }

  .el-menu-item:hover .el-tag {
    color: white !important;
    background: rgb(255 255 255 / 20%) !important;
    border: 1px solid rgb(255 255 255 / 30%);
  }

  .category-name {
    flex: 1;
    min-width: 0;
    margin-right: 8px;
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: all 0.3s ease;
  }

  .category-more {
    flex-shrink: 0;
    margin-left: 6px;
  }

  /* 分类图标样式 */
  .el-menu-item .el-icon {
    margin-right: 8px;
    font-size: 16px;
    transition: all 0.3s ease;
  }

  .el-menu-item:hover .el-icon,
  .el-menu-item.is-active .el-icon {
    color: white;
    transform: scale(1.1);
  }

  /* 分类数量标签样式 */
  .el-menu-item .el-tag {
    padding: 2px 8px;
    font-size: 12px;
    font-weight: 500;
    border-radius: 10px;
    transition: all 0.3s ease;
  }

  /* 下拉菜单样式 */
  .el-dropdown {
    margin-left: 4px;
  }

  .el-dropdown .el-icon {
    opacity: 0.6;
    transition: all 0.3s ease;
  }

  .el-menu-item:hover .el-dropdown .el-icon,
  .el-menu-item.is-active .el-dropdown .el-icon {
    color: white;
    opacity: 1;
  }

  .module-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    grid-auto-rows: 1fr;
    gap: 16px;
  }

  @media (width <= 1000px) {
    .module-grid {
      grid-template-columns: 1fr;
    }
  }

  /* 卡片样式对齐「已发布服务管理」页的服务卡片 */
  .module-card {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    cursor: pointer;
    background: rgb(255 255 255 / 98%);
    border: 1px solid rgb(25 118 210 / 10%);
    border-radius: 24px;
    box-shadow: 0 8px 32px rgb(25 118 210 / 12%);
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .module-card::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 3px;
    content: '';
    background: linear-gradient(90deg, #1976d2, #42a5f5, #64b5f6);
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  .module-card:hover {
    border-color: rgb(25 118 210 / 25%);
    box-shadow: 0 16px 40px rgb(25 118 210 / 18%);
    transform: translateY(-6px);
  }

  .module-card:hover::before {
    opacity: 1;
  }

  .module-running {
    background: linear-gradient(135deg, rgb(76 175 80 / 8%) 0%, rgb(255 255 255 / 98%) 100%);
    border-left: 4px solid #4caf50;
  }

  .module-running::before {
    background: linear-gradient(90deg, #4caf50, #66bb6a, #81c784);
    opacity: 1;
  }

  .module-card-header {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    justify-content: space-between;
    padding: 14px 18px 12px;
    background: linear-gradient(135deg, rgb(25 118 210 / 2%) 0%, transparent 100%);
    border-bottom: 1px solid rgb(25 118 210 / 8%);
  }

  .status-section {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    min-width: 0;
  }

  .status-indicator {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 6px 14px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.5px;
    border-radius: 24px;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .status-running {
    color: #2e7d32;
    background: linear-gradient(135deg, rgb(76 175 80 / 15%) 0%, rgb(76 175 80 / 5%) 100%);
    border: 1px solid rgb(76 175 80 / 30%);
  }

  .status-running .status-dot {
    background: #4caf50;
    box-shadow: 0 0 0 4px rgb(76 175 80 / 25%);
  }

  .status-stopped {
    color: #455a64;
    background: linear-gradient(135deg, rgb(96 125 139 / 15%) 0%, rgb(96 125 139 / 5%) 100%);
    border: 1px solid rgb(96 125 139 / 30%);
  }

  .status-stopped .status-dot {
    background: #607d8b;
  }

  .status-error {
    color: #c62828;
    background: linear-gradient(135deg, rgb(244 67 54 / 15%) 0%, rgb(244 67 54 / 5%) 100%);
    border: 1px solid rgb(244 67 54 / 30%);
  }

  .status-error .status-dot {
    background: #f44336;
  }

  .status-unknown {
    color: #ef6c00;
    background: linear-gradient(135deg, rgb(255 152 0 / 15%) 0%, rgb(255 152 0 / 5%) 100%);
    border: 1px solid rgb(255 152 0 / 30%);
  }

  .status-unknown .status-dot {
    background: #ff9800;
  }

  .module-card-header .header-tag {
    padding: 4px 10px;
    font-weight: 600;
    border: none;
    border-radius: 16px;
    box-shadow: none;
  }

  .action-section {
    display: flex;
    gap: 8px;
  }

  .more-btn {
    border-radius: 12px;
  }

  .module-card-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    padding: 14px 18px 16px;
  }

  .service-name-row {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin-bottom: 0;
  }

  .module-avatar {
    flex-shrink: 0;
    border-radius: 10px;
  }

  .service-name {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    font-size: 18px;
    font-weight: 700;
    line-height: 1.35;
    color: #1565c0;
    word-break: break-word;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .service-meta {
    margin-top: 10px;
  }

  .meta-row {
    display: flex;
    gap: 12px;
  }

  .meta-item {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .meta-item:last-child {
    flex: 1.35;
  }

  .meta-label {
    font-size: 11px;
    font-weight: 700;
    color: #78909c;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .meta-value {
    overflow: visible;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.35;
    color: #37474f;
    text-overflow: clip;
    word-break: break-all;
    white-space: normal;
  }

  .instance-section {
    margin-top: 10px;
  }

  .instance-label {
    margin-bottom: 6px;
    font-size: 11px;
    font-weight: 700;
    color: #78909c;
    letter-spacing: 1px;
  }

  .instance-container {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    min-height: 0;
    padding: 0;
    background: transparent;
    border: none;
  }

  .instance-chip {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    max-width: 100%;
    padding: 4px 10px;
    overflow: hidden;
    font-size: 12px;
    font-weight: 600;
    color: #1565c0;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: #fff;
    border: 1px solid rgb(25 118 210 / 18%);
    border-radius: 12px;
  }

  .chip-dot {
    flex-shrink: 0;
    width: 6px;
    height: 6px;
    background: #90a4ae;
    border-radius: 50%;
  }

  .chip-running {
    color: #2e7d32;
  }

  .chip-running .chip-dot {
    background: #4caf50;
  }

  .chip-error {
    color: #c62828;
  }

  .chip-error .chip-dot {
    background: #f44336;
  }

  .chip-idle {
    color: #546e7a;
  }

  .instance-empty {
    font-size: 13px;
    color: #90a4ae;
  }

  .el-tag {
    padding: 0 10px;
    font-weight: 500;
    border: none;
    border-radius: 12px;
    box-shadow: 0 2px 4px rgb(0 0 0 / 10%);
  }

  .el-tag--warning {
    color: #fff;
    background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  }

  .el-tag--info {
    color: #fff;
    background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
  }

  .el-tag--success {
    color: #fff;
    background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  }

  .el-tag--danger {
    color: #fff;
    background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
  }

  .el-button {
    font-weight: 500;
    border-radius: 12px;
    box-shadow: 0 2px 8px rgb(0 0 0 / 10%);
    transition: all 0.3s ease;
  }

  .el-button:hover {
    box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
    transform: translateY(-1px);
  }

  .el-button--primary {
    background: linear-gradient(135deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    border: none;
  }

  .el-avatar {
    background: linear-gradient(135deg, #e0f2ff 0%, #bfdbfe 100%);
    border: 2px solid #fff;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgb(0 0 0 / 8%);
  }

  .el-main {
    padding: 6px 24px 24px;
  }

  .el-dialog {
    overflow: hidden;
    border-radius: 16px;
  }

  .loading-container {
    padding: 20px 0;
  }

  :deep(.el-menu) {
    background: transparent;
    border-right: none;
  }

  :deep(.el-menu-item) {
    height: auto;
    padding: 12px 16px;
    line-height: 1.5;
  }

  /* 自定义滚动条样式 */
  .category-menu::-webkit-scrollbar {
    width: 6px;
  }

  .category-menu::-webkit-scrollbar-track {
    background: rgb(0 0 0 / 5%);
    border-radius: 3px;
  }

  .category-menu::-webkit-scrollbar-thumb {
    background: linear-gradient(135deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    border-radius: 3px;
  }

  .category-menu::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%);
  }

  .time-display {
    font-size: 12px;
    font-weight: 400;
    color: #718096 !important;
    opacity: 0.8;
  }

  .el-pagination {
    --el-pagination-bg-color: #fff;
    --el-pagination-text-color: #606266;
    --el-pagination-border-radius: 8px;
  }

  .el-pagination .btn-prev,
  .el-pagination .btn-next {
    border-radius: 8px;
  }

  .el-pagination .el-pager li {
    margin: 0 2px;
    border-radius: 8px;
  }

  /* 输入框和下拉菜单样式 */
  :deep(.el-textarea__inner) {
    border-radius: 12px;
  }

  :deep(.el-input__wrapper) {
    border-radius: 12px;
  }

  :deep(.el-select .el-input__wrapper) {
    border-radius: 12px;
  }

  /* 下拉菜单样式 */
  .el-dropdown-menu {
    border-radius: 8px;
  }

  .el-select-dropdown__item {
    display: flex;
    align-items: center;
  }

  .mcp-template-morefill {
    color: #fff;
    background: linear-gradient(135deg, #a5c4fa 0%, #3575ff 100%);
  }

  /* 用户下拉选择器样式 */
  :deep(.el-select-dropdown__item) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
  }

  :deep(.el-select-dropdown__item .option-text) {
    flex: 1;
    font-weight: 500;
  }

  :deep(.el-select-dropdown__item .el-tag) {
    padding: 2px 6px;
    margin-left: 8px;
    font-size: 11px;
  }

  /* Keep the service publishing workspace consistent with the main shell. */
  .marketplace-container {
    height: auto;
    min-height: 0;
    background: transparent;
  }

  .el-aside {
    padding-top: 0;
    background: transparent;
    border-radius: 0;
    box-shadow: none;
  }

  .el-card {
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-light);
    border-radius: 8px !important;
    box-shadow: none;
  }

  .el-card::before {
    display: none;
  }

  :deep(.el-card__header) {
    padding: 14px 16px;
    margin-top: 0;
    color: var(--el-text-color-primary);
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  :deep(.el-card__header .text-lg) {
    font-size: 16px;
    color: var(--el-text-color-primary) !important;
    text-shadow: none;
  }

  :deep(.el-card__header .el-icon) {
    color: var(--el-color-primary) !important;
  }

  :deep(.el-card__header .el-button) {
    color: var(--el-text-color-regular) !important;
    background: var(--el-bg-color) !important;
    backdrop-filter: none;
    border: 1px solid var(--el-border-color) !important;
  }

  :deep(.el-card__header .el-button:hover) {
    color: var(--el-color-primary) !important;
    background: var(--el-fill-color-light) !important;
    transform: none;
  }

  .category-menu {
    max-height: calc(100vh - 220px);
    padding: 0;
    border-radius: 4px;
  }

  .el-menu-item {
    margin: 2px 0;
    color: var(--el-text-color-regular);
    background: transparent;
    border: 0;
    border-radius: 4px;
    box-shadow: none;
  }

  /* 分类字号放大，便于阅读 */
  .category-menu .el-menu-item {
    height: auto;
    min-height: 48px;
    padding: 10px 12px;
    font-size: 15px;
    line-height: 1.4;
  }

  .category-menu .el-menu-item .el-icon {
    margin-right: 10px;
    font-size: 18px;
  }

  .category-name {
    overflow: visible;
    font-size: 15px;
    text-overflow: clip;
    word-break: break-word;
    white-space: normal;
  }

  .category-menu .el-menu-item .el-tag {
    height: 22px;
    padding: 0 9px;
    font-size: 12px;
    line-height: 20px;
  }

  .el-menu-item:hover {
    color: var(--el-color-primary);
    background: var(--el-fill-color-light);
    box-shadow: none;
    transform: none;
  }

  .el-menu-item.is-active {
    color: var(--el-color-primary) !important;
    background: var(--el-color-primary-light-9) !important;
    box-shadow: none;
  }

  .el-menu-item.is-active .el-tag,
  .el-menu-item:hover .el-tag {
    color: var(--el-color-primary);
    background: var(--el-bg-color);
    border-color: var(--el-border-color-light);
  }

  .publish-page-heading {
    margin: 0 0 10px;
  }

  .publish-page-heading h1 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .publish-page-heading p {
    margin: 5px 0 0;
    font-size: 15px;
    color: var(--el-text-color-secondary);
  }

  .module-card {
    border-radius: 8px !important;
    box-shadow: none;
  }

  .module-card::before {
    display: none;
  }

  .module-card:hover {
    box-shadow: var(--el-box-shadow-light);
  }

  /* 分页固定在内容区底部，不跟随最后一行卡片滚动 */
  .pagination-container {
    position: sticky;
    bottom: 0;
    z-index: 20;
    display: flex;
    justify-content: center;
    padding: 10px 16px;
    margin-top: 12px;
    background: var(--el-bg-color, #fff);
    border-top: 1px solid var(--el-border-color-lighter, #ebeef5);
    box-shadow: 0 -6px 16px rgb(0 0 0 / 6%);
  }

  @media (width <= 900px) {
    .marketplace-container {
      flex-direction: column;
    }

    .marketplace-container .el-aside {
      width: 100% !important;
    }

    .marketplace-container > .el-main {
      padding: 12px 0 !important;
    }
  }
</style>
