# 三维场景集

- [动物乌托邦](./zootopia.html)可以和小兔一起在小镇寻宝、骑木马、坐摩天轮、开船和驾驶双翼机。
- [北京环球度假区](./beijing.html)可以逛七大景区、坐过山车、乘船夜游、体验特效演出和收集印章。
- 中央湖区新增天际塔，乘外部观光电梯缓慢上升到第 99 层，在落地窗旁俯瞰整个游乐园。
- [太阳系](./solar.html)包含八大行星、月球和银河系。
- [星尘圣诞树](./christmas.html)以粒子塑造动态的三维圣诞树。

## 本地预览

```powershell
python -m http.server 4173
```

访问 `http://127.0.0.1:4173/`。

## 六一游乐园

从石桥出发，走进六一游乐园的小镇。用 WASD 或方向键移动，空格跳跃，E 互动，拖动屏幕转动视角。手机上可用左下角摇杆和屏幕按钮。打开地图可以直达六处景点。

玩家和家庭 NPC 使用 `models/characterkit-*.glb` 中的四个 glTF 角色。角色模块 `js/zootopia-boy.js` 读取标准 glTF 2.0 的多网格、骨骼和 Idle、Walk、Jump、Sit 动画，并按男孩 1.2、妹妹 0.8、妈妈 1.6、爸爸 1.8 的身高比例放入场景。右侧家庭按钮可以独立安排爸爸、妈妈和妹妹跟随或休息。

小镇和居民由本地 Three.js 实时生成。`js/zootopia-art.js` 负责钟楼、花园、小兔配饰和游乐设施的装饰。重复的静态部件会合并绘制，移动的部件随各自的父节点一起运动。

## 北京环球度假区

从环球大地球进入好莱坞，或打开地图选中景区和目的地。用 WASD 或方向键移动，按住左 Shift 加速，空格跳跃，拖动观察，滚轮缩放，R 回正，M 打开地图。手机上可用摇杆、拖动和双指缩放。

在入口按 E 体验项目，V 切换视角，E 或 Esc 中途退出。灯影传奇和超萌漩漩涡可用上下键调高度。训练营、投壶和化石挑战使用 1、2、3 或屏幕按钮。完成项目后，游园护照在当前浏览器本地保存进度。拍照按钮保存不带界面的 PNG。

场景参考[北京环球度假区官方地图](https://www.universalbeijingresort.com/zh_CN/map)的分区和 17 个玩乐项目，另设两场特效演出。所有模型在本地用 Three.js 生成。园区采用缩比布局，轨道、室内体验和表演均为原创设计，不能用于实地导航。

天际塔位于地图中央，楼体外部展示 100 层幕墙和外置电梯。进入后电梯会自动升至 99 层，抵达后可拖动视角查看 99 层大平层、落地窗、休息区和中央观景台，按“结束体验”返回园区。

## 部署

项目不需要后端、数据库或构建步骤。推送到 GitHub 仓库并开启 GitHub Pages 后即可直接访问。

天体纹理保存在仓库内。需要 jsDelivr 的场景会在打开时从该服务加载 Three.js。

地球近景优先显示海陆，云层和夜景加载完成后自动更新。备用图 `images/earth-preview.jpg` 由下方署名的 Solar System Scope 地球日间纹理缩小至 1024 × 512 并重新压缩，沿用 CC BY 4.0 许可。

## 集成的开源场景

- [《夕凪の街角》](./scenes/yunagi-street/index.html)支持旋转、缩放、平移、天气切换和动画暂停。首次运行从 jsDelivr 加载 Three.js。
- [《黑洞与紫罗兰》](./scenes/black-hole-and-violets/index.html)使用 WebGL 2。滚轮、捏合或加减键调整焦距。打开地址时添加 `?quality=low` 可降低画质。

两部作品源自碳基生物的《Vibe 大赏》，集成版本固定在提交 `8a5d8ef`。作品代码使用 MIT 许可，第三方资源各自的许可随作品保存。 [上游源码与说明](https://github.com/random4300/vibe-coding-projects/tree/8a5d8ef6eded063b7a9aba215918d029b7d4570b)

## 开源参考

- [Three.js](https://github.com/mrdoob/three.js)（MIT）：WebGL 场景、几何体与 ShaderMaterial；太阳的程序化流动表面参考官方 `webgl_shader_lava` 示例思路重新实现。
- [THREEx Planets](https://github.com/jeromeetienne/threex.planets)（MIT）：行星大气层与边缘辉光的视觉思路。
- [Solar System Scope Planet Textures](https://www.solarsystemscope.com/textures/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）：水星、金星、地球、月球、火星、木星、土星、天王星和海王星的 2K 纹理。纹理基于 NASA 高程、Blue Marble、Messenger、Viking、Cassini 与 Hubble 等公开观测数据制作。
- [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)：行星直径、自转方向、轴倾角与扁率等物理参数参考。

太阳噪声、粒子、轨道与交互效果在浏览器中实时生成；天体表面使用上述署名纹理。

线上地址：<https://synchronized2.github.io/>
