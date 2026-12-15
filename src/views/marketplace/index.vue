<template>
  <el-container class="marketplace-container">
    <!-- 左侧分类列表，增加宽度 -->
    <el-aside width="280px" class="pr-4">
      <el-card shadow="never" class="mb-4">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <el-icon class="mr-2">
                <Menu />
              </el-icon>
              <span class="text-lg font-semibold">服务分类</span>
            </div>
            <div>
              <el-button size="small" @click="showCreateCategoryDialog">
                <el-icon>
                  <Plus />
                </el-icon>
              </el-button>
            </div>
          </div>
        </template>

        <el-menu
          :default-active="activeCategory ? activeCategory.id.toString() : ''"
          @select="handleCategorySelect"
          class="border-0 category-menu"
        >
          <el-menu-item index="all">
            <el-icon>
              <Collection />
            </el-icon>
            <span>全部</span>
          </el-menu-item>

          <el-menu-item
            v-for="category in categories"
            :key="category.id"
            :index="category.id.toString()"
            class="category-item"
          >
            <el-icon>
              <component :is="getCategoryIcon(category)" />
            </el-icon>
            <span class="category-name">{{ category.name }}</span>
            <el-tag size="small" class="ml-auto">{{ category.modules_count || 0 }}</el-tag>
            <el-dropdown v-if="hasAdminPermission" trigger="click" @click.stop>
              <el-icon class="ml-5" @click.stop>
                <MoreFilled />
              </el-icon>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click.stop="handleEditCategory(category)"
                    >编辑</el-dropdown-item
                  >
                  <el-dropdown-item @click.stop="handleDeleteCategory(category)"
                    >删除</el-dropdown-item
                  >
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-menu-item>
        </el-menu>
      </el-card>
    </el-aside>

    <!-- 右侧内容 -->
    <el-main class="p-4">
      <div class="publish-page-heading">
        <h1>MCP广场</h1>
        <p>浏览平台已有的 MCP 服务模板，按分类查找并查看服务详情。</p>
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
          <el-button type="primary" @click="showCreateDialog" class="mr-2">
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
          <el-card class="module-card" shadow="hover" @click="goToModuleDetail(module.id)">
            <div class="card-header flex-between items-center">
              <div class="flex items-center">
                <el-avatar :icon="getModuleIcon(module)" :size="40" class="mr-2"></el-avatar>
                <h3 class="card-title">{{ module.name }}</h3>
              </div>
              <div>
                <el-tag v-if="!module.is_public" size="small" type="danger" class="ml-1">
                  私有
                </el-tag>
                <el-tag v-else size="small" type="success" class="ml-1"> 公开 </el-tag>
              </div>
            </div>
            <p class="card-desc">{{ module.description }}</p>
            <div class="card-footer">
              <div class="tag-container">
                <el-tag v-if="module.category_name" size="small" type="warning" class="ml-1">
                  {{ module.category_name }}
                </el-tag>
                <el-tag v-if="module.username" size="small" type="info" class="ml-1">
                  创建者: {{ module.username }}
                </el-tag>
              </div>
              <div class="flex items-end">
                <div class="text-gray-500 text-xs mb-1 time-display"
                  >更新时间: {{ formatDate(module.updated_at) }}</div
                >
                <el-dropdown trigger="click" @click.stop>
                  <el-button size="small" class="ml-10 mcp-template-morefill" @click.stop>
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
                      <el-dropdown-item
                        v-if="hasEditPermission(module)"
                        @click.stop="handleDeleteModule(module)"
                        divided
                      >
                        <el-icon>
                          <Delete />
                        </el-icon>
                        删除
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
          </el-card>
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
            :page-sizes="[6, 9, 12, 18, 24, 36, 48, 60]"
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
      width="60%"
      :destroy-on-close="true"
    >
      <McpServiceForm
        v-model="createForm"
        :categories="categories"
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
      width="60%"
      :destroy-on-close="true"
    >
      <McpServiceForm
        v-model="cloneForm"
        :categories="categories"
        :isSubmitting="submitting"
        ref="cloneFormRef"
      >
        <template #actions>
          <el-button @click="cloneDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitCloneForm" :loading="submitting">复制</el-button>
        </template>
      </McpServiceForm>
    </el-dialog>

    <!-- 创建分类对话框 -->
    <el-dialog
      v-model="categoryDialogVisible"
      :title="editingCategory ? '编辑分类' : '创建分类'"
      width="40%"
      :destroy-on-close="true"
    >
      <el-form
        ref="categoryFormRef"
        :model="categoryForm"
        :rules="categoryRules"
        label-width="100px"
        label-position="top"
        class="form-container form-compact"
      >
        <div class="form-section">
          <div class="form-section-header">
            <h3 class="section-title">分类信息</h3>
            <p class="section-subtitle">创建新的服务分类</p>
          </div>

          <el-form-item label="分类名称" prop="name">
            <el-input
              v-model.trim="categoryForm.name"
              placeholder="请输入分类名称"
              clearable
            ></el-input>
            <div class="form-item-tip">分类名称用于组织和管理服务</div>
          </el-form-item>

          <el-form-item label="分类描述" prop="description">
            <el-input
              v-model.trim="categoryForm.description"
              placeholder="请输入分类描述"
              clearable
            ></el-input>
            <div class="form-item-tip">详细描述此分类的用途和特点</div>
          </el-form-item>

          <el-form-item label="图标" prop="icon">
            <el-select v-model="categoryForm.icon" placeholder="请选择图标" style="width: 100%">
              <el-option v-for="icon in iconOptions" :key="icon" :label="icon" :value="icon">
                <div class="flex items-center">
                  <el-icon class="mr-2">
                    <component :is="icon" />
                  </el-icon>
                  <span>{{ icon }}</span>
                </div>
              </el-option>
            </el-select>
            <div class="form-item-tip">选择代表此分类的图标</div>
          </el-form-item>
        </div>
      </el-form>

      <template #footer>
        <div class="form-actions">
          <el-button @click="categoryDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitCategoryForm" :loading="submitting">
            {{ editingCategory ? '保存' : '创建' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup lang="ts">
  import { ref, onMounted, computed, nextTick } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElNotification, ElMessageBox } from 'element-plus'
  import zhCn from 'element-plus/es/locale/lang/zh-cn'
  import {
    Menu,
    Collection,
    Plus,
    MoreFilled,
    View,
    CopyDocument,
    Delete,
    Search,
    Refresh
  } from '@element-plus/icons-vue'
  import {
    pageModules,
    listGroup,
    createModule,
    deleteModule,
    cloneModule,
    createGroup,
    updateGroup,
    deleteGroup
  } from '../../api/marketplace'
  import { getAllUsers } from '../../api/platform-auth'
  import type { McpModuleInfo, McpCategoryInfo } from '../../types/marketplace'
  import { defineAsyncComponent } from 'vue'
  import { Page } from '@/types/page'
  import { useUserStore } from '@/store/modules/user'

  const router = useRouter()
  const userStore = useUserStore()
  const modules = ref<McpModuleInfo[]>([])
  const categories = ref<McpCategoryInfo[]>([])
  const loading = ref(true)
  const selectedCategoryId = ref<string | null>('all')

  const queryPage = ref<Page>({
    paging: {
      page: 1,
      size: 9
    },
    condition: {
      category_id: null,
      name: null,
      user_id: null
    }
  })

  // 分页相关状态
  const currentPage = ref(1)
  const pageSize = ref(7)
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
    category_id: number | null
    code: string
    is_public: boolean
    markdown_docs?: string
    config_schema?: string
  }>({
    name: '',
    description: '',
    module_path: '',
    author: '',
    version: '1.0.0',
    tags: [] as string[],
    category_id: null,
    code: '',
    is_public: true,
    markdown_docs: '',
    config_schema: ''
  })

  // 复制服务相关
  const cloneDialogVisible = ref(false)
  const cloneFormRef = ref<any>()
  const cloneForm = ref<{
    name: string
    description: string
    version: string
    tags: string[]
    category_id: number | null
    is_public: boolean
    source_module_id: number | null
    code: string
  }>({
    name: '',
    description: '',
    version: '1.0.0',
    tags: [] as string[],
    category_id: null,
    is_public: true,
    source_module_id: null,
    code: ''
  })

  const activeCategory = computed(() => {
    if (selectedCategoryId.value === 'all') {
      return { id: 'all', name: '全部' }
    }
    return categories.value.find((c) => c.id.toString() === selectedCategoryId.value) || null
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
      category_id: null,
      code: '',
      is_public: true,
      markdown_docs: '',
      config_schema: ''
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
        category_id: createForm.value.category_id || undefined,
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

  // 处理分页大小变化
  function handleSizeChange(newSize: number) {
    queryPage.value.paging.size = newSize
    loadModules()
  }

  // 处理当前页变化
  function handleCurrentChange(newPage: number) {
    queryPage.value.paging.page = newPage
    loadModules()
  }

  // 加载分组列表
  async function loadCategories() {
    try {
      const response = await listGroup()
      // 处理API响应格式
      if (response && response.data) {
        categories.value = response.data
      } else {
        categories.value = []
      }
    } catch (error) {
      console.error('加载分组失败', error)
      ElNotification({
        title: '错误',
        message: '加载MCP分组列表失败',
        type: 'error'
      })
    }
  }

  // 处理分组选择
  function handleCategorySelect(categoryId: string) {
    selectedCategoryId.value = categoryId
    queryPage.value.condition.category_id = categoryId === 'all' ? null : categoryId
    // 重置到第一页，但保持搜索条件
    queryPage.value.paging.page = 1
    loadModules()
  }

  // 根据分组类型获取图标
  function getCategoryIcon(category: McpCategoryInfo) {
    // 如果分组有自定义图标，返回
    if (category.icon) {
      return category.icon
    }
    // 默认图标
    return 'Folder'
  }

  // 根据模块类型获取图标
  function getModuleIcon(module: McpModuleInfo) {
    // 根据模块类型或名称返回不同的图标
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

  // 检查是否有编辑权限
  function hasEditPermission(module: McpModuleInfo): boolean {
    // 如果是管理员，有权限
    if (currentUser.value.is_admin) {
      return true
    }

    // 非管理员只能编辑自己创建的服务
    return module.user_id === currentUser.value.user_id
  }

  // 处理删除模块
  async function handleDeleteModule(module: McpModuleInfo) {
    try {
      // 弹出确认框
      await ElMessageBox.confirm(
        `确定要删除"${module.name}"服务吗？删除后将无法恢复，其关联的所有服务也将被卸载。`,
        '确认删除',
        {
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )

      ElNotification({
        title: '提示',
        message: '正在删除服务...',
        type: 'info',
        duration: 0
      })

      const response = await deleteModule(module.id)

      // 关闭所有通知
      const notifications = document.querySelectorAll('.el-notification')
      notifications.forEach((notification) => {
        ;(notification as any).__vue__?.close()
      })

      if (response && response.code === 0) {
        ElNotification({
          title: '成功',
          message: '服务已删除',
          type: 'success'
        })
        // 重新加载模块列表
        await loadModules()
      } else {
        ElNotification({
          title: '错误',
          message: `删除服务失败: ${response?.message || '未知错误'}`,
          type: 'error'
        })
      }
    } catch (error: any) {
      if (error !== 'cancel') {
        ElNotification({
          title: '错误',
          message: `删除服务失败: ${error.message || '未知错误'}`,
          type: 'error'
        })
      }
    }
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
      category_id: module.category_id || null,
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
        category_id: cloneForm.value.category_id || undefined,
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

  // 检查是否有管理员权限
  const hasAdminPermission = computed(() => {
    return currentUser.value.is_admin
  })

  // 分类管理相关
  const categoryDialogVisible = ref(false)
  const categoryFormRef = ref<any>()
  const editingCategory = ref<McpCategoryInfo | null>(null)
  const categoryForm = ref<{
    name: string
    description: string
    icon: string
  }>({
    name: '',
    description: '',
    icon: 'Folder'
  })

  const categoryRules = {
    name: [
      { required: true, message: '请输入分类名称', trigger: 'blur' },
      { min: 2, max: 20, message: '长度在 2 到 20 个字符', trigger: 'blur' }
    ]
  }

  // 图标选项
  const iconOptions = ['Folder', 'Document', 'Tools', 'Setting', 'Monitor', 'Box', 'Star']

  // 显示创建分类对话框
  function showCreateCategoryDialog() {
    // 检查用户是否有管理员权限
    if (!hasAdminPermission.value) {
      ElMessageBox.alert('只有管理员可以创建分类。', '权限不足', { type: 'warning' })
      return
    }

    // 重置表单数据
    editingCategory.value = null
    categoryForm.value = {
      name: '',
      description: '',
      icon: 'Folder'
    }
    nextTick(() => {
      categoryDialogVisible.value = true
    })
  }

  // 处理编辑分类
  function handleEditCategory(category: McpCategoryInfo) {
    // 检查用户是否有管理员权限
    if (!hasAdminPermission.value) {
      ElMessageBox.alert('只有管理员可以编辑分类。', '权限不足', { type: 'warning' })
      return
    }

    // 阻止事件冒泡
    event?.stopPropagation()

    // 设置编辑表单的初始数据
    editingCategory.value = category
    categoryForm.value = {
      name: category.name,
      description: category.description || '',
      icon: category.icon || 'Folder'
    }

    nextTick(() => {
      categoryDialogVisible.value = true
    })
  }

  // 处理删除分类
  async function handleDeleteCategory(category: McpCategoryInfo) {
    // 检查用户是否有管理员权限
    if (!hasAdminPermission.value) {
      ElMessageBox.alert('只有管理员可以删除分类。', '权限不足', { type: 'warning' })
      return
    }

    // 阻止事件冒泡
    event?.stopPropagation()

    try {
      // 弹出确认框
      await ElMessageBox.confirm(
        `确定要删除"${category.name}"分类吗？删除后该分类下的MCP服务将被重置为无分类状态。`,
        '确认删除',
        {
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )

      const response = await deleteGroup(category.id)

      if (response && response.data.code === 0) {
        ElNotification({
          title: '成功',
          message: '分类已删除',
          type: 'success'
        })
        // 重新加载分类列表
        await loadCategories()
        // 如果当前选中的是被删除的分类，则切换到全部
        if (selectedCategoryId.value === category.id.toString()) {
          selectedCategoryId.value = 'all'
          await loadModules()
        }
      } else {
        ElNotification({
          title: '错误',
          message: `删除分类失败: ${response?.data?.message || '未知错误'}`,
          type: 'error'
        })
        await loadCategories()
      }
    } catch (error: any) {
      if (error !== 'cancel') {
        ElNotification({
          title: '错误',
          message: `删除分类失败: ${error.message || '未知错误'}`,
          type: 'error'
        })
      }
    }
  }

  // 提交分类表单
  async function submitCategoryForm() {
    await categoryFormRef.value?.validate(async (valid: boolean) => {
      if (!valid) return

      submitting.value = true
      try {
        // 构建分类数据
        const categoryData = {
          name: categoryForm.value.name,
          description: categoryForm.value.description,
          icon: categoryForm.value.icon
        }

        let response

        if (editingCategory.value) {
          // 更新分类
          response = await updateGroup(editingCategory.value.id, categoryData)
        } else {
          // 创建分类
          response = await createGroup(categoryData)
        }
        console.log(response)
        if (response && response.data.code === 0) {
          ElNotification({
            title: '成功',
            message: editingCategory.value ? '分类已更新' : '分类已创建',
            type: 'success'
          })
          categoryDialogVisible.value = false
          // 重新加载分类列表
          await loadCategories()
        } else {
          ElNotification({
            title: '错误',
            message:
              response?.data?.message || (editingCategory.value ? '更新分类失败' : '创建分类失败'),
            type: 'error'
          })
        }
      } catch (error) {
        console.error(editingCategory.value ? '更新分类失败' : '创建分类失败', error)
        ElNotification({
          title: '错误',
          message: editingCategory.value ? '更新分类失败' : '创建分类失败',
          type: 'error'
        })
      } finally {
        submitting.value = false
      }
    })
  }

  // 页面加载时获取模块列表和分组列表
  onMounted(async () => {
    // 加载用户信息
    loadUserInfo()

    try {
      // 并行加载分类、模块和用户数据
      await Promise.all([loadCategories(), loadModules(), loadUsers()])
    } catch (error) {
      console.error('页面初始化失败:', error)
      // 如果是401错误，说明token已失效，这里不需要额外处理，
      // 因为axios拦截器已经处理了401错误的情况
    }
  })

  const McpServiceForm = defineAsyncComponent(() => import('./components/McpTemplateForm.vue'))
  const ActionSearchCard = defineAsyncComponent(() => import('@/components/ActionSearchCard.vue'))

  // 搜索相关
  const searchForm = ref<{
    name: string
    user_id: number | null
  }>({
    name: '',
    user_id: null
  })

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
      user_id: null
    }
    // 清空查询条件
    queryPage.value.condition.name = null
    queryPage.value.condition.user_id = null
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
    margin-right: 8px;
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: all 0.3s ease;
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
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }

  @media (width <= 1400px) {
    .module-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (width <= 1000px) {
    .module-grid {
      grid-template-columns: 1fr;
    }
  }

  .module-card {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    cursor: pointer;
    background: linear-gradient(135deg, #fff 0%, #f8fafc 100%);
    border: none;
    border-radius: 16px !important;
    box-shadow: 0 8px 24px rgb(0 0 0 / 8%);
    transition: all 0.3s ease;
  }

  .module-card::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    height: 4px;
    content: '';
    background: linear-gradient(90deg, #4f8ef7 0%, #3b82f6 50%, #2563eb 100%);
    border-radius: 16px 16px 0 0;
  }

  .card-header {
    display: flex;
    align-items: center;
    padding-top: 8px;
    margin-bottom: 12px;
  }

  .card-title {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #1a202c;
    text-shadow: 0 1px 2px rgb(0 0 0 / 5%);
  }

  .card-desc {
    display: -webkit-box;
    flex: 1;
    min-height: 48px;
    margin-bottom: 16px;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.6;
    color: #4a5568;
    text-overflow: ellipsis;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .card-footer {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    padding: 12px 20px;
    padding-top: 12px;
    margin: 0 -20px -20px;
    margin-top: auto;
    background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%);
    border-top: 1px solid #e2e8f0;
  }

  .tag-container {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    max-width: 65%;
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
    padding: 24px;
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

  /* 只保留右侧卡片悬浮效果 */
  .module-card:hover {
    box-shadow: 0 20px 40px rgb(0 0 0 / 15%);
    transform: translateY(-8px);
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
    margin: 0 0 16px;
  }

  .publish-page-heading h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .publish-page-heading p {
    margin: 5px 0 0;
    font-size: 14px;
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
