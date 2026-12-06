# 逆向 / 安全研究记录

周报与技术分析归档。

## 目录

| 文件 | 说明 |
|------|------|
| `周报_2026-11-29.md` | 2026-11-23 ~ 11-29 周报（含 Reqable 抓包实操截图） |
| `周报_2026-12-06.md` | 2026-11-30 ~ 12-06 周报（how_to_use_ida 逆向题完整拆解） |
| `周报图片/` | 周报中引用的截图 |
| `灯塔阅读抓包分析.md` | 早期抓包笔记 |
| `deltareading/操作手册.md` | 灯塔阅读抓包分析完整操作手册（从小白视角） |
| `deltareading/deltareading_答题分析报告.md` | 技术分析报告：接口、字段、风险定级、修复建议 |
| `deltareading/deltareading-answer-v3.user.js` | Tampermonkey 脚本（答案展示） |
| `deltareading/mitm_capture.py` | mitmproxy 抓包落盘脚本 |
| `deltareading/analyze_delta.py` | 流量分析工具 |
| `how_to_use_ida/wp.md` | how_to_use_ida 逆向入门题 WP（IDA 十种操作逐段拆解，含全套截图） |

## 说明

- 所有内容仅用于本人账号的授权测试与学习研究。
- **抓包原始数据（含 openid / sessionKey / PHPSESSID 等登录凭证）不在本仓库中**，已在 `.gitignore` 中排除。
- 截图中的账号信息已做脱敏处理。

## 环境

- Windows 10/11
- Reqable 3.x（抓包）/ mitmproxy（自动化分析）
- Chrome 138+（需开启 Allow User Scripts 才能运行 Tampermonkey 脚本）
- Python 3.11 + mitmproxy 包
