# 奥特曼英雄立体图鉴 · 资源调研

## 翻页引擎

- LeafThrough（MIT，Three.js / TypeScript）提供 `LeafThroughObject`、翻页及纹理事件，可以嵌入同一个场景。其 r160+ 对等依赖与本站当前 r149 不同。嵌入版的指针命中由书本处理，页面前方的场景物件不会自动阻挡它。本图鉴用独立选区分离模型与纸张操作，并用收纳、翻页、展开三个阶段控制时序。 [源码](https://github.com/dmtrbrl/leafthrough) · [演示](https://dmtrbrl.github.io/leafthrough/three.html)
- Three.js Page Flip 的细分网格、双面印刷、圆弧弯曲和随动阴影直接对应本图鉴的需求。它的自有代码为 MIT，原演示插画另有权利。本图鉴用 CPU 更新网格顶点和法线，让可见纸面与 Three.js 阴影使用同一份几何。 [源码与许可](https://github.com/zjy365/threejs-page-flip)
- Zaya（MIT）以 PDF 为输入并针对文档纹理、阅读和离线缓存做了优化。图鉴章节使用本地数据和动态印刷纹理。 [源码](https://github.com/ibra-kdbra/Zaya)
- happyqu FlipBook（MIT）的 WebGL 引擎接受按顺序排列的图片 URL，并有 Vue 绑定与移动端交互。本图鉴使用浏览器原生模块，保持与原站一致的运行方式。 [源码](https://github.com/happyqu/flipbook)
- Three Pop-up Book Demo 展示逐级起立的页面部件。所需的 `@objectifthunes/*` 包需要私有访问，本图鉴用标准 Three.js Group 与折线支撑片实现。 [示例与依赖说明](https://github.com/objectifthunes/three-pop-up-book-demo)

## 角色模型候选

通过 Sketchfab 公开 API 核对详情、许可、面数、动画数量和可下载状态。下表中的创作者许可是平台标注。可下载且标注 CC BY 的模型仍缺少可核实的角色权利授权，当前不随站发布。候选文件未导入，因此骨骼、UV 和三面网格质量尚未实机验证。

| 资源名称 | 类型与格式 | 来源 | 许可 | 可随站发布 | 检查结果 |
| --- | --- | --- | --- | --- | --- |
| Ultraman Tiga，aquanort | 角色，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-2d62138f99684ab783d1c212b6b6ad42) | 标注 CC BY 4.0 | 待授权 | 开放下载，约 4,050 面，1 条动画 |
| Ultraman-tiga，felixjoshua10251025 | 角色，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-d4cad12c1ffb4dcdb6a5f2133050fa4e) | 标注 CC BY 4.0 | 待授权 | 开放下载，约 39,212 面，1 条动画 |
| Ultraman Tiga Finisher，BankmanGameAsset | 角色，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-0c56ee62c9c8448d9a595fd19e258faf) | 未标注 | 否 | 下载未开放，约 20,364 面，1 条动画 |
| Ultraman Zero，icq1773 | 角色，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-2db6383801ad4d019e1fe646d6dc9c2b) | 未标注 | 否 | 下载未开放，约 9,433 面 |
| Ultraman Zero Vs Ultraman Belial，Craft Tama | 双角色，作者描述 FBX | [Sketchfab](https://sketchfab.com/3d-models/none-e2d5246c82ec414e969cc6d40bc56e6d) | 未标注 | 否 | 下载未开放，约 16,834 面，1 条动画 |
| Zero Shining，Ultraman Dyna | 角色形态，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-946279d05b3c40c6b4492bee8596f588) | 标注 CC BY 4.0 | 待授权 | 开放下载，约 31,946 面，展示形态与基础赛罗不同 |
| Ginga，Ultraman Dyna | 角色，源格式未核验 | [Sketchfab](https://sketchfab.com/3d-models/none-b30bec64747a4f18a9e8ae79b85572cb) | 标注 CC BY 4.0 | 待授权 | 开放下载，约 8,240 面，无动画 |
| Ginga Spark，Ahbangkun | 道具，作者使用 Blender | [Sketchfab](https://sketchfab.com/3d-models/none-725b787129c34a82b82721187a853a64) | 标注 CC BY 4.0 | 待授权 | 开放下载，约 5,420 面，1 条动画 |

银河只核实到一份角色本体和一份变身道具，补充检索未找到可核实的第二份完整角色资产。迪迦三形态使用同一原创展示体的三种配色、动作和能力说明，界面将它们标为展示配色。

## 当前交付使用的资源

书本印刷纹理、星空、微缩城市、空间站、水晶、完整展示体和特效均由本站代码生成。人物用关节分组驱动站立、待机、战斗和飞行或胜利姿势。光线是独立的交互演示。翻页、开合与充能由 Web Audio 合成。

现用 Three.js r149（MIT），从与原站一致的固定 CDN 版本加载。正式模型接入时需要可再发布的 GLB、许可与署名、实际骨骼和动画名称。本版已将展示体工厂独立，替换模型可从该模块接入。 [Three.js 许可证](https://github.com/mrdoob/three.js/blob/r149/LICENSE)
