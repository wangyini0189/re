# 灯塔分级阅读（deltareading.com）答题答案下发分析

> 测试账号：自有学生账号 / 测试时间：2026-11-28
> 测试方式：mitmproxy 中间人代理 + Chrome 独立实例（自有账号，授权测试）

## 一、结论速览

| 论断 | 是否成立 | 说明 |
|------|---------|------|
| 答案在服务端下发到客户端 | **成立** | 选择题 `right` 字段明文下发 |
| 答案在本地比对 | **部分成立** | 前端用下发的 `right` 做对错渲染；最终分数仍由服务端返回 |
| 服务端把答案提前发过来 | **成立（选择题）** | 未提交状态下请求题目即返回正确答案 + 解析 |
| `ansVip`（会员）控制答案可见性 | **不成立** | 仅为前端 UI 开关，服务端未据此裁剪数据 |

## 二、关键接口

```
POST /index.php?c=lm&a=request
Content-Type: application/x-www-form-urlencoded

openid=<openid>&sessionKey=<sessionKey>&dtype=2&tokentp=2&part=2&rId=<文章ID>&n=1
```

- `part=1` → 文章正文（听力稿、翻译、生词高亮）
- `part=2` → 题目（quiz）
- 认证仅靠 `openid` + `sessionKey` 明文参数，**无 sign 签名、无时间戳防重放**

提交接口：

```
POST /index.php?c=lm&a=requestPost
...&part=2&rId=<文章ID>&readTime=1039&startTime=...&endTime=...&onOption={"1":["assume"],...}
```

## 三、核心证据

### 3.1 选择题（type=1）：提交前即泄露答案

对**从未打开过**的文章 `rId=17588` 直接请求 `part=2`，响应 `submit=None`（未提交），但：

```json
{
  "id": 1,
  "type": "1",
  "desc": "概括大意",
  "question": "Which of the following best summarizes the article?",
  "right": "D",                          // ← 正确答案
  "answerA": "It explains why dictionaries no longer choose...",
  "answerB": "It compares the selection rules...",
  "answerC": "It argues that AI has had the greatest influence...",
  "answerD": "It presents several dictionaries' 2026 words of the year...",
  "analysis": "文章开头总述词典纷纷评选年度词汇，随后分别介绍 Cambridge Dictionary 的 \"human\"...",
  "answer": {"A": "...", "B": "...", "C": "...", "D": "..."}
}
```

批量验证 5 篇未提交文章，结论一致：

| rId | submit | 题型 | right 下发 | analysis |
|-----|--------|------|-----------|----------|
| 17588 | None | type=1 选择 | **5/5** | 有 |
| 17552 | None | type=1 选择 | **5/5** | 有 |
| 17559 | None | type=1 选择 | **5/5** | 有 |
| 17561 | None | type=1 选择 | **5/5** | 有 |
| 17563 | None | type=1 选择 | **5/5** | 有 |
| 17573 | None | type=5 填空 | 0/5 | — |
| 17571 | None | type=5 填空 | 0/5 | — |

### 3.2 填空题（type=5）：提交后才下发参考答案

| rId | submit | right | comparison |
|-----|--------|-------|-----------|
| 17572（已提交） | 1 | 0/5（清空） | **5/5**（参考答案） |

响应片段：

```json
"comparison": [["assume", "assume", 1]]   // [标准答案, 学生答案, 是否正确]
```

即填空题在未提交时不给答案，提交后通过 `comparison` 给出参考答案与判定结果。

### 3.3 前端只是"开关"，不是"校验"

App JS 中的渲染逻辑（`app.e004ab0a...js`）：

```js
// 用下发的 right 直接做对错着色
inputQuizBox[e.id-1] == i && i !== e.right ? "red"
  : i == e.right && t.isShowAnswer ? "blue" : ""

// 填空题答案对比
inputQuizBox[e.id-1][s] != t.answer[e.id-1][s] && t.isShowAnswer ? "red" : ""
```

"查看答案"按钮的 gate：

```js
checkAnswer: function () {
  if (!this.ansVip) return this.$message("本功能仅支持教师会员使用");  // ① 前端判断
  axios.post("index.php?c=u&a=getAnsCount", ...)                      // ② 查查看次数
    .then(e => { if (!parseInt(e.data.data.ansCount)) return;          // ③ 次数为0拦截
                 this.isShowAnswer = !0 })                             // ④ 纯 UI 开关
}
```

关键点：`ansVip = 0`（本测试账号为普通学生）时，服务端**依然完整下发 `right` 和 `analysis`**。`ansVip` 只决定前端要不要把答案渲染出来，与数据下发无关。

### 3.4 判分仍在服务端

`requestPost` 响应：

```json
{
  "data": {
    "0": {"type": "5", "right": "", "answerA": "[\"assume\"]"},
    "1": {"type": "5", "right": "", "answerA": "[\"evidence\"]"},
    "quizScore": "40",
    "quiz": 1
  },
  "error": "100"
}
```

`quizScore` 由服务端计算下发，客户端不参与最终计分。

## 四、风险定级

| 编号 | 问题 | 等级 | 说明 |
|------|------|------|------|
| 1 | 选择题答案与解析提交前明文下发 | 高 | 抓包即可获得全部正确答案，作业/测评失去意义 |
| 2 | 认证参数明文且无签名/防重放 | 高 | 拿到 openid+sessionKey 即可任意查询任意文章题目与答案 |
| 3 | 会员权限仅前端校验 | 中 | `ansVip` 不参与服务端数据裁剪，付费墙形同虚设 |

## 五、验证方法（可复现）

```python
# 前提：浏览器登录后从抓包中取得 Cookie 与 openid、sessionKey
import json, urllib.request

body = ("openid=xxx&sessionKey=xxx&dtype=2&tokentp=2"
        "&part=2&rId=17588&n=1")
req = urllib.request.Request(
    "https://www.deltareading.com/index.php?c=lm&a=request",
    data=body.encode(), method="POST")
req.add_header("Content-Type", "application/x-www-form-urlencoded")
req.add_header("Cookie", "PHPSESSID=xxx")
d = json.loads(urllib.request.urlopen(req, timeout=30).read())["data"]
for q in d["quiz"]:
    print(q["id"], q["type"], "right =", q["right"])
```

## 六、修复建议（若用于渗透报告）

1. **提交前不下发 `right` / `analysis`**：`part=2` 未提交时仅返回题干与选项，判分与解析统一走 `requestPost` 之后返回。
2. **认证改为服务端会话校验**：`openid`/`sessionKey` 不应作为可重放的请求参数；改用 HttpOnly Session + 短期 token + 时间戳签名。
3. **会员权限服务端落裁**：`ansVip` 校验必须在返回解析前的服务端逻辑中完成，而非仅前端拦截。
4. **增加答题时序校验**：对 `readTime`、`startTime`/`endTime` 做服务端合理性校验，异常答题时间（远低于文章词数所需阅读时长）应标记。

## 七、过程中沉淀的抓包环境（可复用）

- mitmproxy（`mitmweb`，代理 8080 / Web UI 8081）+ 自定义 addon 全量落盘
- Chrome 独立 profile 走代理：`--proxy-server` + `--ignore-certificate-errors` + `--user-data-dir`
- Android 14 雷电模拟器：root 后将 CA 证书注入 `/system/etc/security/cacerts` 与 `/apex/com.android.conscrypt/cacerts`（tmpfs 重挂载），配合 `adb reverse tcp:8080 tcp:8080` 绕过防火墙
