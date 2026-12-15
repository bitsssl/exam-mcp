import api, { apiPrefix } from './index'

interface BackendResponse<T> {
  code: number
  message?: string
  data: T
}

interface BackendUser {
  user_id: number
  username: string
  fullname?: string
  phone?: string
  email?: string
  avatar?: string
  is_admin?: boolean
  status?: string
}

export async function fetchLogin(params: Api.Auth.LoginParams): Promise<Api.Auth.LoginResponse> {
  let body: BackendResponse<{ token: string }>
  try {
    const response = await api.post<BackendResponse<{ token: string }>>(`${apiPrefix}/auth/login`, {
      username: params.userName,
      password: params.password
    })
    body = response.data
  } catch (error: any) {
    // 后端登录失败返回 401/403 及明确 message（如"该账号已被禁用，请联系管理员"），
    // Axios 会对非 2xx 直接抛错，这里把后端 message 还原成页面可读的错误
    body = error?.response?.data
    if (!body || typeof body.message !== 'string' || !body.message) {
      throw new Error('登录失败，请检查网络或稍后重试')
    }
  }
  if (body.code !== 0 || !body.data?.token) {
    throw new Error(body.message || '用户名或密码错误')
  }
  return { token: `Bearer ${body.data.token}`, refreshToken: '' }
}

export async function fetchGetUserInfo(): Promise<Api.Auth.UserInfo> {
  const response = await api.get<BackendResponse<BackendUser>>(`${apiPrefix}/auth/current-user`)
  const body = response.data
  if (body.code !== 0 || !body.data) {
    throw new Error(body.message || '获取用户信息失败')
  }
  const user = body.data
  return {
    userId: Number(user.user_id),
    userName: user.username,
    email: user.email || '',
    avatar: user.avatar || '',
    roles: user.is_admin ? ['R_SUPER', 'R_ADMIN'] : ['R_USER'],
    buttons: [],
    isAdmin: Boolean(user.is_admin),
    fullname: user.fullname || user.username,
    phone: user.phone || '',
    status: user.status || 'enabled'
  } as Api.Auth.UserInfo
}
