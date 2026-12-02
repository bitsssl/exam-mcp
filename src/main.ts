import App from './App.vue'
import { createApp } from 'vue'
import { initStore } from './store'                 // Store
import { initRouter } from './router'               // Router
import language from './locales'                    // 国际化
import '@styles/core/tailwind.css'                  // tailwind
import '@styles/index.scss'                         // 样式
import '@utils/sys/console.ts'                      // 控制台输出内容
import { setupGlobDirectives } from './directives'
import { setupErrorHandle } from './utils/sys/error-handle'
import { cleanupLegacyPackageCacheOnce } from './utils/local-scoring-package'

// 启动即清理旧版整包本地缓存（一次性，见 local-scoring-package 内注释）：
// 必须先于任何页面数据加载执行，避免巨型缓存记录反序列化导致闪退
cleanupLegacyPackageCacheOnce()

document.addEventListener(
  'touchstart',
  function () {},
  { passive: false }
)

const app = createApp(App)
initStore(app)
initRouter(app)
setupGlobDirectives(app)
setupErrorHandle(app)

app.use(language)
app.mount('#app')