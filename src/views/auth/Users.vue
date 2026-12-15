<template>
  <div class="users-container">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="header-content">
        <div class="header-left">
          <div class="page-title">
            <div class="title-icon">
              <el-icon>
                <User />
              </el-icon>
            </div>
            <div class="title-text">
              <h2>用户管理</h2>
              <p class="subtitle">管理系统用户和权限设置</p>
            </div>
          </div>
        </div>
        <div class="header-actions">
          <el-button type="primary" @click="handleAddUser" class="action-btn primary-btn">
            <el-icon>
              <Plus />
            </el-icon>
            新增用户
          </el-button>
          <el-button type="success" @click="handleImportUser" class="action-btn success-btn">
            <el-icon>
              <Download />
            </el-icon>
            导入用户
          </el-button>
        </div>
      </div>
    </div>

    <!-- 用户表格卡片 -->
    <div class="table-card">
      <div class="card-header">
        <div class="card-title">
          <el-icon>
            <List />
          </el-icon>
          <span>用户列表</span>
        </div>
        <div class="card-extra">
          <span class="user-count">共 {{ users.length }} 个用户</span>
        </div>
      </div>

      <div class="card-content">
        <el-table
          :data="users"
          v-loading="loading"
          class="modern-table"
          :header-cell-style="{ background: '#f8fafc', color: '#374151', fontWeight: '600' }"
          :row-style="{ background: '#ffffff' }"
          stripe
        >
          <el-table-column prop="id" label="ID" width="80" align="center">
            <template #default="scope">
              <div class="id-cell">{{ scope.row.id }}</div>
            </template>
          </el-table-column>

          <el-table-column prop="username" label="用户名" width="250">
            <template #default="scope">
              <div class="user-info">
                <div class="user-avatar">
                  <el-icon>
                    <User />
                  </el-icon>
                </div>
                <span class="username">{{ scope.row.username }}</span>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="fullname" label="姓名" width="150">
            <template #default="scope">
              <span class="fullname">{{ scope.row.fullname || '-' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="phone" label="联系电话" width="150">
            <template #default="scope">
              <span class="phone">{{ scope.row.phone || '-' }}</span>
            </template>
          </el-table-column>

          <el-table-column prop="email" label="邮箱" min-width="200">
            <template #default="scope">
              <span class="email">{{ scope.row.email || '-' }}</span>
            </template>
          </el-table-column>

          <el-table-column label="管理员" width="100" align="center">
            <template #default="scope">
              <el-tag
                :type="scope.row.is_admin ? 'danger' : 'info'"
                class="status-tag admin-tag"
                effect="light"
              >
                {{ scope.row.is_admin ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="状态" width="100" align="center">
            <template #default="scope">
              <el-tag
                :type="scope.row.status === 'active' ? 'success' : 'warning'"
                class="status-tag"
                effect="light"
              >
                {{ scope.row.status === 'active' ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="来源" width="120" align="center">
            <template #default="scope">
              <el-tag
                v-if="scope.row.platform_type"
                type="primary"
                class="platform-tag"
                effect="light"
              >
                {{ getPlatformName(scope.row.platform_type) }}
              </el-tag>
              <el-tag v-else type="info" class="platform-tag" effect="light">本地</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="操作" width="360" fixed="right" align="center">
            <template #default="scope">
              <div class="action-buttons">
                <el-button
                  v-if="!scope.row.is_admin"
                  size="small"
                  type="success"
                  link
                  @click="openSubjectAssignments(scope.row)"
                  >科目权限</el-button
                >
                <el-button
                  size="small"
                  type="primary"
                  @click="handleEditUser(scope.row)"
                  :disabled="scope.row.username === 'admin' && currentUser.username !== 'admin'"
                  class="action-btn-small edit-btn"
                  link
                >
                  <el-icon>
                    <Edit />
                  </el-icon>
                  编辑
                </el-button>
                <el-button
                  size="small"
                  type="warning"
                  @click="handleChangePassword(scope.row)"
                  :disabled="scope.row.username === 'admin' && currentUser.username !== 'admin'"
                  class="action-btn-small password-btn"
                  link
                >
                  <el-icon>
                    <Key />
                  </el-icon>
                  修改密码
                </el-button>
                <el-button
                  size="small"
                  type="danger"
                  @click="handleDeleteUser(scope.row)"
                  :disabled="scope.row.username === 'admin' || scope.row.id === currentUser.user_id"
                  class="action-btn-small delete-btn"
                  link
                >
                  <el-icon>
                    <Delete />
                  </el-icon>
                  删除
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>

    <!-- 用户表单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑用户' : '新增用户'"
      width="500px"
      class="modern-dialog"
    >
      <el-form
        ref="userFormRef"
        :model="userForm"
        :rules="userRules"
        label-width="80px"
        class="modern-form"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" :disabled="isEdit" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!isEdit">
          <el-input
            v-model="userForm.password"
            type="password"
            show-password
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-form-item label="姓名" prop="fullname">
          <el-input v-model="userForm.fullname" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="userForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userForm.email" placeholder="请输入邮箱地址" />
        </el-form-item>
        <el-form-item label="用户角色" prop="role">
          <el-select
            v-model="userForm.role"
            style="width: 100%"
            placeholder="请选择用户角色"
            :disabled="userForm.username === 'admin'"
          >
            <el-option label="管理员" value="admin" />
            <el-option label="教师" value="teacher" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status" v-if="isEdit">
          <el-select v-model="userForm.status" style="width: 100%" placeholder="请选择状态">
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false" class="cancel-btn">取消</el-button>
          <el-button type="primary" @click="saveUser" :loading="saveLoading" class="save-btn">
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog
      v-model="subjectAssignmentVisible"
      title="分配可访问科目"
      width="560px"
      destroy-on-close
    >
      <p class="assignment-hint"
        >教师只能看到已分配的科目及其考试、答卷和阅卷数据；管理员始终可查看全部业务数据。</p
      >
      <el-select
        v-model="assignedSubjectIds"
        multiple
        filterable
        collapse-tags
        collapse-tags-tooltip
        placeholder="选择该教师可访问的科目"
        style="width: 100%"
        :loading="subjectsLoading"
      >
        <el-option
          v-for="subject in availableSubjects"
          :key="subject.subject_id"
          :label="`${subject.subject_no} · ${subject.subject_name}`"
          :value="subject.subject_id"
        />
      </el-select>
      <template #footer>
        <el-button @click="subjectAssignmentVisible = false">取消</el-button>
        <el-button type="primary" :loading="assignmentLoading" @click="saveSubjectAssignments"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <!-- 导入用户对话框 -->
    <el-dialog v-model="importDialogVisible" title="导入用户" width="500px" class="modern-dialog">
      <el-form
        ref="importFormRef"
        :model="importForm"
        :rules="importRules"
        label-width="100px"
        class="modern-form"
      >
        <el-form-item label="平台类型" prop="platform_type">
          <el-select
            v-model="importForm.platform_type"
            style="width: 100%"
            placeholder="请选择平台类型"
          >
            <el-option label="E-GOVA KB" value="egovakb" />
          </el-select>
        </el-form-item>
        <el-form-item label="认证信息" prop="authorization">
          <el-input
            v-model="importForm.authorization"
            type="password"
            show-password
            placeholder="请输入认证Token"
          />
        </el-form-item>
        <el-form-item label="所属租户" prop="tenant_ids">
          <el-select
            v-model="importForm.tenant_ids"
            multiple
            collapse-tags
            style="width: 100%"
            placeholder="请选择所属租户"
          >
            <el-option
              v-for="tenant in tenants"
              :key="tenant.id"
              :label="tenant.name"
              :value="tenant.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="importDialogVisible = false" class="cancel-btn">取消</el-button>
          <el-button type="primary" @click="importUser" :loading="importLoading" class="save-btn">
            导入
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 修改密码对话框 -->
    <el-dialog v-model="passwordDialogVisible" title="修改密码" width="500px" class="modern-dialog">
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="80px"
        class="modern-form"
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="passwordForm.username" disabled />
        </el-form-item>
        <el-form-item label="新密码" prop="password">
          <el-input
            v-model="passwordForm.password"
            type="password"
            show-password
            placeholder="请输入新密码"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="passwordDialogVisible = false" class="cancel-btn">取消</el-button>
          <el-button
            type="primary"
            @click="savePassword"
            :loading="passwordLoading"
            class="save-btn"
          >
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage, ElMessageBox, FormInstance } from 'element-plus'
  import { Plus, Download, User, List, Edit, Key, Delete } from '@element-plus/icons-vue'
  import {
    getAllUsers,
    createUser,
    updateUser,
    deleteUser,
    getAllTenants,
    importPlatformUser
  } from '@/api/platform-auth'
  import {
    getSubjects,
    getTeacherSubjectAssignments,
    updateTeacherSubjectAssignments,
    type SubjectItem
  } from '@/api/teacher-scoring'

  // 状态
  const loading = ref(false)
  const users = ref<any[]>([])
  const tenants = ref<any[]>([])
  const dialogVisible = ref(false)
  const importDialogVisible = ref(false)
  const passwordDialogVisible = ref(false)
  const subjectAssignmentVisible = ref(false)
  const subjectsLoading = ref(false)
  const assignmentLoading = ref(false)
  const availableSubjects = ref<SubjectItem[]>([])
  const assignedSubjectIds = ref<number[]>([])
  const assignedTeacher = ref<any>(null)
  const isEdit = ref(false)
  const saveLoading = ref(false)
  const importLoading = ref(false)
  const passwordLoading = ref(false)
  const currentUser = reactive<any>({
    user_id: null,
    username: '',
    is_admin: false
  })

  // 获取用户信息
  try {
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      const parsedInfo = JSON.parse(userInfo)
      currentUser.user_id = parsedInfo.user_id
      currentUser.username = parsedInfo.username
      currentUser.is_admin = parsedInfo.is_admin
    }
  } catch (error) {
    console.error('获取用户信息失败', error)
  }

  // 用户表单
  const userFormRef = ref<FormInstance>()
  const userForm = reactive({
    id: null as number | null,
    username: '',
    password: '',
    fullname: '',
    phone: '',
    email: '',
    role: 'teacher' as 'admin' | 'teacher',
    status: 'active'
  })

  // 密码修改表单
  const passwordFormRef = ref<FormInstance>()
  const passwordForm = reactive({
    id: null as number | null,
    username: '',
    password: ''
  })

  // 导入表单
  const importFormRef = ref<FormInstance>()
  const importForm = reactive({
    platform_type: 'egovakb',
    authorization: '',
    tenant_ids: [] as number[]
  })

  // 验证规则
  const userRules = {
    username: [
      { required: true, message: '请输入用户名', trigger: 'blur' },
      { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
    ],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' },
      { min: 6, message: '密码长度至少为 6 个字符', trigger: 'blur' }
    ],
    email: [
      {
        validator: (rule: any, value: string, callback: (error?: Error) => void) => {
          if (!value) {
            callback() // 邮箱可以为空
          } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            callback(new Error('请输入正确的邮箱地址'))
          } else {
            callback()
          }
        },
        trigger: 'blur'
      }
    ]
  }

  // 密码修改验证规则
  const passwordRules = {
    password: [
      { required: true, message: '请输入新密码', trigger: 'blur' },
      { min: 6, message: '密码长度至少为 6 个字符', trigger: 'blur' }
    ]
  }

  // 导入验证规则
  const importRules = {
    platform_type: [{ required: true, message: '请选择平台类型', trigger: 'change' }],
    authorization: [{ required: true, message: '请输入认证信息', trigger: 'blur' }]
  }

  // 初始化
  onMounted(async () => {
    await Promise.all([fetchUsers(), fetchTenants()])
  })

  // 获取所有用户
  const fetchUsers = async () => {
    loading.value = true
    try {
      const data = await getAllUsers()
      console.log(data)
      users.value = data.data
    } catch (error: any) {
      ElMessage.error('获取用户列表失败: ' + (error.message || '未知错误'))
    } finally {
      loading.value = false
    }
  }

  // 获取所有租户
  const fetchTenants = async () => {
    try {
      const data = await getAllTenants()
      tenants.value = data.data
    } catch {
      ElMessage.error('获取租户列表失败')
    }
  }

  // 获取平台名称
  const getPlatformName = (type: string) => {
    const platformMap: Record<string, string> = {
      egovakb: 'E-GOVA KB'
    }
    return platformMap[type] || type
  }

  // 新增用户
  const handleAddUser = () => {
    isEdit.value = false
    userForm.id = null
    userForm.username = ''
    userForm.password = ''
    userForm.fullname = ''
    userForm.phone = ''
    userForm.email = ''
    userForm.role = 'teacher'
    userForm.status = 'active'
    dialogVisible.value = true
  }

  // 编辑用户
  const handleEditUser = (row: any) => {
    isEdit.value = true
    userForm.id = row.id
    userForm.username = row.username
    userForm.password = '' // 编辑时不关心密码
    userForm.fullname = row.fullname || ''
    userForm.phone = row.phone || ''
    userForm.email = row.email || ''
    userForm.role = row.is_admin ? 'admin' : 'teacher'
    userForm.status = row.status
    dialogVisible.value = true
  }

  // 修改密码
  const handleChangePassword = (row: any) => {
    passwordForm.id = row.id
    passwordForm.username = row.username
    passwordForm.password = ''
    passwordDialogVisible.value = true
  }

  const openSubjectAssignments = async (row: any) => {
    assignedTeacher.value = row
    subjectAssignmentVisible.value = true
    subjectsLoading.value = true
    try {
      const [subjectsResponse, assignmentResponse] = await Promise.all([
        getSubjects(),
        getTeacherSubjectAssignments(row.id)
      ])
      availableSubjects.value = subjectsResponse.data || []
      assignedSubjectIds.value = assignmentResponse.data || []
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || '读取科目权限失败')
    } finally {
      subjectsLoading.value = false
    }
  }

  const saveSubjectAssignments = async () => {
    if (!assignedTeacher.value) return
    assignmentLoading.value = true
    try {
      const response = await updateTeacherSubjectAssignments(
        assignedTeacher.value.id,
        assignedSubjectIds.value
      )
      if (response.code !== 0 && response.code !== 200)
        throw new Error(response.message || '保存科目权限失败')
      ElMessage.success('科目权限已保存')
      subjectAssignmentVisible.value = false
    } catch (error: any) {
      ElMessage.error(error?.response?.data?.message || error?.message || '保存科目权限失败')
    } finally {
      assignmentLoading.value = false
    }
  }

  // 删除用户
  const handleDeleteUser = (row: any) => {
    ElMessageBox.confirm(`确定删除用户 ${row.username} 吗？此操作不可撤销！`, '删除确认', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          const data = await deleteUser(row.id)
          if (data.code === 0 || data.code === 200) {
            ElMessage.success('删除成功')
            await fetchUsers()
          } else {
            ElMessage.error(data.message || '删除失败')
          }
        } catch (error: any) {
          ElMessage.error('删除失败: ' + (error.message || '未知错误'))
        }
      })
      .catch(() => {})
  }

  // 保存用户
  const saveUser = async () => {
    if (!userFormRef.value) return

    try {
      // 打印表单内容以便调试
      console.log('Form data before validation:', JSON.stringify(userForm))
      console.log('Is edit mode:', isEdit.value)

      await userFormRef.value.validate()

      saveLoading.value = true

      // 准备提交的数据
      const userData: any = {
        username: userForm.username,
        fullname: userForm.fullname,
        phone: userForm.phone,
        email: userForm.email,
        is_admin: userForm.role === 'admin'
      }

      // 如果是新建用户，则需要密码
      if (!isEdit.value) {
        userData.password = userForm.password
      }

      // 如果是编辑模式，则加入状态字段
      if (isEdit.value) {
        userData.status = userForm.status
      }

      console.log('User data to submit:', JSON.stringify(userData))

      let data
      if (isEdit.value) {
        console.log(`Updating user with ID: ${userForm.id}`)
        data = await updateUser(userForm.id!, userData)
        console.log('Update response:', data)
      } else {
        console.log('Creating new user')
        data = await createUser(userData)
        console.log('Create response:', data)
      }

      if (data.code === 0 || data.code === 200) {
        ElMessage.success(isEdit.value ? '更新成功' : '创建成功')
        dialogVisible.value = false
        await fetchUsers()
      } else {
        ElMessage.error(data.message || (isEdit.value ? '更新失败' : '创建失败'))
        console.error('API返回错误:', data)
      }
    } catch (error: any) {
      console.error('操作失败:', error)
      if (error.response) {
        console.error('Response error:', error.response)
        ElMessage.error(error.response.data?.error || '操作失败')
      } else {
        ElMessage.error('操作失败: ' + (error.message || '未知错误'))
      }
    } finally {
      saveLoading.value = false
    }
  }

  // 保存密码
  const savePassword = async () => {
    if (!passwordFormRef.value) return

    try {
      await passwordFormRef.value.validate()

      passwordLoading.value = true

      // 准备提交的数据
      const userData = {
        password: passwordForm.password
      }

      console.log(`Updating password for user ID: ${passwordForm.id}`)
      const data = await updateUser(passwordForm.id!, userData)
      console.log('Update password response:', data)

      if (data.code === 0 || data.code === 200) {
        ElMessage.success('密码修改成功')
        passwordDialogVisible.value = false
      } else {
        ElMessage.error(data.message || '密码修改失败')
        console.error('API返回错误:', data)
      }
    } catch (error: any) {
      console.error('密码修改失败:', error)
      if (error.response) {
        console.error('Response error:', error.response)
        ElMessage.error(error.response.data?.error || '密码修改失败')
      } else {
        ElMessage.error('密码修改失败: ' + (error.message || '未知错误'))
      }
    } finally {
      passwordLoading.value = false
    }
  }

  // 导入用户
  const handleImportUser = () => {
    importForm.platform_type = 'egovakb'
    importForm.authorization = ''
    importForm.tenant_ids = []
    importDialogVisible.value = true
  }

  // 执行导入
  const importUser = async () => {
    if (!importFormRef.value) return

    try {
      await importFormRef.value.validate()

      importLoading.value = true

      const data = await importPlatformUser({
        platform_type: importForm.platform_type,
        authorization: importForm.authorization,
        tenant_ids: importForm.tenant_ids
      })

      if (data.code === 0 || data.code === 200) {
        ElMessage.success(data.message || '导入成功')
        importDialogVisible.value = false
        await fetchUsers()
      } else {
        ElMessage.error(data.message || '导入失败')
      }
    } catch (error: any) {
      if (error.response) {
        ElMessage.error(error.response.data.error || '导入失败')
      } else {
        ElMessage.error('导入失败: ' + (error.message || '未知错误'))
      }
    } finally {
      importLoading.value = false
    }
  }
</script>

<style scoped>
  .users-container {
    min-height: calc(100vh - 70px);
    padding: 24px;
    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  }

  /* 页面头部样式 */
  .page-header {
    position: relative;
    margin-bottom: 24px;
    overflow: hidden;
    background: linear-gradient(135deg, #4f9cf9 0%, #1e40af 100%);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgb(79 156 249 / 15%);
  }

  .page-header::before {
    position: absolute;
    inset: 0;
    pointer-events: none;
    content: '';
    background: linear-gradient(135deg, rgb(255 255 255 / 10%) 0%, rgb(255 255 255 / 5%) 100%);
  }

  .header-content {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24px 32px;
  }

  .page-title {
    display: flex;
    align-items: center;
  }

  .title-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    margin-right: 16px;
    background: rgb(255 255 255 / 20%);
    backdrop-filter: blur(10px);
    border: 1px solid rgb(255 255 255 / 30%);
    border-radius: 12px;
  }

  .title-icon .el-icon {
    font-size: 24px;
    color: white;
  }

  .title-text h2 {
    margin: 0;
    font-size: 28px;
    font-weight: 700;
    color: white;
    text-shadow: 0 2px 4px rgb(0 0 0 / 10%);
  }

  .subtitle {
    margin: 4px 0 0;
    font-size: 14px;
    font-weight: 400;
    color: rgb(255 255 255 / 80%);
  }

  .header-actions {
    display: flex;
    gap: 12px;
  }

  .action-btn {
    position: relative;
    padding: 12px 24px;
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    backdrop-filter: blur(10px);
    border: none;
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .primary-btn {
    color: white;
    background: rgb(255 255 255 / 20%);
    border: 1px solid rgb(255 255 255 / 30%);
  }

  .primary-btn:hover {
    background: rgb(255 255 255 / 30%);
    box-shadow: 0 8px 25px rgb(0 0 0 / 15%);
    transform: translateY(-2px);
  }

  .success-btn {
    color: white;
    background: rgb(255 255 255 / 15%);
    border: 1px solid rgb(255 255 255 / 25%);
  }

  .success-btn:hover {
    background: rgb(255 255 255 / 25%);
    box-shadow: 0 8px 25px rgb(0 0 0 / 15%);
    transform: translateY(-2px);
  }

  /* 表格卡片样式 */
  .table-card {
    overflow: hidden;
    background: white;
    border: 1px solid rgb(255 255 255 / 80%);
    border-radius: 16px;
    box-shadow: 0 8px 32px rgb(0 0 0 / 8%);
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 24px;
    background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    border-bottom: 1px solid #e2e8f0;
  }

  .card-title {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .card-title .el-icon {
    font-size: 20px;
    color: #4f9cf9;
  }

  .card-title span {
    font-size: 18px;
    font-weight: 600;
    color: #1a202c;
  }

  .user-count {
    padding: 6px 12px;
    font-size: 14px;
    font-weight: 500;
    color: #64748b;
    background: rgb(79 156 249 / 10%);
    border-radius: 20px;
  }

  .card-content {
    padding: 0;
  }

  /* 表格样式 */
  .modern-table {
    border: none;
  }

  :deep(.el-table) {
    background: transparent;
    border: none;
  }

  :deep(.el-table__header-wrapper) {
    background: #f8fafc;
  }

  :deep(.el-table th) {
    padding: 16px 12px;
    font-size: 14px;
    font-weight: 600;
    color: #374151;
    background: #f8fafc !important;
    border: none;
  }

  :deep(.el-table td) {
    padding: 16px 12px;
    border: none;
    border-bottom: 1px solid #f1f5f9;
  }

  :deep(.el-table__row) {
    transition: all 0.3s ease;
  }

  :deep(.el-table__row:hover) {
    background: #f8fafc !important;
    box-shadow: 0 4px 12px rgb(0 0 0 / 5%);
    transform: translateY(-1px);
  }

  /* 表格内容样式 */
  .id-cell {
    display: inline-block;
    min-width: 32px;
    padding: 4px 8px;
    font-weight: 600;
    color: #4f9cf9;
    text-align: center;
    background: rgb(79 156 249 / 10%);
    border-radius: 6px;
  }

  .user-info {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .user-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    font-size: 16px;
    color: white;
    background: linear-gradient(135deg, #4f9cf9 0%, #1e40af 100%);
    border-radius: 50%;
  }

  .username {
    font-weight: 600;
    color: #1a202c;
  }

  .fullname,
  .phone,
  .email {
    font-size: 14px;
    color: #64748b;
  }

  /* 标签样式 */
  .status-tag,
  .admin-tag,
  .platform-tag {
    padding: 4px 12px;
    font-size: 12px;
    font-weight: 500;
    border: none;
    border-radius: 20px;
  }

  /* 操作按钮样式 */
  .action-buttons {
    display: flex;
    gap: 8px;
    justify-content: center;
  }

  .action-btn-small {
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 500;
    border: none;
    border-radius: 8px;
    transition: all 0.3s ease;
  }

  .edit-btn {
    color: #409eff;
    background: rgb(64 158 255 / 10%);
  }

  .edit-btn:hover {
    background: rgb(64 158 255 / 20%);
    transform: translateY(-1px);
  }

  .password-btn {
    color: #e6a23c;
    background: rgb(230 162 60 / 10%);
  }

  .password-btn:hover {
    background: rgb(230 162 60 / 20%);
    transform: translateY(-1px);
  }

  .delete-btn {
    color: #f56c6c;
    background: rgb(245 108 108 / 10%);
  }

  .delete-btn:hover {
    background: rgb(245 108 108 / 20%);
    transform: translateY(-1px);
  }

  /* 对话框样式 */
  :deep(.el-dialog) {
    overflow: hidden;
    border: 1px solid rgb(255 255 255 / 80%);
    border-radius: 16px;
    box-shadow: 0 20px 60px rgb(0 0 0 / 15%);
  }

  :deep(.el-dialog__header) {
    padding: 24px;
    margin: 0;
    background: linear-gradient(135deg, #4f9cf9 0%, #1e40af 100%);
  }

  :deep(.el-dialog__title) {
    font-size: 18px;
    font-weight: 600;
    color: white;
  }

  :deep(.el-dialog__headerbtn) {
    top: 24px;
    right: 24px;
  }

  :deep(.el-dialog__close) {
    font-size: 18px;
    color: white;
  }

  :deep(.el-dialog__body) {
    padding: 32px;
    background: white;
  }

  :deep(.el-dialog__footer) {
    padding: 24px 32px;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
  }

  /* 表单样式 */
  .modern-form {
    margin: 0;
  }

  :deep(.el-form-item__label) {
    font-size: 14px;
    font-weight: 600;
    color: #374151;
  }

  :deep(.el-input__wrapper) {
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    box-shadow: 0 2px 4px rgb(0 0 0 / 2%);
    transition: all 0.3s ease;
  }

  :deep(.el-input__wrapper:hover) {
    border-color: #4f9cf9;
    box-shadow: 0 4px 12px rgb(79 156 249 / 10%);
  }

  :deep(.el-input__wrapper.is-focus) {
    border-color: #4f9cf9;
    box-shadow: 0 0 0 3px rgb(79 156 249 / 10%);
  }

  :deep(.el-select .el-input__wrapper) {
    border-radius: 12px;
  }

  :deep(.el-switch) {
    --el-switch-on-color: #4f9cf9;
  }

  /* 对话框底部按钮 */
  .dialog-footer {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
  }

  .cancel-btn {
    padding: 10px 24px;
    font-weight: 500;
    color: #64748b;
    background: white;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .cancel-btn:hover {
    background: #f8fafc;
    border-color: #cbd5e1;
    transform: translateY(-1px);
  }

  .save-btn {
    padding: 10px 24px;
    font-weight: 600;
    color: white;
    background: linear-gradient(135deg, #4f9cf9 0%, #1e40af 100%);
    border: none;
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .save-btn:hover {
    box-shadow: 0 8px 25px rgb(79 156 249 / 30%);
    transform: translateY(-2px);
  }

  /* 响应式设计 */
  @media (width <= 768px) {
    .users-container {
      padding: 16px;
    }

    .header-content {
      flex-direction: column;
      gap: 16px;
      text-align: center;
    }

    .header-actions {
      justify-content: center;
      width: 100%;
    }

    .action-btn {
      flex: 1;
      max-width: 150px;
    }
  }

  /* 加载动画 */
  :deep(.el-loading-mask) {
    background: rgb(255 255 255 / 90%);
    backdrop-filter: blur(4px);
  }

  :deep(.el-loading-spinner) {
    color: #4f9cf9;
  }

  /* 滚动条样式 */
  :deep(.el-table__body-wrapper)::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  :deep(.el-table__body-wrapper)::-webkit-scrollbar-track {
    background: #f1f5f9;
    border-radius: 3px;
  }

  :deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 3px;
  }

  :deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }

  /* Align the administration page with the application shell. */
  .users-container {
    min-height: auto;
    padding: 0;
    background: transparent;
  }

  .page-header {
    margin-bottom: 16px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-light);
    border-radius: 8px;
    box-shadow: none;
  }

  .page-header::before {
    display: none;
  }

  .header-content {
    padding: 18px 20px;
  }

  .title-icon {
    width: 40px;
    height: 40px;
    margin-right: 12px;
    background: var(--el-color-primary-light-9);
    backdrop-filter: none;
    border: 0;
    border-radius: 8px;
  }

  .title-icon .el-icon {
    font-size: 20px;
    color: var(--el-color-primary);
  }

  .title-text h2 {
    font-size: 20px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    text-shadow: none;
  }

  .subtitle {
    font-size: 14px;
    color: var(--el-text-color-secondary);
  }

  .action-btn {
    padding: 9px 15px;
    font-weight: 500;
    backdrop-filter: none;
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
  }

  .primary-btn,
  .success-btn {
    color: var(--el-color-primary);
    background: var(--el-bg-color);
    border-color: var(--el-border-color);
  }

  .primary-btn:hover,
  .success-btn:hover {
    color: var(--el-color-primary);
    background: var(--el-fill-color-light);
    border-color: var(--el-color-primary-light-5);
    box-shadow: none;
    transform: none;
  }

  .table-card {
    border: 1px solid var(--el-border-color-light);
    border-radius: 8px;
    box-shadow: none;
  }

  .card-header {
    padding: 15px 20px;
    background: var(--el-bg-color);
    border-bottom-color: var(--el-border-color-lighter);
  }

  .card-title .el-icon {
    color: var(--el-color-primary);
  }

  .card-title span {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  .user-count {
    font-weight: 400;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-light);
    border-radius: 4px;
  }

  :deep(.el-table th) {
    padding: 12px;
    font-weight: 600;
    color: var(--el-text-color-regular);
    background: var(--el-fill-color-light) !important;
  }

  :deep(.el-table td) {
    padding: 12px;
  }

  :deep(.el-table__row:hover) {
    box-shadow: none;
    transform: none;
  }

  .id-cell {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 4px;
  }

  .user-avatar {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  .username {
    font-weight: 500;
    color: var(--el-text-color-primary);
  }

  .fullname,
  .phone,
  .email {
    color: var(--el-text-color-regular);
  }

  .status-tag,
  .admin-tag,
  .platform-tag {
    padding: 2px 8px;
    border-radius: 4px;
  }

  .action-btn-small {
    padding: 4px 6px;
    border-radius: 4px;
    transition: color 0.2s ease;
  }

  .edit-btn,
  .password-btn,
  .delete-btn {
    color: var(--el-color-primary);
    background: transparent;
  }

  .edit-btn:hover,
  .password-btn:hover,
  .delete-btn:hover {
    background: transparent;
    transform: none;
  }

  :deep(.el-dialog) {
    border: 1px solid var(--el-border-color-light);
    border-radius: 8px;
    box-shadow: var(--el-box-shadow);
  }

  :deep(.el-dialog__header) {
    padding: 18px 20px;
    background: var(--el-bg-color);
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  :deep(.el-dialog__title) {
    font-size: 16px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }

  :deep(.el-dialog__headerbtn) {
    top: 18px;
    right: 20px;
  }

  :deep(.el-dialog__close) {
    color: var(--el-text-color-secondary);
  }

  :deep(.el-dialog__body) {
    padding: 22px 20px;
  }

  :deep(.el-dialog__footer) {
    padding: 14px 20px;
    background: var(--el-fill-color-lighter);
    border-top: 1px solid var(--el-border-color-lighter);
  }

  :deep(.el-form-item__label) {
    font-weight: 500;
    color: var(--el-text-color-regular);
  }

  :deep(.el-input__wrapper) {
    border-radius: 4px;
    box-shadow: 0 0 0 1px var(--el-border-color) inset;
  }

  :deep(.el-input__wrapper:hover) {
    box-shadow: 0 0 0 1px var(--el-border-color-hover) inset;
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;
  }

  :deep(.el-select .el-input__wrapper) {
    border-radius: 4px;
  }

  :deep(.el-switch) {
    --el-switch-on-color: var(--el-color-primary);
  }

  .cancel-btn,
  .save-btn {
    padding: 9px 16px;
    font-weight: 400;
    border-radius: 4px;
    transition: none;
  }

  .cancel-btn:hover,
  .save-btn:hover {
    box-shadow: none;
    transform: none;
  }

  .save-btn {
    background: var(--el-color-primary);
    border: 1px solid var(--el-color-primary);
  }

  :deep(.el-loading-mask) {
    background: var(--el-mask-color-extra-light);
    backdrop-filter: none;
  }

  :deep(.el-loading-spinner) {
    color: var(--el-color-primary);
  }
</style>
