# Bug Night 除虫夜班

**你投票，三个 AI 同时开发，你把三个版本都玩一遍，最好的那个上线。**

Bug Night 是一个开源的小型浏览器游戏：你值夜班，要在 bug 上线之前把它们修掉。这里的 bug 是真的"虫"：直冲过来的空指针（Null Pointer）、成对出现的竞态条件（Race Condition）、越长越大的内存泄漏（Memory Leak）……

游戏的成长方式很特别：每周票数最高的功能请求会变成一场**擂台赛**。Claude、GPT（Codex）和 Gemini 在同样的规则下，各自在自己的分支里实现它。你在浏览器里把三个版本都玩一遍，然后投票，赢的版本合并进游戏。

▶ **试玩：** https://yunkailim.github.io/bug-night/ （手机也能玩，在屏幕任意位置拖动即可移动）

## 玩法流程

1. **提需求**：开一个 [擂台需求](../../issues/new?template=build-off.yml)，或者给已有的需求点 👍。
2. **开发**：票数最高的需求同时交给三个 AI，各自一个分支（`ai/claude/…`、`ai/gpt/…`、`ai/gemini/…`），任务文字、测试和时间预算都一样。规则见 [docs/AI_BUILD_OFF.md](docs/AI_BUILD_OFF.md)。
3. **试玩**：每个版本都有自己的试玩链接。
4. **投票**：在擂台 PR 上点表情投票，票数最多的版本合并。

你不只是观众：**你可以把自己设计的 bug 加进游戏。** 当你的 bug 击倒玩家时，结算画面会显示"this bug was added by @你"。

## 10 分钟加一个自己的 bug

一个文件 + 一行 import 就够了，详见 [CONTRIBUTING.md](CONTRIBUTING.md)（英文）。

## 本地运行

不需要构建，也没有依赖，只需要 Node.js 22 以上。

```sh
git clone https://github.com/YunkaiLim/bug-night.git
cd bug-night
npm start      # 打开 http://localhost:5173
npm test       # 检查所有内容文件
```

## 关于 AI

本项目公开地使用 AI 编程助手开发，擂台赛会拍成视频系列。AI 写的每一处改动都要通过和人类贡献一样的测试与审查，并且始终标明 AI 参与。

## 许可证

[MIT](LICENSE)。
