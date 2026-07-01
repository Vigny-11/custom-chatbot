# 陪伴工坊

一个本地优先的无代码陪伴创建应用。应用使用 Vue 3、Vite、TypeScript 和浏览器 IndexedDB，不包含任何智能生成能力，也不强制依赖后端服务。

## 安装

```bash
npm install
```

## 运行

```bash
npm run dev
```

运行后打开终端里显示的本地地址。

## 构建

```bash
npm run build
```

## 数据保存

应用数据保存在浏览器 IndexedDB 中，数据库名为 `companion-system-builder`。

数据表：

- `systems`：陪伴记录，使用 `id` 作为主键
- `settings`：同步设置，使用 `sync` 作为主键
- `runtimes`：聊天记录与好感数据，使用 `id` 作为主键

新手教程是否完成会使用 `localStorage` 保存一个轻量标记；业务数据不保存在 `localStorage` 中。

## 数据结构

每个陪伴包含：

- `id`、`name`、`description`、`createdAt`、`updatedAt`
- `characters`：角色名称、头像、介绍、性格和说话方式
- `themes`：氛围名称和说明
- `replyRules`：触发方式、回应方向和优先级
- `replyLibrary`：可复用的聊天内容和标签
- `pokeInteractions`：戳一戳动作、回应和好感变化
- `events`：特别时刻的名称、条件和结果
- `affinityLevels`：好感范围和说明
- `memories`：记忆标题、内容、重要程度和更新时间

备份文件格式：

```ts
interface AppBackup {
  version: 1;
  exportedAt: string;
  systems: CompanionSystem[];
  settings: {
    serverUrl: string;
    token: string;
  };
}
```

导入数据或下载云端数据时，会使用 `updatedAt` 做基础冲突处理。同一个 `id` 的陪伴或聊天记录中，更新时间较新的版本会被保留。

## 页面

- 首页
- 我的陪伴
- 开始聊天
- 数据同步
- 陪伴工作区
- 角色
- 互动
- 聊天内容
- 更多

## 可选服务器接口

服务器同步是可选功能。`serverUrl` 为空时，应用可以完整离线使用。

配置访问令牌后，请求会带上这个请求头：

```http
Authorization: Bearer <token>
```

### `GET /health`

用于“检查服务器”按钮。任意 `2xx` 响应都会被视为连接成功。

### `POST /sync/upload`

接收完整的备份数据：

```json
{
  "version": 1,
  "exportedAt": "2026-06-14T00:00:00.000Z",
  "systems": [],
  "settings": {
    "serverUrl": "https://example.com",
    "token": "optional"
  }
}
```

任意 `2xx` 响应都会被视为上传成功。

### `GET /sync/download`

返回同样结构的备份数据。客户端会根据 `updatedAt` 合并下载到的数据。
