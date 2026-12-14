# rancho 私有 DNS · Egern

[复制模组订阅地址](https://raw.githubusercontent.com/shengrui123/Egern-YouTube-Plugin/main/Rancho.PrivateDNS.Egern/Rancho.PrivateDNS.Egern.yaml)，在 Egern 的「工具 → 模组」中添加并启用。已订阅旧版的用户直接刷新即可。无需安装 MITM 证书或脚本。

模组将 Shadowrocket `[Host]` 中的 6 个完整域名转换为 Egern 的 `dns.forward` 精确匹配规则。命中时，Egern 并行查询同一组的 4 个 DoH 上游，采用最快响应。子域名和其他域名沿用原配置。

如果规则没有生效，请检查以下两项。

- Egern 按顺序采用第一条匹配的转发规则。请将这 6 条规则放在能匹配相同域名的宽泛规则之前。
- 设置 `dns.proxy_nameservers` 后，代理 DNS 会跳过转发规则。

本文件是转换时的快照。4 个 DoH 地址随模组公开，未包含原订阅链接及其认证参数。刷新此模组只会获取 GitHub 上的版本。

参考 [Egern DNS 文档](https://egernapp.com/docs/configuration/dns/)和[模组文档](https://egernapp.com/docs/configuration/modules/)。
