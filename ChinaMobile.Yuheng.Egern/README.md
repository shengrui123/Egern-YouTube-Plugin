# 中国移动去广告 · 墨鱼 + Yuheng v6

在 Egern 中[添加或更新模组](https://raw.githubusercontent.com/shengrui123/Egern-YouTube-Plugin/main/ChinaMobile.SplashAds.Egern.yaml)，确认描述以 v6 开头。安装并完全信任 Egern CA，开启 HTTPS 解密，停用同类规则，彻底退出后重新打开中国移动。无需单独安装脚本。

**界面变化**　沿用墨鱼版的底栏处理，“爱购”和“娱乐”可能仍占位，点开显示空白页。首页快捷入口、“我的”营销卡片及部分提醒可能减少。如需恢复，请停用模组并重启 App。已缓存的页面或广告可能继续显示。

**解密范围**　原有 client.app.coc.10086.cn、h.app.coc.10086.cn，新增 apm.app.coc.10086.cn、dev.coc.10086.cn、ad.mcloud.139.com 和 fintech.12580life.com。HTTPS 解密覆盖这些主机的全部路径，包括钱包域名上的其他请求。脚本仅匹配 YAML 中列出的路径。若出现证书校验或钱包异常，请停用并重新连接。

## 规则来源及合并方式

- [Yuheng0101/X NoAds.js](https://github.com/Yuheng0101/X/blob/main/Scripts/ChinaMobile/NoAds.js) 提供开屏、下拉、悬浮、首页区域、办理横幅和弹窗逻辑。保留原作者声明，仅供学习研究，禁止商业用途。
- [ddgksf2013 中国移动净化 V1.0.2](https://ddgksf2013.top/rewrite/ChinaMobileAds.conf) 和[配套脚本](https://ddgksf2013.top/scripts/chinamobile.ads.js) 提供新版开屏、导航、首页、我的、聚合弹窗、标题栏和娱乐页规则。保留原始配置和脚本快照，注明原作者。云盘仅过滤数字广告位 66283，钱包清空横幅列表并过滤非空文字角标。
- v6 使用一个精简的响应脚本，复用墨鱼版的编解码实现，按明文、x-pen 1、2、14 选择格式，再按接口处理。保留登录、风险和日志相关开关，其他无法识别的格式原样放行。支持 HTTPS 显式 443 端口。墨鱼的占位页由 Egern 在 dev.coc.10086.cn 下本地返回。
- 上游快照仅在构建或测试时读取。测试基于合成数据，未做 iPhone 真机验证。

## 本地检测

用 Safari 打开 [v6 检测页](https://client.app.coc.10086.cn/__egern_cmcc_v6__)。切换中国移动首页及我的，再刷新检测页。脚本只在 Egern 本地存储累计计数、最近一次命中的 UTC 时间及格式分类，不保存请求参数、账户信息或正文。若未被拦截，该地址可能实际访问中国移动服务器，请勿忽略证书警告。

- 看不到“中国移动 v6 · 本地检测”时，检查模组版本、脚本资源更新、HTTPS 解密和证书信任。
- 计数没有增长时，在 Egern 日志里查看是否出现 [CMCC v6]，检查 App 请求是否命中规则。检测页能打开只说明该测试请求已被处理。
- 若未改变、处理失败或不支持的格式持续增加，请反馈检测页计数和中国移动版本，勿发送完整请求或正文。
- 已改写表示响应内容有改动，无法保证 App 实际采用该响应。

## 从仓库根目录构建及测试

使用 Python 3.9+、PyYAML 和 Node.js 20+。combined.js 是入口模板，build.py 校验两份脚本快照并输出到仓库根目录 scripts/。

```sh
python3 ChinaMobile.Yuheng.Egern/build.py
python3 ChinaMobile.Yuheng.Egern/test_rules.py
node ChinaMobile.Yuheng.Egern/test.mjs
```
