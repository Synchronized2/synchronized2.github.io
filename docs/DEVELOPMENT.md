# 奥特曼英雄立体图鉴 · 开发与运行

在仓库根目录运行 `python -m http.server 4173`，然后打开 `http://127.0.0.1:4173/ultra.html`。已开启本地预览时可直接访问。项目使用原生 HTML、CSS、JavaScript 模块和 Three.js r149。首次加载 Three.js 需要能访问 jsDelivr。

## 文件

- `index.html`、`css/worlds.css`、`manifest.json` 对应首页入口和站点说明。`sw.js` 登记静态资源。`README.md` 说明图鉴入口与运行方式。
- `ultra.html`、`css/ultra.css` 提供三维舞台、文字阅读、控件和目录。
- `js/ultra/book.js` 创建书壳、纸叠及双面印刷纹理，按翻页进度更新细分网格的顶点和法线。纸面和阴影共用几何数据。印刷纹理按需生成，缓存最多保留十张。
- `js/ultra/chapters.js` 管理人物档案、章节顺序与各章主题。
- `js/ultra/popup.js` 创建可折叠场景、完整关节展示体和能量特效。
- `js/ultra/main.js` 协调封面开合、纸艺收纳、翻页、镜头、章节导航、问答与音效。

## 扩展与验收

新增档案时在章节模块注册人物和跨页，纸艺工厂按主题构建场景。取得可再分发授权后，可以在展示体工厂接入 GLB 和对应骨骼动作。现有展品由 Three.js 几何生成。 [资源调研](RESOURCE_REPORT.md) · [角色设定出处](CONTENT_SOURCES.md)

共 12 个跨页和 24 面印刷页。交互检查覆盖封面开合、短拖回弹、连续翻页、纸艺收纳顺序、目录、问答、配色、能量演示和无 WebGL 时的文字浏览。桌面与窄屏测试使用 Three.js 进行场景构建和射线计算，并模拟双击复位和双指缩放。实际 GPU 画面、帧率、触控及截图仍待浏览器验收。
