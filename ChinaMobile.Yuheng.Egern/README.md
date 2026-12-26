# 中国移动去广告 · 墨鱼 + Yuheng v5

在 Egern 中[添加或更新模组](https://raw.githubusercontent.com/shengrui123/Egern-YouTube-Plugin/main/ChinaMobile.SplashAds.Egern.yaml)，确认描述以 v5 开头。安装并完全信任 Egern CA，开启 HTTPS 解密，停用同类规则，彻底退出后重新打开中国移动。无需单独安装脚本。

**界面变化**　沿用墨鱼版的底栏处理，“爱购”和“娱乐”可能仍占位，点开显示空白页。首页快捷入口、“我的”营销卡片及部分提醒可能减少。如需恢复，请停用模组并重启 App。已缓存的页面或广告可能继续显示。

**解密范围**　原有 client.app.coc.10086.cn、h.app.coc.10086.cn，新增 apm.app.coc.10086.cn、dev.coc.10086.cn、ad.mcloud.139.com 和 fintech.12580life.com。HTTPS 解密覆盖这些主机的全部路径，包括钱包域名上的其他请求。脚本仅匹配 YAML 中列出的路径。若出现证书校验或钱包异常，请停用并重新连接。

## 规则来源及合并方式

- [Yuheng0101/X NoAds.js](https://github.com/Yuheng0101/X/blob/main/Scripts/ChinaMobile/NoAds.js) 提供开屏、下拉、悬浮、首页区域、办理横幅和弹窗逻辑。保留原作者声明，仅供学习研究，禁止商业用途。
- [ddgksf2013 中国移动净化 V1.0.2](https://ddgksf2013.top/rewrite/ChinaMobileAds.conf) 和[配套脚本](https://ddgksf2013.top/scripts/chinamobile.ads.js) 提供新版开屏、导航、首页、我的、聚合弹窗、标题栏和娱乐页规则。保留原始配置和脚本快照，注明原作者。云盘仅过滤数字广告位 66283，钱包清空横幅列表并过滤非空文字角标。
- 启动接口只匹配一次。x-pen 1、2 使用 Yuheng 逻辑，x-pen 14 和无该头的明文 POST 使用墨鱼逻辑。无法识别的启动响应保留原文。其他接口按各自来源处理。墨鱼的占位页改由 Egern map_locals 在 dev.coc.10086.cn 下返回，另匹配指定权益页频道，不需解密作者网站。
- 两套脚本随构建打包，运行时不加载上游。首页和底栏配置可能因地区、版本、登录状态而不同。测试基于合成数据，未做 iPhone 真机验证。

## 从仓库根目录构建及测试

使用 Python 3.9+、PyYAML 和 Node.js 20+。combined.js 是入口模板，build.py 校验两份脚本快照并输出到仓库根目录 scripts/。

```sh
python3 ChinaMobile.Yuheng.Egern/build.py
python3 ChinaMobile.Yuheng.Egern/test_rules.py
node ChinaMobile.Yuheng.Egern/test.mjs
```
