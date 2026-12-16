<template>
  <main class="temporary-trial-page">
    <el-card shadow="never" class="trial-result-card">
      <template #header>
        <div class="page-heading">
          <div>
            <h1
              >试阅评分结果<span v-if="contextSuffix" class="header-context-scope"
                >（{{ contextSuffix }}）</span
              ></h1
            >
          </div>
          <div class="heading-actions">
            <el-statistic
              v-if="currentQuestion"
              class="top-average-stat"
              title="本题平均分"
              :value="averageScore"
              :precision="2"
            >
              <template #suffix
                ><span v-if="currentQuestion?.max_score != null"
                  >/ {{ currentQuestion.max_score }}</span
                ></template
              >
            </el-statistic>
            <el-button
              class="export-excel-button"
              type="primary"
              :icon="Download"
              @click="exportExcel"
              >导出 Excel 表格</el-button
            >
            <el-button :icon="Download" type="primary" @click="exportJson">导出评分 JSON</el-button>
            <el-button type="primary" :icon="Document" @click="exportReport"
              >导出试阅报告</el-button
            >
            <el-button @click="$emit('back')">返回</el-button>
          </div>
        </div>
      </template>

      <div v-if="currentStudent" class="result-content">
        <div class="trial-split-layout">
          <section class="score-panel" aria-label="试阅评分结果">
            <div class="panel-heading score-panel-heading">
              <div>
                <span class="panel-eyebrow">评分结果</span>
                <h2>{{ currentStudent.student_no || '当前考生' }}</h2>
              </div>
              <div class="student-navigation student-navigation-top">
                <el-button
                  size="small"
                  :icon="ArrowLeft"
                  :disabled="currentIndex <= 0"
                  @click="currentIndex -= 1"
                  >上一位考生</el-button
                >
                <span>{{ currentIndex + 1 }} / {{ studentRows.length }} 位</span>
                <el-button
                  size="small"
                  :icon="ArrowRight"
                  :disabled="currentIndex >= studentRows.length - 1"
                  @click="currentIndex += 1"
                  >下一位考生</el-button
                >
              </div>
            </div>
            <div class="score-details">
              <div class="score-line">
                <span class="score-label">得分</span>
                <strong class="score-value">{{
                  currentScore === null
                    ? '评分失败或未返回分数'
                    : `${currentScore}${currentQuestion.max_score == null ? '' : ` / ${currentQuestion.max_score}`}`
                }}</strong>
              </div>
              <div class="comment-line">
                <span class="score-label">评语</span>
                <div class="comment-text">{{
                  currentComment || currentQuestion.error || '暂无评语'
                }}</div>
              </div>
            </div>

            <el-alert
              v-if="currentQuestion.error"
              class="result-error"
              type="error"
              :closable="false"
              show-icon
              :title="currentQuestion.error"
            />
          </section>

          <section class="question-panel" aria-label="当前考生试题">
            <div class="question-navigation" v-if="currentStudent.questions.length > 1">
              <span>本考生题目</span>
              <el-button
                size="small"
                :icon="ArrowLeft"
                :disabled="questionIndex <= 0"
                @click="questionIndex -= 1"
                >上一题</el-button
              >
              <span class="question-position"
                >{{ questionIndex + 1 }} / {{ currentStudent.questions.length }}</span
              >
              <el-button
                size="small"
                :icon="ArrowRight"
                :disabled="questionIndex >= currentStudent.questions.length - 1"
                @click="questionIndex += 1"
                >下一题</el-button
              >
            </div>
            <div class="question-body">
              <div class="question-block">
                <div class="block-label">题目</div>
                <div class="question-text"
                  ><strong
                    >Q{{ currentQuestion?.question_no || currentQuestion?.question_label }}</strong
                  ><br />{{ currentQuestionStem || '暂无题目内容' }}</div
                >
              </div>
              <div v-if="currentTextAnswerRows.length" class="question-block answer-block">
                <div class="block-label">答案结果文本</div>
                <div class="answer-text">{{ currentTextAnswerText }}</div>
              </div>
              <div v-else-if="currentAnswerText" class="question-block answer-block">
                <div class="block-label">答案结果文本</div>
                <div class="answer-text">{{ currentAnswerText }}</div>
              </div>
              <div v-if="displayAnswerFileNames.length" class="question-block answer-files-block">
                <div class="block-label">答案结果文件</div>
                <div class="answer-file-list">
                  <div
                    v-for="fileName in displayAnswerFileNames"
                    :key="fileName"
                    class="answer-file-item"
                  >
                    {{ fileName }}
                  </div>
                </div>
              </div>
              <div v-if="standardSections.reference" class="question-block answer-block">
                <div class="block-label">参考答案</div>
                <div class="answer-text">{{ standardSections.reference }}</div>
              </div>
              <div v-if="standardSections.criteria" class="question-block standard-block">
                <div class="block-label">评分标准</div>
                <div class="standard-text">{{ standardSections.criteria }}</div>
              </div>
              <div
                v-if="
                  !standardSections.reference &&
                  !standardSections.criteria &&
                  currentQuestionStandard
                "
                class="question-block standard-block"
              >
                <div class="block-label">评阅标准</div>
                <div class="standard-text">{{ currentQuestionStandard }}</div>
              </div>
            </div>
          </section>
        </div>
      </div>
      <el-empty v-else description="暂无试阅评分结果" />
    </el-card>
  </main>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { ArrowLeft, ArrowRight, Document, Download } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import {
    AlignmentType,
    BorderStyle,
    Document as WordDocument,
    Packer,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    VerticalAlign,
    WidthType
  } from 'docx'
  import * as XLSX from 'xlsx'

  defineEmits<{ back: [] }>()
  import { fetchScoringContextNames } from '@/utils/scoring-context'
  import { stripEmbeddedImageMarkers } from '@/utils/scoring-package'

  const props = defineProps<{
    rows: Array<Record<string, any>>
    /** 文本作答内容行（按 考生号__题号 索引）：来自归属结果的抽取字段，由父页面传入 */
    textAnswerRows?: Record<string, Array<import('@/utils/assignment-files').AssignmentTextRow>>
    /** 是否为文本卷（包内任一考生抽到文本内容）：文本卷不显示考生答案材料块 */
    isTextPackage?: boolean
    /** 归属上下文：当前临时结果来自哪个科目/考试/试卷包 */
    subjectId?: number | string
    examId?: number | string
    packageId?: number | string
  }>()
  // 页面标题括号里只保留考试名；导出文件与报告标题用试卷包名
  const contextSuffix = ref('')
  const exportBaseName = ref('')
  const reportTitle = ref('')
  watch(
    () => [props.subjectId, props.examId, props.packageId],
    async () => {
      const { examName, packageName } = await fetchScoringContextNames(
        props.subjectId,
        props.examId,
        props.packageId
      )
      if (examName) {
        contextSuffix.value = examName
      }
      if (packageName) {
        exportBaseName.value = packageName
        reportTitle.value = packageName
      }
    },
    { immediate: true }
  )
  const currentIndex = ref(0)
  const questionIndex = ref(0)
  // 考生行统一按考号升序（数字感知）：后端记录按评分时间倒序返回，
  // 直接用会让展示与三类导出（Excel/JSON/试阅报告）都变成"从后往前"
  const sourceRows = computed(() =>
    (props.rows || []).slice().sort((left, right) =>
      String(left.student_no || '').localeCompare(String(right.student_no || ''), undefined, {
        numeric: true
      })
    )
  )
  const questionRows = computed(() => {
    const groups = new Map<string, Array<Record<string, any>>>()
    sourceRows.value.forEach((row) => {
      const key = `${row.student_no || ''}__${row.question_no || row.question_label || ''}`
      groups.set(key, [...(groups.get(key) || []), row])
    })
    return [...groups.values()].map((group) => {
      if (group.length === 1) return group[0]
      const scores = group
        .map((row) => extractScore(row.result))
        .filter((score): score is number => score !== null)
      const comments = [
        ...new Set(
          group
            .map(
              (row) =>
                extractComment(
                  row.result,
                  0,
                  String(row.question_no || row.question_label || '')
                ) ||
                row.error ||
                ''
            )
            .filter(Boolean)
        )
      ]
      return {
        ...group[0],
        answer_text: group.map((row) => String(row.answer_text || '').trim()).find(Boolean) || '',
        result: {
          score: scores.length
            ? Number(scores.reduce((sum, score) => sum + score, 0).toFixed(2))
            : null,
          comment: comments.join('\n'),
          service_results: group.map((row) => ({
            service_uuid: row.service_uuid,
            result: row.result,
            error: row.error
          }))
        },
        error: group.every((row) => row.error)
          ? group
              .map((row) => row.error)
              .filter(Boolean)
              .join('\n')
          : undefined
      }
    })
  })
  // 按考生聚合后的行集，与同名 prop（原始行）区分，避免 vue/no-dupe-keys
  const studentRows = computed(() => {
    const students = new Map<string, Array<Record<string, any>>>()
    questionRows.value.forEach((row) => {
      const studentNo = String(row.student_no || '未标识考生')
      students.set(studentNo, [...(students.get(studentNo) || []), row])
    })
    return [...students.entries()].map(([student_no, questions]) => ({ student_no, questions }))
  })
  const currentStudent = computed(() => studentRows.value[currentIndex.value])
  const currentQuestion = computed(() => currentStudent.value?.questions[questionIndex.value])
  watch(currentIndex, () => {
    questionIndex.value = 0
  })
  const currentQuestionParts = computed(() => {
    const text = String(currentQuestion.value?.question_text || '').trim()
    const marker = text.search(/\n\n【(?:试阅采用的评阅标准|本题评阅标准)】\n?/)
    if (marker < 0) return { stem: text, standard: '' }
    const standardStart = text.indexOf('【', marker + 2)
    return {
      stem: text.slice(0, marker).trim(),
      standard: text.slice(standardStart).trim()
    }
  })
  const currentQuestionStem = computed(() => {
    // 题目段只保留题干：把拼装在后面的「作答：…」文本剥离，避免答卷
    // 文档转换出的材料文字混进题目展示区。
    const stem = currentQuestionParts.value.stem
    return stem.split(/\n作答[:：]/)[0].trim()
  })
  const currentQuestionStandard = computed(() => currentQuestionParts.value.standard)
  // 评阅标准文本拆分：参考答案与评分标准分块展示（按“参考答案：”“评分标准：”
  // 两个分段标记切分），没有明确分段标记时回退整块显示
  const standardSections = computed(() => {
    const text = String(currentQuestionStandard.value || '')
    if (!text) return { reference: '', criteria: '' }
    const body = text.replace(/^【[^】]*】\s*/, '')
    const criteriaMatch = body.match(/评分标准[:：]([\s\S]*)$/)
    if (!criteriaMatch) return { reference: body.trim(), criteria: '' }
    const reference = body
      .slice(0, criteriaMatch.index)
      .replace(/^参考答案[:：]\s*/, '')
      .trim()
    return { reference, criteria: criteriaMatch[1].trim() }
  })
  const currentAnswerText = computed(() =>
    stripEmbeddedImageMarkers(currentQuestion.value?.answer_text)
  )
  // 文本作答内容行：考生号__题号 与分组键一致
  const currentTextAnswerRows = computed(() => {
    const current = currentQuestion.value
    if (!current) return []
    const key = `${String(current.student_no || '').trim()}__${String(current.question_no || current.question_label || '').trim()}`
    return props.textAnswerRows?.[key] || []
  })
  // 文本作答直接放文本内容：每行答案用"；"隔开（与导出 JSON 口径一致）
  const currentTextAnswerText = computed(() =>
    currentTextAnswerRows.value.map(({ content }) => content).join('；')
  )
  // 文本卷判定：包内任一考生抽到文本内容即为文本卷——文本卷不显示
  // 「考生答案」材料块，答案结果文件固定为"无"（评分请求已不再携带
  // 杂项文件；个别未填答案的考生也不该显示材料文字）。
  const hasAnyTextAnswerRows = computed(
    () =>
      Boolean(props.isTextPackage) ||
      Object.values(props.textAnswerRows || {}).some((rows) => rows.length)
  )
  const displayAnswerFileNames = computed(() =>
    hasAnyTextAnswerRows.value ? [] : currentAnswerFileNames.value
  )
  const currentAnswerFileNames = computed(() => {
    const value =
      currentQuestion.value?.answer_file_names ||
      currentQuestion.value?.answer_files ||
      currentQuestion.value?.answer_result_files
    const values = Array.isArray(value)
      ? value
      : value && typeof value === 'object'
        ? Object.values(value)
        : []
    return [
      ...new Set(
        values
          .map((item: any) => {
            if (typeof item === 'string') return item.trim()
            return String(
              item?.fileName ||
                item?.file_name ||
                item?.name ||
                item?.relative_path ||
                item?.path ||
                ''
            ).trim()
          })
          .filter(Boolean)
      )
    ]
  })
  const scoreForRow = (row: Record<string, any>) => {
    const score = extractScore(row.result)
    const maxScore = Number(row.max_score)
    return score !== null && Number.isFinite(maxScore) && maxScore >= 0
      ? Math.min(score, maxScore)
      : score
  }
  const scores = computed(() =>
    questionRows.value
      .filter(
        (row) =>
          String(row.question_no || row.question_label || '') ===
          String(currentQuestion.value?.question_no || currentQuestion.value?.question_label || '')
      )
      .map(scoreForRow)
      .filter((score): score is number => score !== null)
  )
  const averageScore = computed(() =>
    scores.value.length
      ? Number(
          (scores.value.reduce((sum, score) => sum + score, 0) / scores.value.length).toFixed(2)
        )
      : 0
  )
  const currentScore = computed(() =>
    currentQuestion.value ? scoreForRow(currentQuestion.value) : null
  )
  const currentComment = computed(() =>
    currentQuestion.value
      ? extractComment(
          currentQuestion.value.result,
          0,
          String(currentQuestion.value?.question_no || currentQuestion.value?.question_label || '')
        ) ||
        String(
          currentQuestion.value.grading_desc ||
            currentQuestion.value.grading_record?.grading_desc ||
            ''
        ).trim()
      : ''
  )

  function extractScore(value: any, depth = 0): number | null {
    if (depth > 5 || value == null) return null
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string') {
      const text = value.trim()
      const direct = Number(text)
      if (text && Number.isFinite(direct)) return direct
      try {
        return extractScore(JSON.parse(text), depth + 1)
      } catch {
        return null
      }
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const score = extractScore(item, depth + 1)
        if (score !== null) return score
      }
      return null
    }
    if (typeof value === 'object') {
      for (const key of ['score', '得分', '总分', '分数', 'final_score', 'total_score']) {
        if (value[key] !== undefined) {
          const score = extractScore(value[key], depth + 1)
          if (score !== null) return score
        }
      }
      for (const key of [
        'score_data',
        'result',
        'data',
        'output',
        'evaluation',
        'response',
        'content'
      ]) {
        if (value[key] !== undefined) {
          const score = extractScore(value[key], depth + 1)
          if (score !== null) return score
        }
      }
    }
    return null
  }

  function extractComment(value: any, depth = 0, questionNo = ''): string {
    if (depth > 5 || value == null) return ''
    if (typeof value === 'string') {
      try {
        return extractComment(JSON.parse(value), depth + 1, questionNo) || value
      } catch {
        return value
      }
    }
    if (Array.isArray(value))
      return value
        .map((item) => extractComment(item, depth + 1, questionNo))
        .filter(Boolean)
        .join('\n')
    if (typeof value === 'object') {
      // 编排类信封（模块29等）的扣分项带 item 标记（"2.1"/"2.2"）：只采集
      // 本题的扣分评语——整题信封里所有小题的扣分混在一起，不能串到每道小题
      const deductions = value.deductions
      if (questionNo && Array.isArray(deductions) && deductions.length) {
        // 信封扣分项带 item 标记时严格按题过滤：本题没有扣分项（满分）
        // 评语即为空——评语只列扣分项；无标记的旧信封沿用原合并逻辑
        const marked = deductions.filter(
          (d) => d && typeof d === 'object' && String(d.item || '').trim()
        )
        if (marked.length) {
          const own = deductions
            .filter((d) => d && typeof d === 'object' && String(d.item || '').trim() === questionNo)
            .map((d) => String(d.reason || '').trim())
            .filter(Boolean)
          return own.join('\n')
        }
      }
      for (const key of [
        'comment',
        'comments',
        'grading_desc',
        'grading_reason',
        'score_reason',
        'reasoning',
        'explanation',
        'remark',
        '评语',
        '评分说明',
        '评分理由',
        '说明',
        'feedback',
        'reason',
        '评价'
      ]) {
        const text = value[key]
        if (typeof text === 'string' && text.trim()) return text.trim()
      }
      // MCP 评分信封通常把逐项评语放在 items/deductions 中，
      // 不能只查顶层 comment，否则 1.1 这类结果会显示“暂无评语”。
      // 注意：details 是新版模块30的推演过程字段（reason），不是评语，不采集。
      const nestedComments: string[] = []
      for (const key of [
        'score_data',
        'result',
        'data',
        'output',
        'evaluation',
        'response',
        'content',
        'items',
        'deductions',
        'service_results'
      ]) {
        if (value[key] !== undefined) {
          const comment = extractComment(value[key], depth + 1, questionNo)
          if (comment) nestedComments.push(comment)
        }
      }
      return [...new Set(nestedComments)].join('\n')
    }
    return ''
  }

  const getExportQuestionParts = (row: Record<string, any>) => {
    const text = String(row.question_text || '').trim()
    const marker = text.search(/\n\n【(?:试阅采用的评阅标准|本题评阅标准)】\n?/)
    const stem = marker >= 0 ? text.slice(0, marker).trim() : text
    const standard =
      marker >= 0
        ? text
            .slice(text.indexOf('【', marker + 2))
            .trim()
            .replace(/^【(?:试阅采用的评阅标准|本题评阅标准)】\s*/, '')
        : ''
    const questionMarker = stem.indexOf('题目：')
    const answerMarker = stem.indexOf('\n作答：', questionMarker >= 0 ? questionMarker : 0)
    const questionText =
      questionMarker >= 0
        ? stem
            .slice(questionMarker + '题目：'.length, answerMarker >= 0 ? answerMarker : undefined)
            .trim()
        : stem
    // 标准块原本是「参考答案：…评分标准：…」整段，拆开后参考答案单独成段，
    // 排在评阅标准上方；「评分标准：」前缀由导出字段名（标准/评阅标准）表达，
    // 内容里不再重复保留；没有「评分标准」分节时整段归入参考答案。
    let referenceAnswer = ''
    let scoringStandard = standard.replace(/^评分标准[:：]\s*/, '')
    if (/^参考答案[:：]/.test(standard)) {
      const splitMarker = standard.search(/评分标准[:：]/)
      if (splitMarker >= 0) {
        referenceAnswer = standard.slice('参考答案：'.length, splitMarker).trim()
        scoringStandard = standard
          .slice(splitMarker)
          .replace(/^评分标准[:：]\s*/, '')
          .trim()
      } else {
        referenceAnswer = standard.replace(/^参考答案[:：]/, '').trim()
        scoringStandard = ''
      }
    }
    return { questionText, referenceAnswer, standard: scoringStandard }
  }

  // 考生答案（导出 Excel 与导出试阅报告共用）：
  // 1. 文本卷优先取归属抽取的字段内容（分号隔开）；
  // 2. 否则取本行作答文本 answer_text；
  // 3. 若无作答文本且非文本卷，回退列出考生的结果文件名，或从题文「作答：…」段兜底提取。
  const getAnswerForRow = (row: Record<string, any>) => {
    const studentNo = String(row.student_no || '').trim()
    const questionNo = String(row.question_no || row.question_label || '').trim()
    const key = `${studentNo}__${questionNo}`
    const textRows = props.textAnswerRows?.[key] || []
    if (textRows.length) return textRows.map(({ content }) => content).join('；')
    const text = stripEmbeddedImageMarkers(row.answer_text)
    if (text) return text
    if (!hasAnyTextAnswerRows.value) {
      // 文件作答卷（如 33A）：没有文本答案时列出考生的结果文件名
      const value = row.answer_file_names || row.answer_files || row.answer_result_files
      const values = Array.isArray(value)
        ? value
        : value && typeof value === 'object'
          ? Object.values(value)
          : []
      const fileNames = [
        ...new Set(
          values
            .map((item: any) => {
              if (typeof item === 'string') return item.trim()
              return String(
                item?.fileName ||
                  item?.file_name ||
                  item?.name ||
                  item?.relative_path ||
                  item?.path ||
                  ''
              ).trim()
            })
            .filter(Boolean)
        )
      ]
      if (fileNames.length) return fileNames.join('；')
      // 兜底：部分单题请求未单独保留 answer_text，但拼装题文中带有「作答：…」段
      const rawQuestionText = String(row.question_text || '').trim()
      const marker = rawQuestionText.search(/\n\n【(?:试阅采用的评阅标准|本题评阅标准)】\n?/)
      const stemPart = marker >= 0 ? rawQuestionText.slice(0, marker).trim() : rawQuestionText
      const answerMatch = stemPart.match(/\n作答[:：]([\s\S]*)$/)
      if (answerMatch) {
        const fallbackAnswer = stripEmbeddedImageMarkers(answerMatch[1])
        if (fallbackAnswer) return fallbackAnswer
      }
    }
    return ''
  }

  function exportExcel() {
    // 题干：从拼装题文（含评阅标准块与“作答：…”段）里剥出题干本身
    const stemForRow = (row: Record<string, any>) => {
      const text = String(row.question_text || '').trim()
      const marker = text.search(/\n\n【(?:试阅采用的评阅标准|本题评阅标准)】\n?/)
      const stem = marker >= 0 ? text.slice(0, marker).trim() : text
      return stem.split(/\n作答[:：]/)[0].trim()
    }
    const data = questionRows.value.map((row) => {
      const questionNo = String(row.question_no || row.question_label || '').trim()
      return {
        考生号: row.student_no || '',
        题号: row.question_no || '',
        题干: stemForRow(row),
        考生答案: getAnswerForRow(row),
        得分: extractScore(row.result) ?? '',
        评语:
          extractComment(row.result, 0, questionNo) ||
          row.grading_desc ||
          row.grading_record?.grading_desc ||
          row.error ||
          ''
      }
    })
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(data), '试阅结果')
    XLSX.writeFile(
      workbook,
      `${exportBaseName.value || contextSuffix.value || '临时试阅评分结果'}（试阅）.xlsx`
    )
  }

  function exportJson() {
    const exportRows = questionRows.value.map((row) => {
      const parts = getExportQuestionParts(row)
      return {
        考号: String(row.student_no || '').trim(),
        题号: String(row.question_no || row.question_label || '').trim(),
        题干: parts.questionText,
        参考答案: parts.referenceAnswer,
        标准: parts.standard,
        考生答案: getAnswerForRow(row),
        得分: extractScore(row.result),
        评语:
          extractComment(row.result) ||
          String(row.grading_desc || row.grading_record?.grading_desc || row.error || '').trim()
      }
    })
    const grouped = new Map<string, Array<Omit<(typeof exportRows)[number], '考号'>>>()
    exportRows.forEach((row) => {
      const studentNo = row.考号
      const questions = grouped.get(studentNo) || []
      const { 考号: _studentNo, ...question } = row
      questions.push(question)
      grouped.set(studentNo, questions)
    })
    const data = [...grouped.entries()]
      .sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
      .map(([studentNo, questions]) => ({
        考号: studentNo,
        题目: questions.sort((left, right) =>
          left.题号.localeCompare(right.题号, undefined, { numeric: true })
        )
      }))
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8'
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${exportBaseName.value || contextSuffix.value || '临时试阅评分结果'}（试阅）.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  // 考生得分和评语用小表格框起来，其余内容保持纯文字
  const reportBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' },
    insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' },
    insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'D9E2F3' }
  }

  const reportCellParagraphs = (value: unknown, bold = false) => {
    const lines = String(value ?? '').split(/\r?\n/)
    return (lines.length ? lines : ['']).map(
      (line) =>
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: line || ' ', bold, font: 'Microsoft YaHei', size: 21 })]
        })
    )
  }

  const reportCell = (value: unknown, options: { label?: boolean; width?: number } = {}) =>
    new TableCell({
      width: options.width ? { size: options.width, type: WidthType.PERCENTAGE } : undefined,
      shading: options.label ? { type: ShadingType.CLEAR, fill: 'EEF4FB' } : undefined,
      verticalAlign: VerticalAlign.CENTER,
      borders: reportBorders,
      children: reportCellParagraphs(value, Boolean(options.label))
    })

  const reportFieldTable = (fields: Array<[string, unknown]>) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: reportBorders,
      rows: fields.map(
        ([label, value]) =>
          new TableRow({
            children: [
              reportCell(label, { label: true, width: 18 }),
              reportCell(value, { width: 82 })
            ]
          })
      )
    })

  const downloadDocx = async (doc: WordDocument) => {
    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${exportBaseName.value || contextSuffix.value || '临时试阅评分结果'}（试阅）.docx`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async function exportReport() {
    const reportRows = questionRows.value.map((row) => {
      const parts = getExportQuestionParts(row)
      const score = extractScore(row.result)
      const questionNo = String(row.question_no || row.question_label || '').trim()
      const legacyStandard = String(row.standard || row.grading_criteria || '').trim()
      return {
        studentNo: String(row.student_no || '').trim() || '未标识考生',
        questionNo,
        questionText: parts.questionText || '暂无题目内容',
        referenceAnswer: parts.referenceAnswer,
        standard: parts.standard || (parts.referenceAnswer ? '' : legacyStandard) || '暂无评阅标准',
        score,
        maxScore: row.max_score,
        comment:
          extractComment(row.result, 0, questionNo) ||
          String(row.grading_desc || row.grading_record?.grading_desc || row.error || '').trim() ||
          '暂无评语',
        answer: getAnswerForRow(row) || '无'
      }
    })

    // 按题组织：一道题写完（题目 → 评阅标准 → 各考生得分评语）再写下一道
    const questionGroups = new Map<string, typeof reportRows>()
    reportRows.forEach((row) => {
      questionGroups.set(row.questionNo, [...(questionGroups.get(row.questionNo) || []), row])
    })
    const sortedQuestions = [...questionGroups.entries()].sort(([left], [right]) =>
      left.localeCompare(right, undefined, { numeric: true })
    )

    // 纯文字排版：加粗标签 + 正文（支持多行），不用表格框起来
    const reportLabeledParagraph = (
      label: string,
      value: string,
      spacing: { before?: number; after?: number } = {}
    ) => {
      const lines = String(value ?? '').split(/\r?\n/)
      return new Paragraph({
        spacing: { after: 80, ...spacing },
        children: [
          new TextRun({ text: `${label}：`, bold: true, font: 'Microsoft YaHei', size: 21 }),
          ...lines.map(
            (line, index) =>
              new TextRun({
                text: line || ' ',
                font: 'Microsoft YaHei',
                size: 21,
                break: index > 0 ? 1 : undefined
              })
          )
        ]
      })
    }

    // 报告标题用试卷包名（如：大学信息技术202611-A）；副标题带试阅份数与题号清单
    const reportHeading =
      reportTitle.value || exportBaseName.value || contextSuffix.value || '试阅评分报告'
    const questionLabels = sortedQuestions.map(([questionNo]) => `Q${questionNo}`).join('、')
    const children: Array<Paragraph | Table> = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 160 },
        children: [
          new TextRun({ text: reportHeading, bold: true, font: 'Microsoft YaHei', size: 32 })
        ]
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 360 },
        children: [
          new TextRun({
            text: `试阅份数：${studentRows.value.length}\u3000\u3000试阅题目：${questionLabels || '无'}`,
            font: 'Microsoft YaHei',
            size: 21
          })
        ]
      })
    ]

    sortedQuestions.forEach(([questionNo, rows], questionIndex) => {
      const first = rows[0]
      children.push(
        new Paragraph({
          spacing: { before: questionIndex === 0 ? 120 : 360, after: 120 },
          children: [
            new TextRun({
              text: `题目 Q${questionNo}`,
              bold: true,
              font: 'Microsoft YaHei',
              size: 26
            })
          ]
        })
      )
      children.push(reportLabeledParagraph('题目', first.questionText))
      if (first.referenceAnswer) {
        children.push(reportLabeledParagraph('参考答案', first.referenceAnswer))
      }
      children.push(reportLabeledParagraph('评阅标准', first.standard, { after: 160 }))
      children.push(
        new Paragraph({
          spacing: { before: 160, after: 100 },
          children: [
            new TextRun({ text: '试阅考生', bold: true, font: 'Microsoft YaHei', size: 22 })
          ]
        })
      )
      rows
        .slice()
        .sort((left, right) =>
          left.studentNo.localeCompare(right.studentNo, undefined, { numeric: true })
        )
        .forEach((row) => {
          children.push(reportLabeledParagraph('考号', row.studentNo, { after: 60 }))
          children.push(
            reportFieldTable([
              [
                '得分',
                row.score === null
                  ? '未返回'
                  : `${row.score}${row.maxScore == null ? '' : ` / ${row.maxScore}`}`
              ],
              ['评语', row.comment],
              ['考生答案', row.answer]
            ])
          )
          children.push(
            new Paragraph({
              spacing: { after: 120 },
              children: [new TextRun({ text: '', size: 2 })]
            })
          )
        })
    })

    try {
      const doc = new WordDocument({
        styles: {
          default: {
            document: {
              run: { font: 'Microsoft YaHei', size: 21 },
              paragraph: { spacing: { after: 100 } }
            }
          }
        },
        sections: [
          {
            properties: {
              page: {
                margin: { top: 900, right: 900, bottom: 900, left: 900 }
              }
            },
            children
          }
        ]
      })
      await downloadDocx(doc)
    } catch (error) {
      console.error('导出试阅评分报告失败', error)
      ElMessage.error('导出试阅评分报告失败，请稍后重试')
    }
  }
</script>

<style scoped>
  .temporary-trial-page {
    box-sizing: border-box;
    width: 100%;
    min-height: 100vh;
    padding: 28px 32px;
    background: #f4f6f9;
  }

  .trial-result-card {
    box-sizing: border-box;
    width: 100%;
    min-height: calc(100vh - 56px);
    margin: 0;
  }

  .page-heading,
  .heading-actions,
  .result-overview,
  .question-info,
  .student-navigation {
    display: flex;
    align-items: center;
  }

  .page-heading,
  .result-overview {
    gap: 20px;
    justify-content: space-between;
  }

  .page-heading h1 {
    margin: 0;
    font-size: 22px;
    color: var(--el-text-color-primary);
  }

  .header-context-scope {
    font-size: inherit;
    font-weight: inherit;
    color: inherit;
  }

  .page-heading p {
    margin: 7px 0 0;
    color: var(--el-text-color-secondary);
  }

  .heading-actions,
  .question-info {
    flex-wrap: wrap;
    gap: 10px;
  }

  .top-average-stat {
    min-width: 108px;
    margin-right: 2px;
    text-align: right;
  }

  .top-average-stat :deep(.el-statistic__head) {
    margin-bottom: 2px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .top-average-stat :deep(.el-statistic__content) {
    font-size: 18px;
    font-weight: 700;
    color: var(--el-color-primary);
  }

  .export-excel-button {
    margin-left: 12px;
  }

  /* 得分面板在左（大），题目面板在右（小），比例不变 */
  .trial-split-layout {
    display: grid;
    grid-template-columns: minmax(440px, 1.35fr) minmax(300px, 0.9fr);
    gap: 20px;
    align-items: stretch;
  }

  .question-panel,
  .score-panel {
    box-sizing: border-box;
    min-width: 0;
    padding: 22px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 12px;
  }

  .question-panel {
    background: linear-gradient(145deg, var(--el-bg-color) 0%, var(--el-fill-color-lighter) 100%);
  }

  .score-panel {
    box-shadow: 0 8px 24px rgb(31 56 88 / 6%);
  }

  .panel-heading {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    justify-content: space-between;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .panel-heading h2 {
    margin: 5px 0 0;
    font-size: 19px;
    line-height: 1.35;
    color: var(--el-text-color-primary);
  }

  .panel-eyebrow {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    letter-spacing: 0.04em;
  }

  .question-body {
    padding-top: 18px;
  }

  .question-block + .question-block {
    margin-top: 18px;
  }

  .block-label {
    margin-bottom: 8px;
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-secondary);
  }

  .question-block:first-child .block-label,
  .standard-block .block-label {
    font-size: 17px;
    font-weight: 800;
    color: var(--el-text-color-primary);
  }

  .question-text,
  .answer-text {
    line-height: 1.8;
    color: var(--el-text-color-primary);
    word-break: break-word;
    white-space: pre-wrap;
  }

  .question-text {
    font-size: 16px;
  }

  .answer-text {
    padding: 14px 16px;
    color: var(--el-text-color-regular);
    background: rgb(64 158 255 / 6%);
    border-radius: 8px;
  }

  .answer-files-block {
    margin-top: 22px;
  }

  .answer-files-block .block-label {
    font-size: 16px;
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  /* 答案结果文本与答案结果文件的标题样式保持一致 */
  .answer-block .block-label {
    font-size: 16px;
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .answer-block {
    margin-top: 22px;
  }

  .answer-file-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 12px 16px;
    font-size: 16px;
    font-weight: 700;
    line-height: 1.7;
    color: var(--el-text-color-primary);
    background: var(--el-color-primary-light-9);
    border-left: 3px solid var(--el-color-primary);
    border-radius: 4px;
  }

  .answer-file-item {
    overflow-wrap: anywhere;
  }

  .answer-file-empty {
    padding: 10px 16px;
    font-size: 15px;
    line-height: 1.7;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-lighter);
    border-left: 3px solid var(--el-border-color);
    border-radius: 4px;
  }

  .standard-block {
    margin-top: 22px;
  }

  .standard-text {
    line-height: 1.8;
    color: var(--el-text-color-regular);
    word-break: break-word;
    white-space: pre-wrap;
  }

  .student-navigation {
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
    margin: 0;
  }

  .student-navigation-top {
    flex: 0 0 auto;
  }

  .question-navigation {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 14px 0;
    color: var(--el-text-color-secondary);
  }

  .student-navigation span {
    min-width: 80px;
    color: var(--el-text-color-secondary);
    text-align: center;
  }

  .score-details {
    margin: 20px 0 16px;
  }

  .score-line,
  .comment-line {
    display: flex;
    gap: 18px;
    align-items: flex-start;
  }

  .comment-line {
    margin-top: 28px;
  }

  .score-label {
    flex: 0 0 48px;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.7;
    color: #1f2937;
  }

  .score-line .score-value {
    line-height: 1.7;
  }

  .comment-line .comment-text {
    flex: 1;
    min-width: 0;
  }

  .score-value {
    font-size: 20px;
    color: var(--el-color-primary);
  }

  .comment-text {
    line-height: 1.7;
    white-space: pre-wrap;
  }

  .result-error {
    margin-top: 12px;
  }

  @media (width <= 1100px) {
    .trial-split-layout {
      grid-template-columns: minmax(360px, 1.1fr) minmax(280px, 0.9fr);
    }
  }

  @media (width <= 860px) {
    .trial-split-layout {
      grid-template-columns: 1fr;
    }

    .score-panel {
      order: 2;
    }
  }

  @media (width <= 760px) {
    .temporary-trial-page {
      padding: 12px;
    }

    .page-heading {
      flex-direction: column;
      align-items: stretch;
    }

    .heading-actions {
      flex-direction: column;
      align-items: stretch;
    }

    .top-average-stat {
      margin-right: 0;
      text-align: left;
    }

    .export-excel-button {
      margin-left: 0;
    }

    .panel-heading {
      flex-direction: column;
      align-items: stretch;
    }

    .score-line,
    .comment-line {
      gap: 12px;
    }
  }
</style>
